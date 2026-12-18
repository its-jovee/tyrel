import test from 'node:test';
import assert from 'node:assert/strict';
import {C,N,LENGTH,HZ,at,bed,createSession,plan,replay} from '../beach.js';
import {enclosure,shelter,profile} from '../home.js';
import {trample,move} from '../crabs.js';
import {bot} from '../bots.js';
import {report,restore} from '../session.js';

test('recorded pours, taps, carries and settings replay to identical sand, crabs, log and questions',()=>{
 const s=createSession(7),act=bot('fixer');
 while(s.tick<LENGTH){
  if(s.tick===50)s.tune({width:1.05});
  const c=s.crabs[0];
  s.step(s.tick===at(26)?{crab:c.id,x:c.x,z:c.z,phase:'tap'}:act(s));
 }
 const run=report(s),copy=restore(JSON.parse(JSON.stringify(run)));
 assert.deepEqual(copy.game.a,s.a);
 assert.deepEqual(copy.game.crabs,s.crabs);
 assert.deepEqual(copy.record,run);
 assert.equal(run.snapshots.length,C.sunset);
 assert.equal(run.metrics.leaver.brought,3);
 assert.equal(run.metrics.leaver.attempts,3);
 assert.ok(run.events.some(e=>e.type==='crab_tap'));
 assert.equal(run.chosen[0].variant,'fixation');
 assert.ok(run.metrics.sea.iou>=C.same);
});
test('idle has two separate questions and makes no claim about an imaginary build',()=>{
 const s=replay({seed:7,inputs:[]}).until(),r=report(s);
 const before=s.snapshots.find(k=>k.tick===at(C.choose)).crabs;
 const survivors=before.filter(c=>c.state!=='gone');
 assert.equal(s.leaver.id,(survivors.find(c=>c.id==='teal')||survivors[0]).id);
 assert.ok(!s.events.some(e=>e.crab===s.leaver.id&&e.type==='current_lost'&&e.tick<at(C.leave)));
 assert.equal(replay({version:'crabs-8.3',seed:7,inputs:[]}).until().leaver.id,'teal');
 for(const c of r.chosen)assert.ok(c.confidence>=C.eligible);
 assert.deepEqual(r.chosen.map(c=>c.kind),['after_sea','leaver']);
 assert.ok(r.chosen[0].to<=r.chosen[1].from);
 assert.doesNotMatch(r.chosen[0].line,/took|again/);
});
test('a closed ring shelters both crabs and splits from a separate footprint',()=>{
 const s=createSession(1),a=s.a;
 for(let z=20;z<=30;z++)for(let x=20;x<=30;x++)if(x===20||x===30||z===20||z===30)a[x+N*z]=1;
 a[12]=.2;
 const p={x:25,z:25};
 assert.equal(shelter(a,p),1);
 assert.equal(enclosure(a,p),enclosure(a,{x:22,z:24}));
 assert.notEqual(enclosure(a,p),null);
 assert.equal(profile(s).structures.length,2);
 a[20+25*N]=0;
 assert.equal(enclosure(a,p),null);
});
test('feet dent low sand, cannot climb a tall wall',()=>{
 const s=createSession(0),c=s.crabs[0],i=11+50*N;
 Object.assign(c,{x:10.49,z:50,heading:0});s.tick=1;
 s.a[i-1]=.4;trample(s,c);assert.ok(Math.abs(s.a[i-1]-.385)<.0001);
 s.a[i]=.7;move(s,c);assert.equal(c.x,10.49);assert.equal(s.events.at(-1).type,'crab_blocked');
});
test('the kid widens the path until it takes at least 40%, and a wave only takes exposed sand',()=>{
 const a=bed();a[10]=100;a[140*N]=160;a[60*N]=10;
 const p=plan(a,'kid');assert.ok(p.removed>=C.kidLoss*p.mass);

 const s=createSession(0);
 while(s.tick<at(C.seaEnd))s.step(s.tick<20||s.tick>at(C.sea)?{x:45,z:40}:null);
 assert.ok(s.a.some(n=>n>0));assert.ok(s.inputs.length>20);
 assert.ok(s.events.some(e=>e.type==='event_end'&&e.kind==='sea'&&e.removed>0));
});
test('forced drop at an event stays in the replay input stream',()=>{
 const s=createSession(3);
 while(s.tick<at(C.kid)-2)s.step(null);
 const c=s.crabs.find(c=>c.state!=='gone');
 s.step({crab:c.id,phase:'pick',x:c.x,z:c.z});s.step();
 assert.equal(s.inputs.at(-1).phase,'drop');
 assert.deepEqual(replay(s).until(s.tick).events,s.events);
});
