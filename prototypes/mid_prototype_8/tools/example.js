import {writeFileSync} from 'node:fs';
import {createSession,LENGTH} from '../beach.js';
import {bot} from '../bots.js';
import {report} from '../session.js';

import {choices,choicePlay} from './choice-play.js';
import {foodPlay} from './food-play.js';
import {roomPlay} from './room-play.js';
import {checkCopy} from './verify.js';

const meals=['doorway','delivery','switch','blocked'];
for(const name of ['fixer','outline','guide','dig','carry','stay','fortress','burrows','elsewhere','idle','join','rescue','catch',...meals,...choices]){
 const s=createSession(7),act=['fixer','burrows','fortress','elsewhere','idle'].includes(name)?bot(name):s=>(choices.includes(name)?choicePlay:meals.includes(name)?foodPlay:roomPlay)(s,name);
 while(s.tick<LENGTH)s.step(act(s));
 const data=report(s,name);
 for(const c of data.candidates)checkCopy(c,s);
 writeFileSync(new URL('../sessions/example-'+name+'.json',import.meta.url),JSON.stringify(data)+'\n');
 const lead=data.chosen[0];
 console.log(name,lead.kind,lead.line,lead.question);
}
