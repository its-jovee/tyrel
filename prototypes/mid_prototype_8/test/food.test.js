import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {at,cell,distance,createSession,replay,LENGTH} from '../beach.js';
import {foodPlay} from '../tools/food-play.js';
import {playReader,inferPlayer,prior} from '../player-model.js';
import {restore} from '../session.js';
import {checkCopy} from '../tools/verify.js';
const run=(s,end,act=()=>null)=>{while(s.tick<end)s.step(act(s));return s};
const rows=(s,end)=>playReader().advance(s.events,end).filter(e=>e.key==='food');
const events=(s,type)=>s.events.filter(e=>e.type===type);
const sample=name=>JSON.parse(readFileSync(new URL('../sessions/example-'+name+'.json',import.meta.url)));
test('Yellow walks out and delivers to a moving friend, with no evidence about an idle player',()=>{
 const s=run(createSession(7),at(4));
 const [ready]=events(s,'food_ready'),[took]=events(s,'food_taken');
 assert.ok(distance(took,ready)<4&&s.food.picked);
 const [friend]=s.crabs.slice(1);
 run(s,at(6));
 const [meal]=events(s,'food_shared');
 assert.equal(meal.recipient,friend.id);assert.equal(meal.by,'yellow');
 assert.ok(meal.tick>took.tick&&distance(meal,ready)>18);
 assert.equal(friend.ate,meal.tick);assert.equal(s.pantry.served.teal,1);
 assert.deepEqual(rows(s),[]);
});
test('a tap can call a berry to Coral without deciding why the player tapped',()=>{
 const s=run(createSession(7),at(4)),c=s.crabs[0];
 s.step({phase:'tap',crab:c.id,x:c.x,z:c.z});
 run(s,at(9));
 assert.equal(events(s,'food_shared')[0].recipient,'coral');
 assert.deepEqual(rows(s),[]);
 assert.deepEqual(replay(s).until(s.tick).events,s.events);
});
test('a route counts only after Yellow crosses the dug wall and finishes the trip',()=>{
 for(const seed of [0,7]){
  const s=run(createSession(seed),at(8),s=>foodPlay(s,'doorway'));
  const [blocked]=events(s,'food_blocked'),[cross]=events(s,'food_crossed'),[meal]=events(s,'food_shared');
  assert.ok(blocked.tick<cross.cut&&cross.cut<=cross.tick&&cross.tick<meal.tick);
  assert.equal(cross.cell,cell(cross.x,cross.z));
  assert.deepEqual(rows(s,meal.tick-1),[]);
  assert.deepEqual(rows(s,meal.tick).map(e=>e.side),[0]);
 }
});
test('feeding after Yellow drifts out is recorded, with no extra vote for direct help',()=>{
 const s=sample('delivery');
 assert.ok(events(s,'food_shared').some(e=>e.tick>at(27)&&e.by==='player'));
 assert.deepEqual(rows(s).map(e=>e.side),[1,1]);
 const log=rows(s);
 assert.equal(inferPlayer('food',log).lead,1);
 assert.deepEqual(inferPlayer('food',log,false).work,prior);
});
test('a reversal brings both directions back together, a blocked path alone adds no weight',()=>{
 const s=sample('switch'),blocked=sample('blocked');
 const log=rows(s);
 assert.deepEqual(log.map(e=>e.side),[0,1]);
 assert.equal(inferPlayer('food',log).lead,null);
 assert.equal(s.chosen[0].variant,'changed approach');
 assert.ok(blocked.chosen.some(c=>c.kind==='food'&&c.variant==='blocked'));
 assert.deepEqual(rows(blocked),[]);
});
test('all food examples restore from gestures even after the exported conclusions are removed',()=>{
 for(const name of ['delivery','doorway','switch','blocked']){
  const s=sample(name);
  const {game,record}=restore({version:s.version,seed:s.seed,inputs:s.inputs});
  assert.deepEqual(game.events,s.events);
  assert.deepEqual(record.chosen,s.chosen);
  assert.ok(record.chosen.length>=2);
  for(const c of record.candidates)checkCopy(c,game);
 }
});
function ring(s,x,z,r,width=1){
 for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)
  if(Math.max(Math.abs(i),Math.abs(j))>r-width)s.a[cell(x+i,z+j)]=1.7;
}
test('Teal paces an enclosed room and runs through the door the player cuts',()=>{
 const s=createSession(7),c=s.crabs[1];
 Object.assign(c,{x:51,z:80});ring(s,51,80,14,4);
 run(s,at(3));
 assert.ok(c.closed&&c.state!=='rest');assert.equal(c.speech.text,'Where’s the door?');
 run(s,at(6),s=>s.tick<at(4)?{x:51,z:77-(s.tick-at(3))*.75,dig:true}:null);
 assert.ok(!c.closed&&c.z<66);assert.ok(events(s,'teal_exit').length);
});
test('Coral settles in a dry private seaside nook and wakes up when another crab moves in',()=>{
 const s=createSession(7),[c,t]=s.crabs;
 Object.assign(c,{x:18,z:43});ring(s,18,43,7);
 run(s,at(1));
 assert.ok(c.seaside);assert.equal(c.state,'rest');
 s.step({crab:t.id,phase:'pick',x:t.x,z:t.z});
 s.step({crab:t.id,phase:'drop',x:16,z:43});
 run(s,at(2));
 assert.equal(c.seaside,0);assert.notEqual(c.state,'rest');
});
test('8.4 replay keeps the original current and no food events',()=>{
 const s=replay({version:'crabs-8.4',seed:7,inputs:[]}).until(LENGTH);
 assert.equal(s.pantry,undefined);
 assert.equal(events(s,'food_ready').length,0);
 assert.deepEqual(events(s,'current_lost').map(e=>e.crab),['yellow','teal','coral']);
});
