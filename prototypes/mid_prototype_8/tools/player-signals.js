// A forecast is made from earlier choices of the same type in this session.
// The scripted policies test the mechanics. They provide no labels for work.
import {createSession,LENGTH} from '../beach.js';
import {names,bot} from '../bots.js';
import {playReader,lenses,inferPlayer} from '../player-model.js';
import assert from 'node:assert/strict';

const summary=Object.keys(lenses).map(key=>({key,active:0,repeats:0,hits:0,ties:0,error:0,repeatError:0}));
for(const name of Object.keys(names))for(let seed=0;seed<8;seed++){
 const s=createSession(seed),act=bot(name);
 while(s.tick<LENGTH)s.step(act(s));
 const decisions=playReader().advance(s.events);
 if(['idle','scribble'].includes(name))assert.equal(decisions.length,0);
 for(const row of summary){
  const {key}=row;
  const choices=decisions.filter(e=>e.key===key);
  if(choices.length)row.active++;
  for(let i=1;i<choices.length;i++){
   // Compare the specific next test shown in the UI. The context must
   // match, so a wall closure is never graded as a predicted carry.
   const e=choices[i];
   if(e.cue!==lenses[key].cue)continue;
   const {next}=inferPlayer(key,choices.slice(0,i));
   const correct=e.side===0?next:1-next;
   row.repeats++;
   if(Math.abs(correct-.5)<1e-8)row.ties++;
   else if(correct>.5)row.hits++;
   row.error+=(1-correct)**2;
   row.repeatError+=Number(e.side!==choices[i-1].side);
  }
 }
}
console.table(summary.map(({key,active,repeats,hits,ties,error,repeatError})=>({
 topic:key,sessions:active,forecasts:repeats,hits,ties,
 brier:repeats?(error/repeats).toFixed(3):'—',
 repeatLastHits:repeats-repeatError
})));
console.log('56 scripted sessions · 8 seeds per policy · idle and flicks gave zero updates.');
console.log('Lower Brier is better. Always assigning equal probabilities gives 0.250. No human work labels.');
