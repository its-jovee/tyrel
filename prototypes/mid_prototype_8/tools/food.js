import assert from 'node:assert/strict';
import {createSession,LENGTH,replay} from '../beach.js';
import {playReader,inferPlayer} from '../player-model.js';
import {moments} from '../moments.js';
import {checkCopy} from './verify.js';
import {foodPlay} from './food-play.js';

const rows=[];
for(const name of ['doorway','delivery','switch','blocked']){
 const runs=[];
 for(let seed=0;seed<8;seed++){
  const s=createSession(seed);
  while(s.tick<LENGTH)s.step(foodPlay(s,name));
  const result=moments(s);
  const copy=replay(JSON.parse(JSON.stringify({seed,version:s.version,inputs:s.inputs}))).until();
  assert.deepEqual(copy.events,s.events);
  assert.deepEqual(copy.crabs,s.crabs);
  assert.deepEqual(copy.pantry,s.pantry);
  assert.deepEqual(copy.food,s.food);
  assert.deepEqual(moments(copy),result);
  assert.ok(result.chosen.length>=2);
  for(const c of result.candidates)checkCopy(c,s);
  const meals=s.events.filter(e=>e.type==='food_shared');
  const choices=playReader().advance(s.events).filter(e=>e.key==='food');
  const methods=s.events.filter(e=>e.type==='food_help').map(e=>e.method);
  assert.equal(choices.length,methods.length);
  if(name==='blocked')assert.equal(choices.length,0);
  runs.push({seed,meals:meals.length,choices:choices.length,pattern:methods.join(' + '),model:inferPlayer('food',choices),moment:result.chosen.find(c=>c.kind==='food')});
 }
 if(['doorway','delivery','switch'].includes(name))assert.ok(runs.filter(r=>r.choices).length>=6);
 const sample=runs.at(-1),[route,hand,neutral]=sample.model.work.map(x=>(100*x).toFixed(1)+'%');
 rows.push({name,observed:runs.filter(r=>r.choices).length+'/8',meals:runs.reduce((n,r)=>n+r.meals,0),sample:sample.pattern||'none',route,hand,neutral});
 console.log(name,'· seed 7 ·',sample.moment?.line,sample.moment?.question);
}
console.table(rows);
console.log('32 replays. Observed counts sessions with a qualifying choice. Meals are totals across eight seeds. Weights are for seed 7 only.');
