import {C,HZ,N,SIZE,at,cell,pos,distance} from './config.js';
import {say} from './personality.js';

// A berry stays on the beach until someone actually eats it. Each fresh
// delivery gets a new trip id. Pauses between harvests leave time to build.
export const harvest={spots:[[78,46],[67,41],[29,31],[81,35],[41,32],[23,41],[77,33],[40,31]],times:[.65,15.25,23,35,43,54,62,72],walk:14,reach:8};
export function startForage(s){
 s.pantry={trip:0,after:0,served:{teal:0,coral:0}};
 s.dugAt=new Int32Array(SIZE);
}
const available=c=>c.state!=='gone'&&!c.attempt&&!c.pull&&!c.submerged&&c.state!=='carried';
const cap=id=>id[0].toUpperCase()+id.slice(1);
const diners=s=>s.crabs.slice(0,2).filter(available);
const point=p=>({x:p.x,z:p.z});
const log=(s,f,type,fields={})=>s.log(type,{trip:f.trip,recipient:f.to,...fields});
const forced=t=>t===at(C.kid)||t===at(C.leave)||t===at(C.sunset);
function receive(s,f,c,by){
 const t=s.tick,p=s.pantry;
 p.served[c.id]++;p.after=t+at(3);
 c.ate=t;c.heartAt=t;c.look=t+at(1.1);
 say(s,c,'fed',3,c.id==='coral'?'A picnic for one!':'Snack break!');
 if(f.requests)for(const friend of s.crabs.slice(0,2))friend.berryWish=0;
 log(s,f,'food_shared',{...(f.requests?{both:diners(s).length===2}:{}),recipient:c.id,...point(c),by,from:f.from,picked:f.picked??null});
 // Keep assistance separate from an autonomous trip. Only claim a route
 // if Yellow actually crossed a cell that this player cut open.
 const assist=by==='player'?f.direct:!f.mixed&&(f.carried||f.crossed||f.relocated);
 if(assist)log(s,f,'food_help',{recipient:c.id,...assist,by});
 s.food=null;
}
export function handleBerry(s,p){
 const f=s.food;
 if(!f||f.picked||s.held)return false;
 if(p.phase==='pick'){
  if(f.hold||distance(f,p)>harvest.reach)return false;
  f.hold={...point(f),tick:s.tick,choice:available(s.crabs[2])};f.path=null;
  log(s,f,'food_lift',point(f));return true;
 }
 if(!f.hold)return false;
 Object.assign(f,point(p));
 if(p.phase!=='drop')return true;
 const {hold}=f;f.hold=null;
 const travel=distance(hold,f),moved=travel>=6&&!forced(s.tick);
 log(s,f,'food_drop',{...point(f),travel,from:hold.tick,forced:forced(s.tick)});
 const c=diners(s).sort((a,b)=>distance(a,f)-distance(b,f))[0];
 if(moved&&c&&distance(c,f)<=10){
  if(hold.choice&&available(s.crabs[2]))f.direct={method:'feed',from:hold.tick,action:s.tick};
  receive(s,f,c,'player');
 }else{
  if(moved)f.relocated=null;
  if(moved&&hold.choice&&available(s.crabs[2])&&f.blocked&&!f.open)f.relocated={method:'move',from:hold.tick,action:s.tick};
  if(moved)f.blocked=0;
  f.planAt=0;
 }
 return true;
}
const clear=(s,i)=>s.a[i]<C.H_CLIMB&&s.pool[i]<C.poolDepth;
function visible(s,a,b){
 const n=Math.ceil(distance(a,b)*2);
 let j=cell(a.x,a.z);
 for(let k=1;k<=n;k++){
  const i=cell(a.x+(b.x-a.x)*k/n,a.z+(b.z-a.z)*k/n);
  if(!clear(s,i))return false;
  if(Math.abs(i-j)>1&&i%N!==j%N&&!clear(s,i-i%N+j%N)&&!clear(s,j-j%N+i%N))return false;
  j=i;
 }
 return true;
}
// The four-connected search uses the same climb threshold as walk(). If
// there's no route, walk to the reachable edge closest to the destination.
export function pathTo(s,c,target){
 if(target.z>=Math.min(c.z,C.wet)&&visible(s,c,target))return {points:[point(target)],open:true};
 const src=cell(c.x,c.z),end=cell(target.x,target.z);
 const prev=s.foodPrev??=new Int32Array(SIZE),queue=s.foodQueue??=new Int32Array(SIZE);
 prev.fill(-1);prev[src]=src;queue[0]=src;
 let count=1,near=src,score=Infinity;
 const min=Math.min(Math.round(c.z),C.wet)*N;
 for(let j=0;j<count;j++){
  const i=queue[j],x=i%N,d=(x-target.x)**2+(Math.floor(i/N)-target.z)**2;
  if(d<score){near=i;score=d}
  if(i===end){near=end;break}
  for(const k of [i-N,i-1,i+1,i+N]){
   if(k<min||k>=SIZE||Math.abs(k%N-x)>1||prev[k]!==-1||!clear(s,k))continue;
   prev[k]=i;queue[count++]=k;
  }
 }
 const steps=[];
 for(let i=near;i!==src;i=prev[i])steps.push(pos(i));
 // String-pull the grid path so the crab takes a diagonal on open sand.
 const points=[];let start=c;
 while(steps.length){
  let k=0;
  while(k<steps.length-1&&!visible(s,start,steps[k]))k++;
  start=steps[k];points.push(start);steps.length=k;
 }
 return {points,open:near===end};
}
export function harvestStep(s){
 const t=s.tick,y=s.crabs[2],p=s.pantry;
 if(s.food?.picked&&(y.state==='gone'||y.attempt)){
  const f=s.food;
  log(s,f,'food_lost',{crab:'yellow'});
  s.food=null;p.after=t+at(1);
 }
 const friends=diners(s);
 if(!friends.length||s.active)return;
 if(!s.food&&t>=p.after&&p.trip<harvest.times.length&&t>=at(harvest.times[p.trip])){
  const [x,z]=harvest.spots[p.trip];
  const first=p.served.teal<=p.served.coral?'teal':'coral';
  const to=(friends.find(c=>c.id===first)||friends[0]).id;
  const f=s.food={trip:++p.trip,to,x,z,from:t,planAt:0};
  log(s,f,'food_ready',{x,z});
  if(s.choices&&friends.length===2&&available(y)){
   f.requests=t;
   for(const c of friends)c.berryWish=t+at(3);
   log(s,f,'berry_requests',{served:{...p.served}});
  }
  if(available(y))say(s,y,'forage',2,'A berry for '+cap(to)+'!');
  else if(y.state==='gone')say(s,friends[0],'hungry',2,'A berry! Over here!');
 }
 const f=s.food;
 if(!f||f.hold||!available(y))return;
 const friend=friends.find(c=>c.id===f.to);
 if(!friend){
  const original=s.crabs.find(c=>c.id===f.to);
  if(original.state!=='gone'&&!original.attempt)return;
  f.to=friends[0].id;f.planAt=0;
  log(s,f,'food_target');
 }
 if(y.dropTick===t){
  const drop=s.events.findLast(e=>e.type==='crab_drop'&&e.tick===t);
  if(drop&&!drop.current&&drop.displacement>=6&&!forced(t)&&drop.from>=f.from){
   if(f.relocated||f.crossed)f.mixed=true;
   f.lift={method:'lift',from:drop.from,action:t};
   f.relocated=null;f.crossed=null;f.blocked=0;
  }
  f.planAt=0;
 }
}
// Called in place of wandering, never in place of fleeing or rescue.
export function forage(s,y,walk){
 const f=s.food,t=s.tick;
 if(!f||!available(y)||f.hold)return false;
 const friend=s.crabs.find(c=>c.id===f.to);
 if(!available(friend))return false;
 const goal=f.picked?friend:f;
 if(t>=f.planAt||!f.path||y.dropTick===t||s.lastCut===t&&f.blocked){
  const plan=pathTo(s,y,goal);
  f.path=plan.points;f.open=plan.open;f.planAt=t+6;
  if(!f.open)f.relocated=null;
  if(!f.open&&!f.blocked){
   f.blocked=t;
   log(s,f,'food_blocked',{...point(y),leg:f.picked?'return':'out'});
   say(s,y,'food_blocked',3,f.picked?'No way back!':'I can’t get through!');
  }
 }
 if(f.open&&distance(y,goal)<=(f.picked?harvest.reach:3.6)&&visible(s,y,goal)){
  if(f.lift&&t===f.lift.action)f.carried=f.lift;
  if(f.picked){
   if(f.carried&&(f.crossed||f.relocated))f.mixed=true;
   receive(s,f,friend,'yellow');
   y.waveUntil=t+at(1.15);
  }else{
   f.picked=t;f.path=null;f.planAt=0;f.blocked=0;f.lift=null;
   log(s,f,'food_taken',{...point(y)});say(s,y,'return',2,'Here I come, '+cap(f.to)+'!');
  }
  return true;
 }
 const next=f.path[0];
 if(!next||distance(y,next)<.15){
  if(next)f.planAt=t+1;
  if(!f.open&&t%at(4)===0){
   y.mood='blocked';y.moodUntil=t+at(1.7);y.tapUntil=t+at(.6);
   say(s,y,'food_blocked',1,f.picked?'Can I get back in?':'Where’s the gap?');
  }
  return true;
 }
 y.heading=Math.atan2(next.z-y.z,next.x-y.x);
 walk(s,y,Math.min(harvest.walk,distance(y,next)*HZ));
 const crossed=cell(y.x,y.z),cut=s.dugAt[crossed];
 if(f.blocked&&cut>=f.blocked&&f.open){
  f.crossed={method:'dig',from:cut,action:t};
  log(s,f,'food_crossed',{...point(y),cut,cell:crossed});f.blocked=0;
 }
 if(distance(y,next)<.15)f.planAt=0;
 return true;
}
