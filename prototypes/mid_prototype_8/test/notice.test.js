import test from 'node:test';
import assert from 'node:assert/strict';
import {createSession,LENGTH,C,at,replay} from '../beach.js';
import {bot} from '../bots.js';
import {moments} from '../moments.js';
import {notice} from '../notice.js';
import {checkCopy} from '../tools/verify.js';

function play(seed,act){
 const s=createSession(seed);
 while(s.tick<LENGTH)s.step(act(s));
 return s;
}
const waveEnds=C.waves.map(w=>w.start+4);
// Builds a low bank beside coral and teal, never beside yellow, and taps coral as each wave goes out.
function carer(s){
 const t=s.tick+1,[coral,teal]=s.crabs;
 if(s.active||t>=at(C.leave))return null;
 const since=waveEnds.map(e=>t-at(e)).filter(u=>u>0).sort((a,b)=>a-b)[0];
 if(since===12||since===30)return {crab:coral.id,phase:'tap',x:coral.x,z:coral.z};
 if(since<at(2))return null;
 const c=Math.floor(t/at(3))%2?teal:coral,u=t%at(3);
 return {x:c.x-6+u/6,z:c.z-7,down:u===0};
}
test('a player who favours two crabs and taps after waves hears about both',()=>{
 const s=play(3,carer),found=notice(s),kinds=found.map(n=>n.kind+' · '+n.variant);
 assert.ok(kinds.includes('hearts · as the water went out'),kinds.join(', '));
 assert.ok(kinds.includes('first_after · a crab before the sand'),kinds.join(', '));
 assert.ok(kinds.includes('attention · one left out'),kinds.join(', '));
 const r=moments(s);
 assert.ok(r.chosen.some(c=>c.noticed));
 const copy=replay(JSON.parse(JSON.stringify({inputs:s.inputs,initial:s.initial,seed:3}))).until();
 for(const c of r.candidates)checkCopy(c,copy);
});
test('every answer to a noticed pattern leads to its own question about work',()=>{
 const s=play(3,carer);
 for(const c of moments(s).candidates.filter(c=>c.noticed)){
  const bridges=c.chips.slice(0,3).map(chip=>c.followUps[chip][1]);
  assert.equal(new Set(bridges).size,3,c.kind);
  for(const b of bridges)assert.match(b,/work|colleague|team|project/);
 }
});
test('stillness and random flicks produce no noticed pattern',()=>{
 for(const name of ['idle','scribble'])for(let seed=0;seed<4;seed++)assert.deepEqual(notice(play(seed,bot(name))),[],name+seed);
});
