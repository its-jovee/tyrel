import test from 'node:test';
import assert from 'node:assert/strict';
import {C,N,HZ,at,cell,createSession,replay} from '../beach.js';
import {sampleHome,banks} from '../habitat.js';
import {chambers} from '../rooms.js';
import {profile} from '../home.js';
import {conditional,models,infer,observations} from '../network.js';
import {bot} from '../bots.js';
import {roomPlay} from '../tools/room-play.js';

const sum=row=>row.reduce((a,b)=>a+b,0);
function normalized(row){
 assert.ok(row.every(x=>x>=0&&x<=1));assert.ok(Math.abs(sum(row)-1)<1e-7);
}
test('each conditional distribution and every missing-evidence combination normalises',()=>{
 for(const [key,m] of Object.entries(models)){
  for(const row of [...m.primary,...m.secondary,...m.context,...m.action])normalized(row);
  m.labels.forEach((_,h)=>m.states[0].forEach((_,a)=>normalized(m.states[1].map((_,b)=>conditional(m,h,a,b)))));
  for(let mask=0;mask<8;mask++){
   const result=infer(key,[1,2,0],[mask&1,mask&2,mask&4]);
   normalized(result.posterior);
   if(!mask)assert.deepEqual(result.posterior,result.prior);
  }
 }
});
test('muting occupancy integrates it out while keeping the observed spacing',()=>{
 const m=models.rooms;
 const a=infer('rooms',[0,0,null],[false,true,true]);
 const b=infer('rooms',[1,0,null],[false,true,true]);
 assert.deepEqual(a,b);
 const likelihood=m.primary.map((row,h)=>sum(row.map((p,i)=>p*conditional(m,h,i,0))));
 for(let h=0;h<3;h++)assert.ok(Math.abs(a.posterior[h]-likelihood[h]/sum(likelihood))<1e-7);
});
test('a wide room, three adjacent rooms and three close crabs in open space are different observations',()=>{
 const s=createSession(2);s.tick=at(2);
 s.crabs.forEach((c,i)=>Object.assign(c,{x:44+i*8,z:72}));
 function measure(){
  chambers(s);const snap=profile(s,false);sampleHome(s,snap);return snap.home;
 }
 const open=measure();assert.equal(open.pattern,'open');assert.equal(open.farthest,16);
 for(let x=6;x<=99;x++)for(let z=28;z<=120;z++)if(x===6||x===99||z===28||z===120)s.a[cell(x,z)]=1;
 const one=measure();assert.equal(one.pattern,'shared');assert.equal(one.parts,1);assert.equal(one.front,28);
 for(const x of [48,56])for(let z=28;z<=120;z++)s.a[cell(x,z)]=1;
 const split=measure();assert.equal(split.pattern,'separate');assert.equal(split.farthest,16);
 assert.equal(split.parts,1);assert.equal(split.rooms.length,3);
 s.a[cell(48,60)]=0;
 assert.equal(measure().pattern,'mixed');
});
test('a low bridge does not connect two crests, a swipe does, and the join is replayable',()=>{
 const a=new Float32Array(N*C.rows);
 for(let i=5;i<35;i++)a[i]=i===20?.59:.81;
 const old=banks(a);assert.equal(old.sizes.length,2);
 a[20]=.61;assert.equal(banks(a,old.ids).joined.length,1);
 const s=createSession(7);while(s.tick<at(8))s.step(roomPlay(s,'join'));
 const facts=observations(s.snapshots,s.events).frames;
 assert.equal(facts[4].parts,2);assert.equal(facts[5].joined,1);assert.equal(facts[5].parts,1);
 assert.deepEqual(replay(s).until(at(8)).snapshots,s.snapshots);
});
test('ordinary fast swipes leave an unbroken wall, another pass raises it',()=>{
 const s=createSession(7);
 for(let i=0;i<=16;i++)s.step({x:10+i*5,z:34,down:!i,end:i===16});
 for(let i=0;i<14;i++)s.step(null);
 const h=()=>Math.min(...s.a.slice(cell(14,34),cell(87,34)));
 const first=h();assert.ok(first>=C.H_CLIMB);
 for(let i=0;i<=16;i++)s.step({x:90-i*5,z:34,down:!i,end:i===16});
 for(let i=0;i<14;i++)s.step(null);
 assert.ok(h()>first);
});
test('taps, attention, and a newly dug opening have distinct physical consequences',()=>{
 const s=createSession(7),[coral,teal,yellow]=s.crabs;
 const tap=c=>s.step({x:c.x,z:c.z,phase:'tap',crab:c.id});
 tap(coral);assert.ok(coral.hideUntil>s.tick);assert.equal(yellow.visit.id,'coral');
 tap(teal);assert.equal(teal.state,'scurry');assert.equal(yellow.visit.id,'teal');
 tap(yellow);assert.ok(yellow.waveUntil>s.tick);
 assert.equal(new Set(s.events.filter(e=>e.type==='crab_thought').map(e=>e.text)).size,3);
 s.a[cell(teal.x+10,teal.z)]=1;
 s.step({dig:true,x:teal.x+10,z:teal.z});
 assert.ok(teal.exit.until>s.tick);
});
test('spontaneous wandering and random flicks produce no evidence in any model',()=>{
 for(const id of ['idle','scribble']){
  const s=createSession(4),act=bot(id);
  while(s.tick<25*HZ)s.step(act(s));
  const data=observations(s.snapshots,s.events);
  for(const f of data.frames)for(const values of Object.values(f.evidence))assert.deepEqual(values,[null,null,null]);
 }
});
test('a carry compares both positions against fixed neighbours, even if they walk during the lift',()=>{
 const s=createSession(7),c=s.crabs[0];
 const x=c.x,z=c.z,others=s.crabs.slice(1).map(k=>({...k}));
 s.step({crab:c.id,x,z,phase:'pick'});
 for(let i=0;i<2*HZ;i++)s.step(null);
 s.step({crab:c.id,x:x+14,z,phase:'drop'});
 // The crab can take its first independent step on the release tick.
 const release=s.events.find(e=>e.type==='crab_drop');
 const expected=others.reduce((n,k)=>n+Math.hypot(release.x-k.x,release.z-k.z)-Math.hypot(x-k.x,z-k.z),0)/2;
 assert.ok(Math.abs(release.gapChange-expected)<1e-6);
});
