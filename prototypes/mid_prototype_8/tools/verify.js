import assert from 'node:assert/strict';
import {C,HZ,at,cell} from '../config.js';
import {dilate,crabStyle,pauses} from '../metrics.js';
import {decisions} from '../decisions.js';
import {notice} from '../notice.js';

export function checkCopy(c,s){
 assert.ok(Number.isFinite(c.rank),c.kind+' · '+c.variant);
 const {kind,variant,line,question,chips,followUps}=c;
 for(const text of [line,question,...chips,...Object.values(followUps).flat()]){
  assert.doesNotMatch(text,/\b(you are|score|good|bad|resilien\w*|conscientious\w*|introvert\w*|extrovert\w*|perfectionis\w*|empathetic|personality|trait|persistent|grit)\b/i);
 }
 assert.ok(question.endsWith('?')&&!question.startsWith('Are you'));
 assert.ok(chips.length>=5&&chips.length<=6);
 assert.deepEqual(chips.slice(-2),['Something else','Leave it aside']);
 assert.deepEqual(Object.keys(followUps),chips);
 const expected=[];
 const restart=kind=>{
  const end=s.events.find(e=>e.type==='event_end'&&e.kind===kind&&(kind!=='sea'||e.wave===C.sea)).tick;
  const p=s.events.find(e=>e.type==='pour'&&e.tick>=end);
  if(p&&(p.tick-end)/HZ>=.1)expected.push(Number(((p.tick-end)/HZ).toFixed(1)));
 };
 if(kind==='after_sea'&&['paused','same again','continued'].includes(variant))restart('sea');
 if(kind==='after_kid'){
  const hit=s.events.find(e=>e.type==='event_end'&&e.kind==='kid');
  const zone=dilate(hit.affected,C.dilate),pours=s.events.filter(e=>e.type==='pour'&&e.tick>=hit.tick&&e.tick<hit.tick+at(C.repairSeconds));
  const sum=ps=>ps.reduce((n,p)=>n+p.amount,0);
  expected.push(C.repairSeconds);
  const share=sum(pours.filter(p=>zone.has(cell(p.x,p.z))))/sum(pours);
  if(pours.length&&share!==1)expected.push(Math.round(100*share));
 }
 if(kind==='leaver'){
  const own=s.events.filter(e=>e.crab===c.facts.crab&&e.tick>=at(C.leave));
  const n=own.filter(e=>e.type==='crab_drop'&&!e.current&&e.from>=at(C.leave)&&e.dz>=C.toward).length;
  if(variant==='brought back'&&n>1)expected.push(n);
  if(variant==='walled in'&&!c.facts.enclosed)assert.ok(own.filter(e=>e.type==='crab_blocked'&&e.fresh).length>=C.blocks);
 }
 if(kind==='first_move'&&variant==='waited')expected.push(C.wait);
 if(kind==='last_push')expected.push(C.pushSeconds);
 if(kind==='contrast'&&c.facts.metric==='restart'){restart('sea');restart('kid')}
 if(kind==='stopped'){
  const spans=pauses(s.inputs);expected.push(Number((spans.putDown||spans.longest).seconds.toFixed(1)));
 }
 if(kind==='crab_style'){const {k,n}=crabStyle(s.events);expected.push(k,n)}
 if(kind==='join')assert.ok(s.events.some(e=>e.type==='wall_join'&&e.tick===c.facts.tick));
 if(kind==='layout'){
  const span=s.snapshots.filter(row=>row.tick>=c.facts.from&&row.tick<=c.facts.to);
  assert.ok(span.length>=3);
  for(const row of span){
   assert.equal(row.home.inside,3);
   assert.equal(row.home.rooms.length,{separate:3,shared:1,mixed:2}[variant]);
   assert.equal(row.home.disturbance,null);
  }
 }
 if(kind==='shelter'){
  const w=s.events.find(e=>e.wave===c.facts.wave&&e.type==='event_end');
  assert.ok(w.crabs.some(k=>k.id===c.facts.crab&&k.protected&&!k.hit&&!k.lifted));
  if(c.facts.other)assert.ok(w.crabs.some(k=>k.id===c.facts.other&&k.hit));
 }
 if(kind==='trap')assert.ok(s.events.some(e=>e.type==='room_closed'&&e.crab===c.facts.crab&&e.tick===c.facts.tick&&e.cause==='pour'));
 // Noticed patterns write counts as words. Rebuild the whole line from the replayed log.
 if(c.noticed)assert.ok(notice(s).some(n=>n.kind===kind&&n.variant===variant&&n.line===line&&JSON.stringify(n.facts)===JSON.stringify(c.facts)),line);
 if(c.interest){
  const trace=decisions(s.events).find(d=>d.interest.title===c.interest.title&&d.interest.proof.at(-1).tick===c.interest.proof.at(-1).tick);
  assert.deepEqual(trace.interest,c.interest);
  assert.equal(c.rank,c.interest.points/100);
  if(trace.line)assert.equal(line,trace.line);
  assert.equal(question,trace.question);
  for(const e of c.interest.proof)assert.ok(s.events.some(k=>k.tick===e.tick&&k.type===e.event));
 }
 if(kind==='food'){
  const log=s.events.filter(e=>e.type.startsWith('food_'));
  if(variant==='blocked')assert.ok(log.some(e=>e.type==='food_blocked'&&e.tick===c.facts.tick));
  for(const trip of c.facts.trips||[]){
   const events=log.filter(e=>e.trip===trip),help=events.find(e=>e.type==='food_help');
   assert.ok(events.some(e=>e.type==='food_shared'&&e.recipient===help.recipient&&e.tick===help.tick));
   if(help.method==='dig'){
    const cross=events.find(e=>e.type==='food_crossed'&&e.cut===help.from&&e.tick===help.action);
    assert.ok(cross&&cross.cell===cell(cross.x,cross.z)&&cross.tick<=help.tick);
    assert.ok(s.events.some(e=>e.type==='dig'&&e.tick===cross.cut&&e.removed>0));
   }
   if(help.method==='feed'||help.method==='move')assert.ok(events.some(e=>e.type==='food_drop'&&e.from===help.from&&!e.forced&&e.travel>=6));
   if(help.method==='lift')assert.ok(s.events.some(e=>e.type==='crab_drop'&&e.crab==='yellow'&&e.from===help.from&&!e.current));
  }
 }
 if(kind==='current'){
  const e=c.facts;
  assert.ok(s.events.some(k=>k.type==='current_start'&&k.crab===e.crab&&k.tick===e.from&&k.rip));
  assert.ok(s.events.some(k=>k.type===e.type&&k.crab===e.crab&&k.tick===e.tick&&k.from===e.from));
  if(variant==='caught with sand')assert.ok(e.fresh&&e.reason==='bank');
  else assert.ok(e.dry&&!e.forced&&s.events.some(k=>k.type==='crab_drop'&&k.tick===e.tick&&k.crab===e.crab));
 }
 if(kind==='flood')assert.ok(s.events.some(e=>e.tick===c.facts.tick&&e.from===c.facts.from&&e.crab===c.facts.crab));
 assert.deepEqual((line.match(/\d+(?:\.\d+)?/g)||[]).map(Number),expected,line);
}
