import {C,HZ,N,M,LENGTH,at,cell,pos,distance} from './config.js';

import {outline} from './home.js';
import {observations} from './network.js';
const total=list=>list.reduce((sum,e)=>sum+e.amount,0);
const ratio=(a,b)=>b>0&&a!=null?a/b:null;
const inside=(e,from,to)=>e.tick>=from&&e.tick<to;
const within=(events,from,to)=>events.filter(e=>inside(e,from,to));
export function concentration(pours){
 const tiles=new Map(),mass=total(pours);
 for(const e of pours){
  const id=Math.floor(e.x/C.tile)+N*Math.floor(e.z/C.tile);
  tiles.set(id,(tiles.get(id)||0)+e.amount);
 }
 return mass?[...tiles.values()].reduce((h,v)=>h+(v/mass)**2,0):null;
}
export function active(inputs,from,to){
 const seconds=new Set();
 let held=false;
 for(const p of inputs){
  if(p.tick>=to)break;
  if(p.phase==='tap'||p.phase==='test')continue;
  if(p.phase==='pick')held=p.tick;
  if(held&&p.phase==='drop'){
   for(let t=Math.max(from,held);t<p.tick;t+=HZ)seconds.add(Math.floor(t/HZ));
   held=false;
  }
  if(p.tick>=from)seconds.add(Math.floor(p.tick/HZ));
 }
 return seconds.size;
}
export function baseline(pours,inputs){
 const end=at(C.profiles[0])+1,first=pours[0]?.tick;
 if(!first||first>=end)return {first:null,rate:null,activity:0,seconds:0,hhi:null};
 const before=within(pours,first,end),seconds=active(inputs,first,end);
 return {first,rate:ratio(total(before),seconds),activity:seconds/(Math.ceil(end/HZ)-Math.floor(first/HZ)),seconds,hhi:concentration(before)};
}
export function pace(pours,end,base){
 const next=pours.find(e=>e.tick>=end);
 const restart=next?(next.tick-end)/HZ:null;
 const rate=total(within(pours,end,end+at(C.paceSeconds)))/C.paceSeconds;
 const paceRatio=ratio(rate,base.rate),[slow,steady,fast]=C.pace;
 return {restart,rate,paceRatio,pace:paceRatio===null?null:paceRatio<slow?'stopped':paceRatio<steady?'slowed':paceRatio<=fast?'steady':'sped up'};
}
export function jaccard(left,right){
 const a=new Set(left),b=new Set(right);
 const overlap=[...a].filter(i=>b.has(i)).length;
 return ratio(overlap,a.size+b.size-overlap);
}
export function relocation(a,b){
 const iou=jaccard(a.footprint,b.footprint),similarity=jaccard(a.labels,b.labels);
 const dz=a.centroid&&b.centroid?b.centroid.z-a.centroid.z:null;
 return {iou,dz,retreat:dz>=C.retreat,place:iou===null?null:iou>=C.same?'same place':iou>=C.nearby?'nearby':'elsewhere',
  similarity,kind:similarity===null?null:similarity>=C.sameKind?'same kind':similarity<C.newKind?'something new':'changed'};
}
export function dilate(cells,r){
 const zone=new Set();
 for(const i of cells){
  const {x,z}=pos(i);
  for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++){
   if(u*u+v*v<=r*r&&x+u>=0&&x+u<N&&z+v>=0&&z+v<M)zone.add(i+u+v*N);
  }
 }
 return zone;
}
export function repair(end,pours,events,snapshots,base){
 const from=end.tick,to=from+at(C.repairSeconds),zone=dilate(end.affected,C.dilate);
 const next=within(pours,from,to);
 const share=ratio(total(next.filter(p=>zone.has(cell(p.x,p.z)))),total(next));
 const outside=within(events,from,to).filter(e=>e.type==='crab_trample'&&!zone.has(cell(e.x,e.z)));
 const escaped=new Set(),sheltered=new Map();
 for(const snap of within(snapshots,from-HZ,to+1))for(const c of snap.crabs){
  if(sheltered.get(c.id)&&c.shelter<C.rest)escaped.add(c.id);
  sheltered.set(c.id,c.shelter>=C.rest);
 }
 const trample=outside.reduce((sum,e)=>sum+e.mass,0);
 return {removed:end.removed,mass:end.mass,zone:[...zone],share,repair:share===null?null:share>=C.repair?'repair-first':share<=C.builtOn?'built on':'mixed',
  fixation:ratio(concentration(next),base.hhi),trample,left:escaped.size,neglect:trample+escaped.size,colour:outside[0]?.crab??null};
}
function response(group,window){
 const last=group.last;
 const moved=window.some(e=>e.type==='crab_pick'&&e.crab===last.crab);
 if(moved)return 'moved them';
 const pours=window.filter(e=>e.type==='pour'),zone=dilate(group.cells,C.patchRadius);
 if(pours.length&&total(pours.filter(e=>zone.has(cell(e.x,e.z))))>=C.patch*total(pours))return 'repaired after them';
 for(const p of pours)for(const i of p.walls||[]){
  const q=pos(i);
  if(distance(q,last)<=C.ahead&&(q.x-last.x)*Math.cos(last.heading)+(q.z-last.z)*Math.sin(last.heading)>0)return 'walled them';
 }
 return 'let them be';
}
export function crabStyle(events){
 const groups=[],byCrab=new Map(),counts={};
 for(const e of events)if(e.type==='crab_trample'){
  let g=byCrab.get(e.crab);
  if(!g||e.tick-g.to>=C.episodeGap){
   g={from:e.tick,crab:e.crab,mass:0,cells:new Set()};groups.push(g);byCrab.set(e.crab,g);
  }
  g.last=e;g.to=e.tick;g.mass+=e.mass;
  for(const i of e.cells)g.cells.add(i);
 }
 const episodes=[];
 for(const g of groups)if(g.mass>=C.episodeMass){
  const end=g.to+at(C.responseSeconds);
  const overlap=end>LENGTH||[...C.waves.map(w=>[w.start,w.start+C.waveSeconds]),[C.kid,C.kidEnd],[C.leave,C.leave]].some(([a,b])=>g.to<at(b)&&end>=at(a));
  const action=overlap?null:response(g,within(events,g.to+1,end+1));
  if(action)counts[action]=(counts[action]||0)+1;
  const {last,...fields}=g;
  episodes.push({...fields,cells:[...g.cells],response:action});
 }
 const n=episodes.filter(e=>e.response).length;
 const [mode,k]=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0]||[null,0];
 return {episodes,n,k,counts,dominant:n>=C.minEpisodes&&k>=C.dominant*n?mode:null};
}
export function departure(events,sunset){
 const leave=events.find(e=>e.type==='crab_leave');
 if(!leave)return {crab:null,attempts:0,first:null,brought:0,allGone:true};
 const crab=leave.crab,after=events.filter(e=>e.tick>=leave.tick);
 const own=after.filter(e=>e.crab===crab),drops=own.filter(e=>e.type==='crab_drop'&&!e.current&&e.from>=leave.tick);
 const actions=after.filter(e=>(e.type==='crab_pick'&&!e.current&&e.crab===crab)||(e.type==='pour'&&e.leaverDistance!=null&&e.leaverDistance<=C.toward));
 const first=actions[0]?.tick,last=Math.max(...actions.map(e=>e.tick),...drops.map(e=>e.tick));
 const attempts=own.filter(e=>['crab_leave','crab_retry'].includes(e.type)).length;
 const blocks=own.filter(e=>e.type==='crab_blocked'&&e.fresh).length;
 const enclosed=sunset.crabs.find(c=>c.id===crab).enclosed,gone=own.some(e=>e.type==='crab_gone');
 const swept=own.find(e=>e.type==='current_lost');
 return {crab,attempts,...(swept?{swept:swept.tick}:{}),action:actions[0]?.type||null,first:first?(first-leave.tick)/HZ:null,brought:drops.filter(e=>e.dz>=C.toward).length,
  water:drops.some(e=>e.dz<=-C.toward),toEdge:drops.some(e=>e.dz<=-C.toward&&e.z===0),blocks,enclosed,walled:enclosed||blocks>=C.blocks,gone,letGo:!first&&gone,
  cost:after.filter(e=>e.tick>=first&&e.tick<=last&&e.type==='crab_trample'&&e.crab!==crab).reduce((m,e)=>m+e.mass,0)};
}
export function pauses(inputs){
 const spans=[];
 let held=false,prev=at(C.grace);
 const actions=new Set(inputs.filter(p=>p.phase!=='tap').map(p=>p.tick));
 const phases=new Map(inputs.filter(p=>p.crab||p.berry).map(p=>[p.tick,p.phase]));
 for(const p of inputs)if(p.tick<prev&&['pick','drop'].includes(p.phase))held=p.phase==='pick';
 for(let t=prev;t<=LENGTH;t++){
  const blocked=t>=at(C.kid)&&t<at(C.kidEnd);
  if(t===LENGTH||held||blocked||actions.has(t)){
   if(t-prev>=HZ)spans.push({from:prev,to:t,seconds:(t-prev)/HZ});
   prev=t+1;
  }
  if(phases.get(t)==='pick')held=true;
  if(phases.get(t)==='drop')held=false;
 }
 const longest=spans.reduce((a,b)=>a.seconds>=b.seconds?a:b,{seconds:0});
 const tail=spans.at(-1);
 // Someone who always leaves seven seconds between strokes hasn’t paused after seven.
 const sorted=spans.map(s=>s.seconds).sort((a,b)=>a-b);
 const usual=spans.length>=C.minEpisodes?sorted[Math.floor(sorted.length/2)]:0;
 return {longest,spans,usual,putDown:tail?.to===LENGTH&&tail.seconds>=C.putDown?tail:null};
}
export function firstMove(events){
 const e=events.find(e=>['crab_tap','pour','crab_pick','dig','food_lift'].includes(e.type));
 const type=!e?'none':e.type==='food_lift'?'berry':e.type==='dig'?'dug':e.type==='crab_pick'?'carried first':e.type==='crab_tap'?'tapped':e.distance<=C.R_HOME?'built by them':'built elsewhere';
 return {time:e?e.tick/HZ:null,type,variant:!e||e.tick>at(C.wait)?'waited':type,distance:e?e.distance??0:null,sea:e?.z??null,crab:e?.crab||e?.nearest||null};
}
export function metrics({events,snapshots,profiles,inputs,opening}){
 const pours=events.filter(e=>e.type==='pour'),base=baseline(pours,inputs);
 const [a,b,c]=profiles;
 const end=kind=>events.find(e=>e.type==='event_end'&&e.kind===kind&&(kind!=='sea'||e.wave===C.sea));
 const waves=events.filter(e=>e.type==='event_end'&&e.kind==='sea').map(({tick,wave,mass,removed,redeposited,crabs})=>({tick,wave,mass,removed,redeposited,crabs}));
 const first=firstMove(events);
 if(opening)Object.assign(first,outline(opening),{openingTick:opening.tick});
 const lastSnap=snapshots.at(-1);
 const sea={...pace(pours,end('sea').tick,base),...relocation(a,b),removed:end('sea').removed};
 const kid={...pace(pours,end('kid').tick,base),...repair(end('kid'),pours,events,snapshots,base)};
 const lastMass=total(pours.filter(p=>p.tick>=LENGTH-at(C.pushSeconds))),lastRatio=ratio(lastMass/C.pushSeconds,base.rate);
 const here=lastSnap.crabs.filter(c=>c.state!=='gone');
 const food=events.filter(e=>e.type.startsWith('food_'));
 const currents=events.filter(e=>e.type.startsWith('current_'));
 return {profiles,base,sea,kid,waves,first,...(food.length?{food}:{}),...(currents.length?{currents}:{}),rooms:events.filter(e=>e.type.startsWith('room_')||['crab_rescued','crab_drowned'].includes(e.type)),style:crabStyle(events),leaver:departure(events,lastSnap),idle:pauses(inputs),
  ...(snapshots[0]?.home?{habitat:observations(snapshots,events)}:{}),
  last:{mass:lastMass,ratio:lastRatio,push:lastRatio>=C.push},
  sunset:{present:here.length,sheltered:here.filter(c=>c.shelter>=C.rest).length,mass:lastSnap.mass}};
}
