import test from 'node:test';
import assert from 'node:assert/strict';
import {createSession,at,LENGTH,replay} from '../beach.js';
import {roomPlay} from '../tools/room-play.js';
import {moments} from '../moments.js';
import {checkCopy} from '../tools/verify.js';

function play(choice){
 const s=createSession(7);
 while(s.tick<LENGTH)s.step(roomPlay(s,choice));
 const r=moments(s);
 for(const c of r.candidates)checkCopy(c,s);
 assert.ok(r.chosen.length>=2);
 return {s,r};
}
test('a far starting corner does not mean a surrounding wall was built elsewhere',()=>{
 const {r}=play('outline');
 assert.deepEqual(r.metrics.first.inside,['coral','teal','yellow']);
 assert.equal(r.candidates.find(c=>c.kind==='first_move').variant,'outline');
 assert.ok(!r.candidates.some(c=>c.line.includes('away from all three')));
});
test('tap hearts and the first reaction are driven by recorded input',()=>{
 const s=createSession(7),c=s.crabs[0];
 s.step({crab:c.id,x:c.x,z:c.z,phase:'tap'});assert.equal(c.heartAt,1);
 const z=c.z;s.step({x:c.x,z:z-7,down:true});assert.ok(c.z>z);
 assert.equal(c.state,'scurry');assert.deepEqual(replay(s).until(2).crabs,s.crabs);
});
test('the same first wave reaches bare sand and is stopped by a hand-drawn ridge',()=>{
 const compare=wall=>{
  const s=createSession(7);
  while(s.tick<at(13))s.step(wall&&s.tick<at(6)?{x:1+102*Math.abs((s.tick/72)%2-1),z:38}:null);
  return s.events.find(e=>e.type==='event_end').crabs;
 };
 assert.ok(compare(false).every(c=>c.hit));assert.ok(compare(true).every(c=>c.protected));
});
test('guidance requires movement away from a pour before closure',()=>{
 const {s,r}=play('guide');
 const g=r.candidates.find(c=>c.variant==='guided inside');
 assert.ok(g);assert.equal(g.facts.crab,'teal');
 assert.ok(s.events.some(e=>e.type==='crab_react'&&e.tick===g.facts.guideTick));
});
for(const choice of ['stay','dig','carry'])test('recorded flooded room · '+choice,()=>{
 const {s,r}=play(choice);
 assert.equal(r.chosen[0].kind,'flood');
 const event=s.events.find(e=>e.type==='room_flooded');
 assert.equal(event.crab,'teal');
 const end=s.events.find(e=>e.type==='crab_rescued'||e.type==='crab_drowned');
 assert.equal(end.from,event.tick);
 if(choice==='stay'){
  assert.equal(end.type,'crab_drowned');assert.equal(end.tick-event.tick,at(5));
  assert.equal(s.crabs[1].state,'gone');
 }else{
  assert.equal(end.by,choice);assert.ok(!s.crabs[1].drowned);
 }
 const copy=replay(JSON.parse(JSON.stringify({seed:s.seed,inputs:s.inputs}))).until();
 assert.deepEqual(copy.water,s.water);assert.deepEqual(copy.pool,s.pool);assert.deepEqual(copy.events,s.events);
 assert.deepEqual(moments(copy),r);
});
