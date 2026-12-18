import test from 'node:test';
import assert from 'node:assert/strict';
import {C,HZ,N,at,LENGTH,cell,createSession} from '../beach.js';
import {profile} from '../home.js';
import {firstMove,pauses,departure,repair,pace,baseline,crabStyle,relocation,metrics} from '../metrics.js';
import {moments} from '../moments.js';
import {checkCopy} from '../tools/verify.js';

const pour=(t,x=10,z=10,amount=10)=>({tick:at(t),type:'pour',x,z,amount,nearest:'coral',distance:3});
const incident=(t,crab='teal')=>({tick:at(t),type:'crab_trample',x:22,z:30,heading:0,crab,mass:.25,cells:[cell(22,30)]});

test('profile reports a shared enclosure, home zone, footprint, bounds and mass',()=>{
 const s=createSession(0);
 s.crabs.forEach((c,i)=>Object.assign(c,{x:50+2*i,z:50}));
 for(let x=45;x<=59;x++)for(let z=44;z<=56;z++)if(x===45||x===59||z===44||z===56)s.a[cell(x,z)]=1;
 const p=profile(s);
 assert.deepEqual(p.labels,['Walls','Together']);assert.equal(p.share,1);
 assert.equal(p.structures[0].area,52);assert.equal(p.mass,52);
 assert.deepEqual(p.centroid,{x:52,z:50});
 assert.deepEqual(p.structures[0].bounds,{left:45,right:59,top:44,bottom:56});
 s.a.fill(0);s.a[0]=1;
 assert.deepEqual(profile(s).labels,['Together','Elsewhere','Sketch']);
 s.a.fill(0);for(let i=0;i<900;i++)s.a[i]=.11;
 assert.ok(profile(s).labels.includes('Low and wide'));
});
test('baseline counts active seconds, held time and 7-cell tile HHI',()=>{
 const p=[pour(10),pour(10.2),pour(12,21,21,20)];
 const b=baseline(p,[...p,{tick:at(13),phase:'pick'},{tick:at(15),phase:'drop'}]);
 assert.equal(b.seconds,5);assert.equal(b.activity,5/(C.sea-10));assert.equal(b.rate,8);assert.equal(b.hhi,.5);
 assert.equal(baseline([],[]).rate,null);
});
test('restart, pace bands, overlap, retreat and kind use the player’s own baseline',()=>{
 const a={footprint:[1,2,3,4],labels:['Tall','Walls'],centroid:{z:40}};
 const b={footprint:[1,2,3,5],labels:['Walls','Tall','Apart'],centroid:{z:48}};
 const result=relocation(a,b);
 assert.equal(result.iou,.6);assert.equal(result.place,'same place');assert.equal(result.retreat,true);
 assert.equal(result.kind,'same kind');
 assert.equal(relocation(a,{...b,labels:['Sketch'],footprint:[7]}).kind,'something new');
 for(const [mass,label] of [[0,'stopped'],[20,'slowed'],[70,'steady'],[130,'steady'],[140,'sped up']]){
  const p=pace(mass?[pour(39,15,12,mass)]:[],at(34),{rate:10});
  assert.equal(p.pace,label);assert.equal(p.restart,mass?5:null);
 }
});
test('kid zone extends three cells and excludes late pours and inside trampling',()=>{
 const end={tick:at(63),affected:[10+10*N],mass:100,removed:40};
 const frames=[{tick:at(63),crabs:[{id:'coral',shelter:.69}]},{tick:at(64),crabs:[{id:'coral',shelter:.3}]}];
 const m=repair(end,[pour(64,13,10,60),pour(65,14,10,40),pour(78)], [incident(65),{...incident(66),x:10,z:10}],frames,{hhi:.5});
 assert.equal(m.share,.6);assert.equal(m.repair,'repair-first');assert.equal(m.left,1);
 assert.equal(m.fixation,1.04);assert.equal(m.trample,.25);assert.equal(m.neglect,1.25);
});
test('episodes split at 12 ticks, skip scripted events, and distinguish all four responses',()=>{
 const events=[1,9,23,24.5,27,56].flatMap(t=>[incident(t),incident(t+.25)]);
 events.push({...incident(23),tick:at(23.75)},{...incident(23),tick:at(24)});
 const {episodes,n}=crabStyle(events.sort((a,b)=>a.tick-b.tick));
 assert.equal(episodes.length,7);assert.equal(n,4);assert.equal(episodes.at(-1).response,null);
 for(const [action,response] of [[{type:'crab_pick',crab:'teal'},'moved them'],[pour(0,23,31),'repaired after them'],
  [{...pour(0,27,30),walls:[cell(26,30)]},'walled them'],[pour(0,55,88),'let them be']]){
  const list=[2,23,42,60].flatMap(t=>[incident(t),incident(t+.125),{...action,tick:at(t+1)}]);
  const m=crabStyle(list);
  assert.equal(m.n,4);assert.equal(m.k,4);assert.equal(m.dominant,response);
 }
});
test('the departure records direction, repeated blocks, letting go and cost during attention',()=>{
 const e=(type,time,fields={})=>({type,tick:at(time),crab:'teal',...fields});
 const leave=e('crab_leave',90),gone=e('crab_gone',103),end={crabs:[{id:'teal',enclosed:false}]};
 assert.equal(departure([leave,gone],end).letGo,true);
 const m=departure([leave,e('crab_pick',91),incident(92,'coral'),e('crab_drop',93,{dz:6,from:at(91)}),
  ...[94,95,96].map(t=>e('crab_blocked',t,{fresh:true})),e('crab_retry',97),e('crab_drop',100,{dz:-10,from:at(99)}),gone],end);
 assert.equal(m.brought,1);assert.equal(m.water,true);assert.equal(m.first,1);assert.equal(m.walled,true);
 assert.equal(m.attempts,2);assert.equal(m.cost,.25);assert.equal(m.letGo,false);
});
test('first gesture, inactivity and last push do not count animation time as play',()=>{
 assert.equal(firstMove([pour(5)]).variant,'built by them');
 assert.equal(firstMove([pour(5.1)]).variant,'waited');
 assert.equal(firstMove([{tick:1,type:'crab_tap'}]).variant,'tapped');
 assert.equal(firstMove([{tick:1,type:'dig'},pour(3)]).variant,'dug');
 const times=pauses([pour(20),pour(44),pour(75)]);
 assert.ok(times.spans.every(p=>p.to<=at(C.kid)||p.from>=at(C.kidEnd)));
 assert.equal(times.longest.seconds,31-1/HZ);
 const s=createSession(2);
 while(s.tick<LENGTH)s.step(s.tick===20||s.tick>=at(C.sunset-10)?{x:44,z:70}:null);
 const m=metrics(s);assert.equal(m.last.push,true);
 const r=moments(s,m);
 for(const c of r.candidates)checkCopy(c,s);
 assert.ok(r.candidates.some(c=>c.kind==='last_push'));
});
