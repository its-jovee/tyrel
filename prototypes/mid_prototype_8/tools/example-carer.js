import {writeFileSync} from 'node:fs';
import {createSession,LENGTH,C,at} from '../beach.js';
import {report} from '../session.js';

// Builds beside coral and teal, never beside yellow, and taps coral as each wave goes out.
const ends=C.waves.map(w=>w.start+4);
export function carer(s){
 const t=s.tick+1,[coral,teal]=s.crabs;
 if(s.active||t>=at(C.leave))return null;
 const since=ends.map(e=>t-at(e)).filter(u=>u>0).sort((a,b)=>a-b)[0];
 if(since===12||since===30)return {crab:coral.id,phase:'tap',x:coral.x,z:coral.z};
 if(since<at(2))return null;
 const c=Math.floor(t/at(3))%2?teal:coral,u=t%at(3);
 return {x:c.x-6+u/6,z:c.z-7,down:u===0};
}
if(import.meta.url.endsWith(process.argv[1])){
 const s=createSession(3);
 while(s.tick<LENGTH)s.step(carer(s));
 const data=report(s,'carer');
 writeFileSync(new URL('../sessions/example-carer.json',import.meta.url),JSON.stringify(data)+'\n');
 for(const c of data.chosen)console.log(c.kind+' · '+c.variant,'·',c.line);
}
