import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createSession,LENGTH,replay} from '../beach.js';
import {bot} from '../bots.js';
import {moments} from '../moments.js';
import {checkCopy} from './verify.js';

const targets={fixer:['after_kid','fixation'],fortress:['leaver','walled in'],burrows:['leaver','carried to the water'],
 elsewhere:['elsewhere','away from the crabs'],stopper:['after_sea','paused'],idle:['after_sea','didn’t rebuild'],scribble:null};
const runs=[],rows=[];
for(const [name,target] of Object.entries(targets)){
 const group=[];
 for(let seed=0;seed<8;seed++){
  const s=createSession(seed),act=bot(name);
  while(s.tick<LENGTH)s.step(act(s));
  const copy=replay(JSON.parse(JSON.stringify({inputs:s.inputs,initial:s.initial,seed}))).until();
  const result=moments(s),{metrics:m,chosen,candidates}=result,lead=chosen[0];
  assert.deepEqual(copy.a,s.a);assert.deepEqual(copy.crabs,s.crabs);assert.deepEqual(copy.events,s.events);
  assert.deepEqual(moments(copy),result);
  assert.ok(chosen.length>=2&&chosen.every(c=>c.eligible));
  for(const a of chosen)for(const b of chosen)if(a!==b)assert.ok(a.to<=b.from||b.to<=a.from);
  for(const c of candidates)checkCopy(c,copy);
  if(['idle','scribble'].includes(name))assert.ok(!candidates.some(c=>c.interest||c.noticed||c.kind==='crab_style'||['fixation','brought back'].includes(c.variant)),name+seed);
  const match=target?lead.kind===target[0]&&lead.variant===target[1]:null;
  group.push({name,seed,lead:lead.kind,variant:lead.variant,score:lead.score,match,moments:chosen.length,eligible:candidates.filter(c=>c.eligible).length,
   episodes:m.style.n,trample:m.kid.trample,repair:m.kid.share,restart:m.sea.restart,leaver:m.leaver,labels:m.profiles.map(p=>p.labels)});
 }
 runs.push(...group);
 const row={bot:name,target:target?.join(' · ')||'noise control',matches:target?group.filter(g=>g.match).length+'/8':'—',
  min:Math.min(...group.map(g=>g.moments)),strong:group.filter(g=>g.score>=.5).length+'/8'};
 if(target&&row.matches!=='8/8')console.log(name,group.filter(g=>!g.match).map(g=>[g.seed,g.variant,g.score.toFixed(2),g.leaver.walled]));
 rows.push(row);
}
const active=runs.filter(g=>!['idle','scribble'].includes(g.name));
// Random flicks should get the two guaranteed questions and no confident lead.
assert.ok(runs.every(g=>g.name!=='scribble'||g.score<.5),'noise control produced a strong lead');
const strong=active.filter(g=>g.score>=.5).length;
console.table(rows);
console.log(runs.length+' sessions with 2+ moments · '+strong+'/'+active.length+' active leads ≥ 0.5 · logs, numbers and replay verified');
writeFileSync(new URL('../moments.json',import.meta.url),JSON.stringify({rows,strong,runs},null,1)+'\n');
if(strong/active.length<.9||rows.some(r=>parseInt(r.matches)<6))process.exitCode=1;
