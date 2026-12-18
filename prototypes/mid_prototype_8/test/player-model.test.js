import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {at,HZ,C,createSession,LENGTH,replay,cell} from '../beach.js';
import {bot} from '../bots.js';
import {prior,lenses,transfer,likelihoods,playReader,inferPlayer} from '../player-model.js';

const read=name=>JSON.parse(readFileSync(new URL('../sessions/example-'+name+'.json',import.meta.url)));
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-9,x+' ≠ '+y);
const normalized=row=>near(row.reduce((n,v)=>n+v,0),1);
const choices=name=>playReader().advance(read(name).events);
test('work and round posteriors agree with the enumerated joint distribution',()=>{
 transfer.forEach(normalized);
 for(const row of Object.values(likelihoods))for(const p of row)assert.ok(p>0&&p<1);
 for(const name of ['carer','burrows','fortress','fixer','carry','dig']){
  const clicks=choices(name);
  for(const k in lenses){
   const rows=clicks.filter(e=>e.key===k),r=inferPlayer(k,rows);
   const work=[0,0,0],play=[0,0,0];
   for(let h=0;h<3;h++)for(let s=0;s<3;s++){
    let joint=prior[h]*transfer[h][s];
    for(const e of rows){
     const p=likelihoods[e.cue][s];joint*=e.side===0?p:1-p;
    }
    work[h]+=joint;play[s]+=joint;
   }
   const sum=work.reduce((n,v)=>n+v,0);
   normalized(r.work);normalized(r.play);
   for(let i=0;i<3;i++){near(r.work[i],work[i]/sum);near(r.play[i],play[i]/sum)}
   const off=inferPlayer(k,rows,false);
   for(let i=0;i<3;i++){near(off.work[i],prior[i]);near(off.play[i],r.play[i])}
  }
 }
});
test('three carries are three updates, with no extra vote for the resulting rooms',()=>{
 const all=choices('burrows').filter(e=>e.key==='ownership');
 const steps=all.filter(e=>e.tick<at(C.sea));
 assert.deepEqual(all.map(e=>e.side),[0,0,0,1,1]);
 assert.deepEqual(steps.map(e=>e.cue),['carry','carry','carry']);
 assert.equal(steps[2].tick,at(14.75)+1);
 const r=inferPlayer('ownership',steps);
 assert.deepEqual(r.steps.map(s=>Math.round(1000*s.work[0])),[418,490,545]);
 assert.ok(r.play[0]>r.work[0]);
 near(r.steps[1].predicted,inferPlayer('ownership',steps.slice(0,1)).next);
 const reverse=inferPlayer('ownership',all.slice(0,4));
 assert.ok(reverse.work[0]<r.work[0]);
 assert.equal(choices('outline').filter(e=>e.cue==='layout').length,1);
});
test('live prefixes equal an isolated replay with all chat and future events withheld',()=>{
 const raw=read('carer'),events=raw.events,expected=playReader().advance(events);
 const sim=replay({version:raw.version,seed:raw.seed,inputs:raw.inputs,initial:raw.initial});
 const reader=playReader();
 for(let t=0;t<=LENGTH;t+=HZ){
  const s=sim.until(t);
  const allowed=expected.filter(e=>e.tick<=t);
  assert.deepEqual(reader.advance(s.events),allowed);
  assert.deepEqual(playReader().advance(events,t),allowed);
 }
 const counted=expected.filter(e=>e.key==='priority');
 assert.deepEqual(counted.map(e=>e.side),[1,0,0,0,0]);
 assert.equal(events.filter(e=>e.type==='crab_tap').length,8);
});
test('idle, noise, automatic drops and repeated frames leave the prior alone',()=>{
 for(const name of ['idle','scribble']){
  const s=createSession(7),act=bot(name);
  while(s.tick<LENGTH)s.step(act(s));
  const observations=playReader().advance(s.events);
  assert.deepEqual(observations,[]);
  for(const key in lenses)assert.deepEqual(inferPlayer(key,observations).work,prior);
 }
 const forced=[C.kid,C.leave,C.sunset].map(t=>({type:'crab_drop',tick:at(t),displacement:22,gapChange:15}));
 assert.deepEqual(playReader().advance(forced),[]);
});
test('rescue choices diverge only at rescue and never count the same flood as answering a request',()=>{
 const [lift,cut,stay]=['carry','dig','stay'].map(choices);
 const before=rows=>rows.filter(e=>e.tick<=at(20));
 assert.deepEqual(before(lift),before(cut));assert.deepEqual(before(lift),before(stay));
 assert.equal(lift.at(-1).cue,'rescue');assert.equal(cut.at(-1).cue,'rescue');
 assert.equal(lift.at(-1).side,0);assert.equal(cut.at(-1).side,1);
 assert.ok(!stay.some(e=>e.cue==='rescue'));
 assert.ok(![...lift,...cut,...stay].some(e=>e.key==='feedback'));
 const exits=choices('fixer').filter(e=>e.key==='feedback');
 assert.deepEqual(exits.map(e=>e.side),[1,1,1]);
});
test('sustained fresh pours after damage distinguish returning from switching sites',()=>{
 const hit={type:'event_end',kind:'kid',tick:at(C.kidEnd),removed:50,affected:[cell(10,80)]};
 const stroke=(start,x)=>Array.from({length:HZ},(_,i)=>({type:'pour',tick:start+i,down:i===0,x,z:80,amount:5}));
 function response(x,y){
  const log=[...stroke(at(38),x),hit,...stroke(hit.tick+1,y)];
  assert.deepEqual(playReader().advance(log,hit.tick+HZ-1),[]);
  return playReader().advance(log);
 }
 assert.equal(response(10,90)[0].side,1);
 assert.equal(response(90,10)[0].side,0);
 assert.equal(response(10,10)[0].cue,'continuity');
});
