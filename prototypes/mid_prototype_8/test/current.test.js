import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {C,at,createSession,replay,LENGTH} from '../beach.js';
import {report,restore} from '../session.js';
import {inferPlayer,playReader,prior} from '../player-model.js';
import {checkCopy} from '../tools/verify.js';
import {roomPlay} from '../tools/room-play.js';

const load=name=>JSON.parse(readFileSync(new URL('../sessions/example-'+name+'.json',import.meta.url)));
const bare=()=>createSession(7);
const advance=(s,end,act=()=>null)=>{while(s.tick<end)s.step(act(s));return s};
const timing=s=>playReader().advance(s.events).filter(e=>e.key==='timing');

test('a short wash gives way to a rip and a real five-second offshore rescue window',()=>{
 const s=advance(bare(),at(13));
 assert.ok(s.events.some(e=>e.type==='current_start'&&!e.rip));
 assert.ok(s.crabs.every(c=>c.state!=='gone'));
 advance(s,at(22));
 const yellow=s.crabs.find(c=>c.state==='drifting');
 assert.equal(yellow.id,'yellow');assert.equal(yellow.z,0);
 const start=s.events.find(e=>e.type==='current_start'&&e.rip);
 assert.ok(start.z>50&&start.depth>=C.current.deep);
 advance(s,at(27)-1);assert.equal(yellow.state,'drifting');
 s.step();assert.equal(yellow.state,'gone');
 assert.equal(s.events.find(e=>e.type==='current_lost').from,start.tick);
 advance(s,LENGTH);
 assert.deepEqual(s.events.filter(e=>e.type==='current_lost').map(e=>e.crab),['yellow','coral','teal']);
 const result=report(s);
 assert.equal(result.metrics.sunset.present,0);
 assert.equal(result.metrics.leaver.letGo,false);
 assert.equal(result.chosen.find(m=>m.kind==='leaver').variant,'swept away');
 assert.deepEqual(playReader().advance(s.events),[]);
 assert.deepEqual(inferPlayer('timing',timing(s)).work,prior);
 assert.equal(s.events.filter(e=>e.type==='crab_drop').length,0);
});
test('one pass holds the first wave, reinforcement keeps the next wave back',()=>{
 function build(passes){
  return advance(bare(),at(22),s=>s.tick<at(passes)?{x:1+102*Math.abs(1-(s.tick/24)%2),z:47}:null);
 }
 const thin=build(1),high=build(4);
 const screens=s=>s.events.filter(e=>e.type==='event_end').map(e=>e.crabs.filter(c=>c.protected).length);
 assert.deepEqual(screens(thin),[3,0]);assert.deepEqual(screens(high),[3,3]);
 assert.ok(thin.crabs.some(c=>c.state==='drifting'));
 assert.ok(high.crabs.every(c=>!c.pull));
 assert.deepEqual(timing(high).map(e=>e.side),[0]);
});
for(const example of ['catch','rescue'])test(example+' replays from gestures with the intervention recorded only after it works',()=>{
 const s=advance(bare(),LENGTH,s=>roomPlay(s,example));
 const record=report(s,example),r=restore(load(example));
 assert.deepEqual(r.game.events,s.events);
 assert.deepEqual(r.game.crabs,s.crabs);
 assert.deepEqual(r.game.a,s.a);
 assert.deepEqual(r.record,record);
 // A later double rescue should outrank the first single rescue.
 assert.equal(record.chosen[0].variant,example==='catch'?'caught with sand':'rescue order');
 const single=record.chosen.find(c=>c.kind==='current');
 assert.equal(single.variant,example==='catch'?'caught with sand':'pulled ashore');
 const e=single.facts;
 assert.equal(playReader().advance(s.events,e.tick-1).length,0);
 assert.equal(timing(s)[0].tick,e.tick);assert.equal(timing(s)[0].side,1);
 assert.equal(timing(s).length,example==='catch'?1:3);
 assert.ok(!playReader().advance(s.events).some(e=>e.key==='ownership'||e.key==='feedback'));
 for(const c of record.candidates)checkCopy(c,s);
});
test('a drop back in the surf keeps its original deadline and earns no rescue',()=>{
 const s=advance(bare(),at(23)),c=s.crabs.find(c=>c.state==='drifting');
 s.step({crab:c.id,phase:'pick',x:c.x,z:0});
 s.step({crab:c.id,phase:'drop',x:c.x,z:2});
 assert.equal(c.state,'drifting');assert.equal(s.events.find(e=>e.type==='current_drop').dry,false);
 advance(s,at(27));assert.equal(c.state,'gone');assert.deepEqual(timing(s),[]);
 assert.deepEqual(replay(s).until(s.tick).events,s.events);
});
test('8.3 recordings use the old water behaviour and skip the new choice model',()=>{
 const old=restore({version:'crabs-8.3',seed:7,inputs:[]});
 assert.ok(!old.game.events.some(e=>e.type.startsWith('current_')));
 assert.equal(old.game.leaver.id,'teal');
 assert.equal(old.record.version,'crabs-8.3');
 assert.deepEqual(timing(old.game),[]);
});
test('testing a wave previews the copied bed without touching live water, sand or crabs',()=>{
 const stroke=s=>s.tick<at(1.5)?{x:10+s.tick,z:39}:null;
 const s=advance(bare(),at(2),stroke),control=advance(bare(),at(3),stroke);
 s.step({phase:'test'});advance(s,at(3));
 assert.ok(s.probe.water.some(d=>d>50));
 assert.deepEqual(s.water,control.water);assert.deepEqual(s.a,control.a);
 assert.deepEqual(s.crabs,control.crabs);
 assert.deepEqual(s.events.filter(e=>e.type!=='wave_test'),control.events);
 assert.deepEqual(playReader().advance(s.events),playReader().advance(control.events));
 const copy=replay(s).until(s.tick);
 assert.deepEqual(copy.events,s.events);assert.deepEqual(copy.probe.water,s.probe.water);
 s.step({x:50,z:39,down:true});assert.equal(s.probe,null);
 advance(s,at(10));s.step({phase:'test'});assert.equal(s.probe,null);
 assert.equal(s.events.filter(e=>e.type==='wave_test').length,1);
});
