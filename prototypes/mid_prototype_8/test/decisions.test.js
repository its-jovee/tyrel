import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {at,createSession,LENGTH} from '../beach.js';
import {restore} from '../session.js';
import {decisions} from '../decisions.js';
import {keptFor} from '../career.js';
import {checkCopy} from '../tools/verify.js';
import {choices,choicePlay} from '../tools/choice-play.js';
const sample=n=>JSON.parse(readFileSync(new URL('../sessions/example-'+n+'.json',import.meta.url)));
const lead=n=>sample(n).chosen[0];
const title=n=>lead(n).interest.title;

test('every new decision replays from gestures without using the exported ranking, chat or bot identity',()=>{
 for(const name of choices){
  const raw=sample(name);
  const {game,record}=restore({version:raw.version,seed:raw.seed,inputs:raw.inputs,source:'unknown',chosen:[],dialogue:[{by:'player',text:'I love yellow'}]});
  assert.deepEqual(game.events,raw.events,name);
  assert.deepEqual(record.chosen,raw.chosen,name);
  assert.ok(record.chosen.length>=2&&record.chosen[0].interest,name);
  assert.deepEqual(keptFor(record),[]);
  assert.equal(record.chosen[0].rank,Math.max(...record.candidates.filter(m=>m.eligible).map(m=>m.rank)));
  for(const m of record.candidates){
   checkCopy(m,game);
   if(!m.interest)continue;
   const {proof,points,parts}=m.interest;
   assert.equal(Object.values(parts).reduce((a,b)=>a+b),points);
   assert.ok(points>=60&&points<=100);
   assert.ok(proof.every((e,i)=>e.tick>=m.from&&e.tick<=m.to&&(!i||e.tick>=proof[i-1].tick)));
  }
 }
});
test('overlapping distress clocks, an actual first pick and both outcomes are required',()=>{
 const raw=sample('priority'),find=events=>decisions(events).find(d=>d.variant==='rescue order');
 const pair=raw.events.filter(e=>e.type==='current_offshore'&&e.wave===49);
 const decision=find(raw.events);
 assert.equal(pair.length,2);
 assert.ok(pair.find(e=>e.crab==='yellow').deadline>pair.find(e=>e.crab==='coral').deadline);
 assert.equal(decision.facts.crab,'yellow');
 assert.match(decision.line,/Coral drifted out of reach/);
 assert.match(lead('both').line,/both back/);
 assert.equal(lead('both').interest.points,decision.interest.points);
 assert.equal(lead('priority').followUps['I only saw one'][1],'');
 assert.match(lead('priority').followUps['The countdown'][1],/who can wait/);
 assert.equal(find(raw.events.filter(e=>e.tick<decision.facts.tick)),undefined);
 assert.equal(find(raw.events.filter(e=>e!==pair[0])),undefined);
 assert.equal(find(raw.events.filter(e=>e.type!=='crab_pick')),undefined);
 assert.equal(find(raw.events.map(e=>e===pair[0]?{...e,deadline:e.tick+1}:e)),undefined);
});
test('a tap, a personal delivery, and an autonomous meal carry different evidence',()=>{
 assert.equal(title('seconds'),'A second helping');
 assert.equal(title('delivery'),'Taking turns');
 assert.equal(title('switch'),'Make a path or take over');
 assert.equal(title('redirect'),'A delivery redirected');
 assert.equal(lead('redirect').interest.parts['Time pressure'],undefined);
 assert.equal(lead('switch').interest.parts['Time pressure'],15);
 const idle=sample('idle');
 assert.ok(idle.events.some(e=>e.type==='food_shared'));
 assert.deepEqual(decisions(idle.events),[]);
 assert.equal(idle.chosen.length,2);
 assert.deepEqual(decisions(sample('redirect').events.filter(e=>e.type!=='food_target')),[]);
});
test('Teal must actually escape or be protected by the new stroke after asking',()=>{
 assert.equal(title('reinforce'),'An exit or a dry room');
 assert.equal(title('exit'),'An exit before the wave');
 assert.match(lead('exit').line,/wave reached Teal/);
 assert.match(lead('reinforce').line,/bank kept Teal dry/);
 assert.ok(!decisions(sample('guide').events).some(d=>d.variant==='reinforced'));
 assert.ok(!decisions(sample('exit').events.filter(e=>e.type!=='teal_exit')).some(d=>d.variant==='open door'));
 const before=sample('reinforce').events.filter(e=>e.type!=='crab_thought');
 assert.ok(!decisions(before).some(d=>d.variant==='reinforced'));
});
test('Coral needs a request, a move after the request and a wave with no intervening carry',()=>{
 const s=sample('inland');
 assert.match(lead('inland').line,/didn’t reach/);
 assert.match(lead('shore').line,/wave reached/);
 assert.ok(!decisions(s.events,at(22)-1).length);
 assert.equal(decisions(s.events,at(22))[0].variant,'inland');
 assert.ok(!decisions(s.events.filter(e=>e.reason!=='view')).length);
 const interrupted=s.events.concat({type:'crab_pick',crab:'coral',tick:at(17)}).sort((a,b)=>a.tick-b.tick);
 assert.ok(!decisions(interrupted).some(d=>d.variant==='inland'));
});
test('three different questions survive in a mixed session, with no extra claims from chat or later events',()=>{
 const r=sample('crossroads');
 assert.deepEqual(r.chosen.map(m=>m.variant),['rescue order','called over','inland']);
 for(const c of r.chosen)for(const b of r.chosen)if(c!==b)assert.ok(c.to<=b.from||b.to<=c.from);
 assert.ok(!r.candidates.some(m=>m.line.includes('sand came second')));
 for(let t=0;t<=LENGTH;t+=at(2))assert.deepEqual(decisions(r.events,t),decisions(r.events.filter(e=>e.tick<=t)));
});
test('8.5 playback keeps the earlier single rip and has no requests or decision points',()=>{
 const s=createSession(7,undefined,'crabs-8.5');
 while(s.tick<LENGTH)s.step(choicePlay(s,'priority'));
 const {game,record}=restore({version:s.version,seed:s.seed,inputs:s.inputs});
 assert.deepEqual(game.events,s.events);
 assert.ok(!game.events.some(e=>e.type==='berry_requests'||e.pair||e.reason==='view'));
 assert.ok(!record.candidates.some(c=>c.interest));
});
