import {forage,pathTo} from './forage.js';
import {dropInCurrent} from './current.js';
import {company} from './habitat.js';
import {say,onTap,reactToDig,chooseDirection,stride} from './personality.js';
import {C,HZ,N,M,clamp,random,distance,cell,at,fixed} from './config.js';
import {shelter,enclosure} from './home.js';

export function spawn(seed){
 return ['coral','teal','yellow'].map((id,i)=>({
  id,i,x:20+i*28+8*random(seed,i,0),z:57+random(seed,i,0,1)*31,
  state:'wander',heading:random(seed,i,0,2)*Math.PI*2,attempt:0,until:0
 }));
}
export function nearest(s,p){
 let crab=null,d=Infinity;
 for(const c of s.crabs)if(c.state!=='gone'&&distance(c,p)<d){crab=c;d=distance(c,p)}
 return {crab,d};
}
function log(s,c,type,fields={}){
 s.log(type,{crab:c.id,state:c.state,x:c.x,z:c.z,...fields});
}
export function carry(s,p){
 const c=s.crabs.find(c=>c.id===p.crab);
 if(!c||c.state==='gone')return;
 const h=c.hold;
 if(p.phase==='pick'){
  if(s.held||distance(c,p)>C.pick)return;
  if(c.submerged){
   log(s,c,'crab_rescued',{from:c.submerged,by:'carry'});c.submerged=0;
  }
  s.roomCarry=true;c.shy=null;
  const others=s.crabs.filter(k=>k!==c&&k.state!=='gone').map(({x,z})=>({x,z}));
  c.hold={others,gap:company(others,c),x:c.x,z:c.z,tick:s.tick,state:c.state};
  s.held=c;c.state='carried';
  if(c.pull){c.offshore=0;c.speech=null;c.mood=null}
  log(s,c,'crab_pick',{...(c.pull?{current:c.pull.wave}:{}),held:0,displacement:0,dz:0});
 }else if(p.phase==='tap'){
  if(s.held||distance(c,p)>C.pick)return;
  if(c.pull){say(s,c,'danger',5,'Drag me up!');log(s,c,'crab_tap',{current:c.pull.wave});return}
  express(c,'heart',s.tick,1.4);c.heartAt=s.tick;c.look=s.tick+at(.7);log(s,c,'crab_tap');onTap(s,c);
 }else if(h){
  c.x=p.x;c.z=p.z;
  if(p.phase==='drop'){
   s.roomCarry=true;c.dropTick=s.tick;c.hold=null;s.held=null;c.state='wander';express(c,'curious',s.tick,.75);
   say(s,c,'placed',2);
   const gap=company(h.others,c);
   log(s,c,'crab_drop',{...(c.pull?{current:c.pull.wave}:{}),gapChange:h.gap!=null&&gap!=null?fixed(gap-h.gap):null,held:s.tick-h.tick,displacement:distance(c,h),dz:c.z-h.z,from:h.tick});
   if(c.pull){
    dropInCurrent(s,c,h);
    if(c.pull)return;
   }
   if(c.attempt&&c.z<=0)gone(s,c);
   else if(c.attempt&&c.attempt<C.attempts){
    c.state='rest';c.retryAt=s.tick+at(C.retry);
   }
  }
 }
}
function gone(s,c){
 c.state='gone';c.goneAt=s.tick;c.retryAt=0;
 log(s,c,'crab_gone',{attempt:c.attempt});
}
export function depart(s,c){
 c.attempt++;c.state='leave';c.heading=-Math.PI/2;c.retryAt=0;
 c.side=c.x>N/2?-1:1;express(c,'sea',s.tick,2);
 log(s,c,c.attempt===1?'crab_leave':'crab_retry',{attempt:c.attempt});
 if(c.z<=0)gone(s,c);
}
export function trample(s,c){
 const cells=[];
 let mass=0;
 for(let x=Math.ceil(c.x-C.radius);x<=c.x+C.radius;x++)for(let z=Math.ceil(c.z-C.radius);z<=c.z+C.radius;z++){
  if(x<0||x>=N||z<0||z>=M||(x-c.x)**2+(z-c.z)**2>C.radius**2)continue;
  const i=x+z*N;
  if(s.a[i]<=C.H_TRAMPLE)continue;
  const old=s.a[i];s.a[i]-=C.dent;
  mass+=old-s.a[i];cells.push(i);
 }
 if(mass){s.dirty++;log(s,c,'crab_trample',{mass,cells,heading:c.heading})}
}
function blocked(s,c,i){
 // Count distinct knocks, not every physics tick spent against one wall.
 if(!c.knock||s.tick-c.knock>=at(.5)){
  c.knock=s.tick;log(s,c,'crab_blocked',{cell:i,fresh:!!s.newWall[i]});
 }
 if(c.state==='leave'&&(!c.moodUntil||c.moodUntil<s.tick))express(c,'blocked',s.tick,.8);
 c.tapUntil=s.tick+at(.35);
}
function walk(s,c,speed){
 c.heading=fixed(c.heading);
 const leaving=c.state==='leave';
 // Sand can rise under a resting animal. Let it slide downhill off the
 // crest instead of locking it inside its current impassable cell.
 const base=s.a[cell(c.x,c.z)];
 if(base>=C.H_CLIMB&&!leaving){
  const options=[];
  for(let i=0;i<12;i++){
   const r=i*Math.PI/6,x=c.x+Math.cos(r)*1.2,z=c.z+Math.sin(r)*1.2;
   if(x>=0&&z>=0&&x<N-1&&z<M-1)options.push({r,h:s.a[cell(x,z)]});
  }
  const best=options.sort((a,b)=>a.h-b.h)[0];
  if(best&&best.h<base){
   c.heading=fixed(best.r);c.x=fixed(clamp(c.x+Math.cos(c.heading)*.46,0,N-1));
   c.z=fixed(clamp(c.z+Math.sin(c.heading)*.46,0,M-1));return;
  }
 }
 const can=(x,z)=>x>=0&&x<=N-1&&z<=M-1&&(leaving||z>=Math.min(c.z,C.wet))&&s.a[cell(x,z)]<C.H_CLIMB;
 const step=speed/HZ;
 let x=c.x+step*Math.cos(c.heading),z=c.z+step*Math.sin(c.heading);
 if(leaving&&z<1e-7)z=0;
 if(!can(x,z)){
  const i=cell(x,z);
  if(s.a[i]>=C.H_CLIMB)blocked(s,c,i);
  if(!leaving){
   c.heading=Math.atan2(80-c.z,52-c.x)+(random(s.seed,c.i,s.tick,9)-.5)*1.6;
   if(s.a[i]>=C.H_CLIMB)c.heading+=Math.PI*.5;
   c.heading=fixed(c.heading);
   return;
  }
  if(c.pinnedDirty!==s.dirty){
   c.pinned=enclosure(s.a,c)!==null;c.pinnedDirty=s.dirty;
  }
  if(c.pinned)return;
  x=c.x+c.side*step;z=c.z;
  if(!can(x,z)){c.side*=-1;return}
 }
 // No diagonal shortcuts across the corners of a closed four-connected wall.
 if(cell(x,c.z)!==cell(c.x,c.z)&&cell(c.x,z)!==cell(c.x,c.z)&&!can(x,c.z)&&!can(c.x,z))return;
 c.x=fixed(clamp(x,0,N-1));c.z=fixed(clamp(z,0,M-1));
 if(leaving&&c.z<=0){gone(s,c);return}
 trample(s,c);
}
function express(c,mood,t,seconds){
 c.mood=mood;c.moodUntil=t+at(seconds);
}
// React once per approach, so holding a pour cannot keep resetting a crab.
function respond(s,c){
 const p=s.finger,t=s.tick;
 if(!p||p.dig||c.attempt||c.submerged||c.state==='scurry')return;
 const d=distance(c,p);
 const close=d<=(c.id==='teal'?11:c.id==='yellow'?9:8);
 if(d>15||c.state==='rest'&&!close||t<(close?c.fleeAt:c.reactAt))return;
 c.reactAt=t+at(2.5);
 c.heading=fixed(Math.atan2(p.z-c.z,p.x-c.x)+(close?Math.PI:0));
 if(close){
  c.shy={tick:t,x:c.x,z:c.z,origin:{x:p.x,z:p.z},gap:d};
  say(s,c,'sand',2);
  c.fleeAt=t+at(1.15);c.state='scurry';c.until=t+at(.8);
 }
 else c.look=t+at(.6);
 express(c,close?'startled':'curious',t,1.1);
 log(s,c,'crab_react',{reason:close?'sand close':'new sand',target:{x:p.x,z:p.z},distance:d});
}
export function move(s,c){
 const t=s.tick;
 if(c.state==='gone'||c.state==='carried')return;
 if(c.retryAt){
  if(t<c.retryAt)return;
  depart(s,c);
 }
 if(c.state==='leave'){walk(s,c,C.leaveSpeed);return}
 reactToDig(s,c);respond(s,c);
 if(c.hideUntil>t&&c.state!=='scurry')return;
 if(!(s.pantry&&c.id==='yellow')&&t===at(1+c.i*3.5)&&c.room==null&&!c.submerged&&c.state==='wander')
  say(s,c,'want',1,c.company?'Let’s stick together!':undefined);
 if(!c.submerged&&t>=(c.moodUntil||0)&&t%at(9)===at(2+c.i*2.5)){
  express(c,c.closed&&c.id==='teal'?'blocked':c.state==='rest'?'sleep':['home','sea','friend'][c.i],t,1.9);
 }
 if(s.pantry&&c.id==='coral'&&!c.submerged&&t%at(.5)===0){
  const alone=!c.roommates&&!s.crabs.some(k=>k!==c&&k.state!=='gone'&&k.state!=='carried'&&distance(k,c)<15);
  const cosy=alone&&c.z<=54&&c.z>=C.wet&&!s.water[cell(c.x,c.z)]&&(c.closed||shelter(s.a,c)>=.31);
  if(cosy&&c.state!=='scurry'&&!c.seaside){
   c.seaside=t;c.nook={x:c.x,z:c.z};c.state='rest';c.until=t+at(6);
   express(c,'cosy',t,2);say(s,c,'nook',3,'Waves and quiet. Perfect!');
   log(s,c,'coral_nook',{shelter:shelter(s.a,c)});
  }
  if(!cosy&&c.seaside){
   c.seaside=0;c.nook=null;c.until=t;
   if(!alone)say(s,c,'space',2,'A little space, please?');
  }
 }
 if(c.state==='rest'){
  if(s.pantry&&(c.id==='yellow'&&s.food||c.id==='teal'&&c.closed))c.until=t;
  if(t<c.until)return;
  c.state='wander';log(s,c,'crab_wander',{shelter:shelter(s.a,c)});
  c.awake=t+HZ*2;
 }
 if(c.state==='scurry'&&t>=c.until){
  if(c.splash&&t-c.splash<=at(1.3))c.heading=-Math.PI/2;
  c.state='wander';log(s,c,'crab_wander',{shelter:shelter(s.a,c)});
 }
 if(s.pantry&&c.state==='wander'&&!c.attempt&&!c.submerged){
  if(c.id==='yellow'&&forage(s,c,walk))return;
  if(c.id==='teal'&&c.escape?.until>t&&!c.closed){
   const target=c.escape;
   if(distance(c,target)<1.2){
    c.escape=null;c.exit=null;c.dashUntil=t+at(1.2);
    c.state='scurry';c.until=t+at(.75);
    say(s,c,'free',3,'Room to run!');log(s,c,'teal_exit');
   }else{
    if(!target.next||t%6===0||distance(c,target.next)<.65)target.next=pathTo(s,c,target).points[0];
    if(target.next){
     c.heading=Math.atan2(target.next.z-c.z,target.next.x-c.x);
     walk(s,c,10);return;
    }
   }
  }
  if(c.id==='teal'&&c.closed&&t-c.closed>at(.8)){
   if(t%at(1.4)===0)c.heading+=Math.PI*.5;
   if((t-c.closed)%at(4)===0){
    say(s,c,'air',2,'I need a way out!');express(c,'blocked',t,2);
   }
   walk(s,c,7.8);return;
  }
 }
 if(c.state==='wander'&&t%at(C.turn)===0){
  const r=k=>random(s.seed,c.i,t,k);
  const score=shelter(s.a,c);
  if(score>=C.rest&&!(s.pantry&&c.id==='coral'&&c.roommates)&&!(c.id==='teal'&&c.closed)&&!(c.id==='yellow'&&c.closed&&!c.roommates)&&!(t<c.awake)&&r(2)<C.restOdds[c.id]){
   c.state='rest';c.until=t+at(C.restSeconds[0]+r(3)*(C.restSeconds[1]-C.restSeconds[0]));
   express(c,'cosy',t,1.8);if(c.id==='coral'){c.nook={x:c.x,z:c.z};say(s,c,'cosy',1,'Nap time…')}log(s,c,'crab_settle',{shelter:score});return;
  }
  c.heading+=C.sigma*Math.sqrt(-2*Math.log(1-r(0)))*Math.cos(Math.PI*2*r(1));
  chooseDirection(s,c,score);
  if(c.z<C.wet+2)c.heading=Math.PI/2;
 }
 walk(s,c,stride(c,t));
}
export function scatter(s,p,u){
 for(const c of s.crabs){
  if(c.state==='gone')continue;
  const {x,z}=p.starts[c.i];
  const line=p.path(x),gap=Math.abs(z-line);
  const f=clamp((s.actor.x-x+22)/23);
  if(gap<p.limit+9){
   c.z=clamp(z+Math.sign(z-line||1)*f*(p.limit+9-gap),C.wet,M-3);
   if(f>0&&f<.4)express(c,'startled',s.tick,1.4);
  }
  c.state='scurry';c.until=p.end+at(1);c.heading=c.z>p.path(x)?Math.PI/2:-Math.PI/2;
  c.x=clamp(c.x,1,N-2);
  c.x=fixed(c.x);c.z=fixed(c.z);
  if(u>=1)c.spin=0;
 }
}
