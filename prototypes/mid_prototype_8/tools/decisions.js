import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {restore} from '../session.js';
import {checkCopy} from './verify.js';
// Re-score from inputs only. Never trust a saved conclusion or a label.
for(const name of ['crossroads','priority','both','reinforce','exit','shore','inland','seconds','delivery','switch','blocked','dig','carry','stay','fixer','idle']){
 const {seed,version,inputs}=JSON.parse(readFileSync(new URL('../sessions/example-'+name+'.json',import.meta.url)));
 const {record,game}=restore({seed,version,inputs});
 assert.ok(record.chosen.length>=2);
 for(const c of record.candidates)checkCopy(c,game);
 for(const c of record.chosen.slice(0,name==='crossroads'?3:1)){
  console.log([name,c.interest?.points??'unscored',c.line,c.question].join(' · '));
 }
}
