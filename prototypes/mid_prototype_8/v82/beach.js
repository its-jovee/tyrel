import {C,N,M,SIZE,HZ,LENGTH,at,clamp,smooth,distance,fixed} from './config.js';
import {spawn,nearest,carry,move,depart,scatter} from './crabs.js';
import {roomStep} from './rooms.js';
import {profile} from '../home.js';
import {breaker,waterStep} from './water.js';
export * from './config.js';
export {footprint} from '../home.js';
export const bed=()=>new Float32Array(SIZE);
export const sum=a=>a.reduce((s,x)=>s+x,0);
const rounded=x=>Math.round(x*1000)/1000;
export const defaults={flow:1,width:1,smoothing:.32,steepness:1};
export function tuning(settings={}){
 return Object.fromEntries(Object.entries(defaults).map(([k,d])=>[k,clamp(Number.isFinite(settings[k])?settings[k]:d,k==='smoothing'?0:.45,k==='smoothing'?.92:2.2)]));
}
function flow(a,i,j,slope,wet){
 if(wet?.[i]||wet?.[j])slope*=1.18;
 const d=a[i]-a[j];if(Math.abs(d)<slope)return;
 // Grains move in packets. Wet faces hold a steeper angle of repose.
 const q=Math.trunc((d-Math.sign(d)*slope)*.37/C.grain)*C.grain;
 if(!q)return;
 a[i]-=q;a[j]+=q;
}
export function settle(a,passes=2,slope=C.angle,wet=null){
 for(let k=0;k<passes;k++){
  for(let z=0,i=0;z<M;z++)for(let x=0;x<N;x++,i++){
   if(!a[i]&&!a[i+1]&&!a[i+N]&&!a[i+N+1]&&!a[i+N-1])continue;
   if(x<N-1)flow(a,i,i+1,slope,wet);
   if(z<M-1)flow(a,i,i+N,slope,wet);
   if(z<M-1&&x<N-1)flow(a,i,i+N+1,slope*1.4142,wet);
   if(z<M-1&&x>0)flow(a,i,i+N-1,slope*1.4142,wet);
  }
 }
}
function heap(a,px,pz,mass,width){
 const radius=3.55*width;
 let total=0;
 const loX=Math.max(0,Math.floor(px-radius)),hiX=Math.min(N-1,Math.ceil(px+radius));
 const loZ=Math.max(0,Math.floor(pz-radius)),hiZ=Math.min(M-1,Math.ceil(pz+radius));
 for(let pass=0;pass<2;pass++)for(let z=loZ;z<=hiZ;z++)for(let x=loX;x<=hiX;x++){
  const r=((x-px)**2+(z-pz)**2)/(radius*radius);
  if(r>=1)continue;
  const weight=(1-r)**2;
  if(!pass)total+=weight;
  else a[x+z*N]+=mass*weight/total;
 }
}
export function plan(a,kind='kid'){
 if(kind!=='kid')throw Error('Ocean motion uses the water grid');
 const mass=sum(a),center=mass?a.reduce((n,v,i)=>n+v*Math.floor(i/N),0)/mass:76;
 const path=x=>fixed(clamp(center+4*Math.sin(x*.08),5,M-6));
 const order=[];
 for(let i=0;i<SIZE;i++)if(a[i]>0){
  const z=Math.floor(i/N);
  order.push({i,d:Math.abs(z-path(i%N))});
 }
 order.sort((a,b)=>a.d-b.d);
 let removed=0,limit=3;
 const affected=[];
 for(const {i,d} of order){
  if(d>limit&&removed>=mass*C.kidLoss)break;
  limit=Math.max(limit,d);affected.push(i);removed+=a[i];
 }
 return {mass,removed,affected,kind,limit,path,center};
}
export function wave(u){
 return -8+(M+20)*smooth(u/.53)*(1-smooth((u-.56)/.44));
}
export function createSession(seed=7,initial=defaults){
 const s={seed,version:'crabs-8.2',length:LENGTH,water:new Uint8Array(SIZE),wet:new Uint8Array(SIZE),pool:new Uint8Array(SIZE),lastDig:-999,wave:null,dialogue:[],tick:0,a:bed(),crabs:spawn(seed),initial:tuning(initial),settings:tuning(initial),
  events:[],snapshots:[],profiles:[],inputs:[],changes:[],newWall:new Uint8Array(SIZE),finger:null,actor:null,
  lastPour:-100,dirty:0,held:null,active:null,leaver:null};
 s.log=(type,fields={})=>s.events.push({type,tick:s.tick,state:s.active?.kind||(s.wave?'sea':null)||(s.tick>=at(C.leave)?'departure':'build'),...fields});
 s.tune=options=>{
  s.settings=tuning({...s.settings,...options});
  s.changes.push({tick:s.tick,...s.settings});s.log('tune',s.settings);
 };
 function deposit(p){
  const down=p.down||!s.finger||!!p.dig!==!!s.finger.dig,{flow,width,smoothing}=s.settings;
  const amount=flow*(down?15:6);
  const prev=down?p:s.finger;
  const x=rounded(prev.x*smoothing+p.x*(1-smoothing)),z=rounded(prev.z*smoothing+p.z*(1-smoothing));
  const steps=Math.max(1,Math.ceil(distance({x,z},prev)/Math.min(1.8,width*2)));
  if(p.dig){
   let removed=0;
   for(let k=1;k<=steps;k++){
    const u=prev.x+(x-prev.x)*k/steps,v=prev.z+(z-prev.z)*k/steps;
    for(let j=Math.max(0,Math.floor(v)-5);j<=Math.min(M-1,v+5);j++)for(let i=Math.max(0,Math.floor(u)-5);i<=Math.min(N-1,u+5);i++){
     const index=j*N+i,cut=Math.min(s.a[index],Math.max(0,1-((u-i)**2+(v-j)**2)/25)*.42);
     removed+=cut;s.a[index]-=cut;
    }
   }
   s.finger={x,z,dig:true};s.lastDig=s.tick;s.dirty++;
   s.log('dig',{x,z,down,removed});return;
  }
  for(let j=1;j<=steps;j++)heap(s.a,prev.x+(x-prev.x)*j/steps,prev.z+(z-prev.z)*j/steps,amount/steps,width);
  s.finger={x,z};s.lastPour=s.tick;
  const {crab,d}=nearest(s,s.finger);
  const e={x,z,amount,down,nearest:crab?.id??null,distance:crab?d:null,leaverDistance:s.leaver&&s.leaver.state!=='gone'?distance(s.leaver,s.finger):null};
  s.log('pour',e);
 }
 function start(kind,end){
  const p=s.active=plan(s.a,kind);
  p.start=s.tick;p.end=at(end);p.starts=s.crabs.map(({x,z})=>({x,z}));
  p.facts={kind,mass:p.mass,removed:p.removed,affected:p.affected,center:p.center,width:p.limit};
  s.log('event_start',p.facts);
 }
 function animate(p){
  const u=(s.tick-p.start)/(p.end-p.start),x=-15+smooth((u-.06)/.86)*(N+30);
  s.actor={kind:'kid',u,x,z:p.path(x),width:p.limit};
  for(const i of p.affected)if(i%N<=x)s.a[i]=0;
  scatter(s,p,u);s.dirty++;
  if(u===1){
   s.log('event_end',p.facts);
   s.active=null;s.actor=null;
  }
 }
 function input(p){
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)){s.finger=null;return}
  const record={tick:s.tick,x:rounded(clamp(p.x,0,N-1)),z:rounded(clamp(p.z,0,M-1))};
  if(p.crab){
   Object.assign(record,{crab:p.crab,phase:p.phase});
   s.finger=null;carry(s,record);
  }else if(!s.held){
   record.down=!!p.down||!s.finger;if(p.dig)record.dig=true;deposit(record);
  }else return;
  s.inputs.push(record);
 }
 const previous=bed();
 function build(p){
  const before=p&&!p.crab?previous:null;
  if(before)before.set(s.a);
  input(p);
  if(s.tick-Math.max(s.lastPour,s.lastDig)<=12){
   settle(s.a,2,C.angle*s.settings.steepness,s.wet);s.dirty++;
   if(before){
    const walls=[];
    for(let i=0;i<SIZE;i++)if(s.a[i]>=C.H_CLIMB&&before[i]<C.H_CLIMB){
     walls.push(i);
     if(s.tick>=at(C.leave))s.newWall[i]=1;
    }
    if(walls.length)s.events.at(-1).walls=walls;
   }
  }
  if(s.wave)waterStep(s,s.wave);
  for(const c of s.crabs)move(s,c);
 }
 function release(){
  if(s.held)input({crab:s.held.id,phase:'drop',x:s.held.x,z:s.held.z});
  s.finger=null;
 }
 s.step=p=>{
  if(s.tick>=LENGTH)return;
  const t=++s.tick;
  if(t===at(C.kid)||t===at(C.leave)||t===LENGTH)release();
  if(t%4===0)for(let i=0;i<SIZE;i++)if(s.wet[i])s.wet[i]=Math.max(0,s.wet[i]-7);
  const incoming=C.waves.find(w=>at(w.start)===t);
  if(incoming){
   s.wave=breaker(s,incoming);
   s.log('event_start',{kind:'sea',wave:incoming.start,mass:s.wave.mass,removed:0,affected:[]});
  }
  if(t===at(C.kid))start('kid',C.kidEnd);
  if(t===at(C.leave)){
   const ranked=s.snapshots.find(row=>row.tick===at(C.choose)).crabs.filter(c=>s.crabs.find(k=>k.id===c.id).state!=='gone').sort((a,b)=>b.shelter-a.shelter||+(b.id==='teal')-+(a.id==='teal'));
   if(ranked.length){
   s.leaver=s.crabs.find(c=>c.id===ranked[0].id);
   const facts={kind:'leave',mass:sum(s.a),removed:0,affected:[],crab:s.leaver.id};
   s.log('event_start',facts);depart(s,s.leaver);s.log('event_end',facts);
   }
  }
  if(s.active)animate(s.active);
  else build(t===at(C.leave)||t===LENGTH?null:p);
  roomStep(s);
  if(t===at(C.waves[0].start)-1)s.opening=profile(s);
  if(C.profiles.some(time=>t===at(time)))s.profiles.push(profile(s));
  if(t%HZ===0){
   const frame=profile(s,false);s.snapshots.push(frame);
   s.log('snapshot',{...frame});
  }
  if(t===LENGTH)s.log('sunset');
 };
 return s;
}
export function replay(record,capture){
 const {seed,initial,inputs,changes=[]}=record;
 const s=createSession(seed,initial);
 let j=0,k=0;
 return {s,until(tick=LENGTH){
  while(s.tick<Math.min(tick,LENGTH)){
   while(changes[k]?.tick===s.tick)s.tune(changes[k++]);
   const p=inputs[j]?.tick===s.tick+1?inputs[j++]:null;
   s.step(p);capture?.(s);
  }
  return s;
 }};
}
