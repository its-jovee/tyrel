import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {keptFor,optionsFor,careerPath} from '../career.js';
import {movement} from '../coach-view.js';
import {restore} from '../session.js';
const sample=JSON.parse(readFileSync(new URL('../sessions/example-burrows.json',import.meta.url)));
const {record}=restore(sample);
const m=record.chosen.find(m=>m.kind==='layout');

test('repeated spacing on the beach establishes a choice, no career preference',()=>{
 const moves=movement(record,m);
 assert.equal(m.variant,'separate');
 assert.equal(moves.length,3);
 assert.equal(new Set(moves.map(k=>k.crab)).size,3);
 assert.ok(moves.every(k=>k.gapChange>=6));
 assert.deepEqual(keptFor(record),[]);
});
test('the same layout supports different work questions, including no connection',()=>{
 const [privacy,needs,experiment]=m.chips.map(c=>careerPath('layout',c));
 assert.notEqual(privacy.bridge,needs.bridge);
 assert.equal(experiment.beachOnly,true);
 assert.equal(experiment.bridge,'');
 assert.equal(m.followUps[m.chips[2]][1],'');
 assert.deepEqual(optionsFor(m,{chip:m.chips[2],followUp:'Only testing'}),[]);
});
test('a personal example, a relevant topic and explicit confirmation are all required',()=>{
 const answer={id:m.id,chip:'Some privacy',text:'Some privacy',workKey:'focus'};
 const read=a=>keptFor({...record,answers:{[m.id]:a}});
 assert.deepEqual(read(answer),[]);
 answer.followUp='I use the first hour of the day for deep work.';
 assert.deepEqual(read(answer),[]);
 answer.kept=true;
 assert.equal(read(answer)[0].example,answer.followUp);
 assert.match(read(answer)[0].question,/uninterrupted/);
 for(const patch of [{workKey:'craft'},{kept:false},{followUp:''},{dismissed:true},{skipped:true},{corrected:true},{declined:true}]){
  assert.deepEqual(read({...answer,...patch}),[]);
 }
});
