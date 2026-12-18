import {at,C,N,cell,clamp,fixed} from './config.js';
import {say} from './personality.js';

// Late surges can split into two distinct channels. Keep the shells far
// enough apart to grab individually and leave the last round playable.
function note(s,c,type,extra={}){
 s.log(type,{crab:c.id,state:c.state,x:c.x,z:c.z,wave:c.pull.wave,from:c.pull.start,...extra});
}
export function catchCurrent(s,b){
 const k=C.current;
 if(s.tick!==b.start+at(k.crest))return;
 const candidates=[];
 for(const c of s.crabs){
  if(c.state==='gone'||c.state==='carried'||c.room!=null||c.submerged||c.retryAt)continue;
  const i=cell(c.x,c.z),depth=fixed(b.pressure[i]-s.a[i]);
  if(s.a[i]>=k.bank||depth<k.shallow||s.water[i]<35+C.wetDepth*440)continue;
  candidates.push({c,depth});
 }
 candidates.sort((a,b)=>b.depth-a.depth);
 const main=candidates[0]?.c;
 const split=s.choices&&(b.spec.start===68||b.spec.start===49&&s.crabs.every(c=>c.state!=='gone'));
 const other=split&&candidates.find(({c,depth})=>depth>=k.deep&&Math.abs(c.x-main.x)>=20)?.c;
 for(const {c,depth} of candidates){
  const rip=b.spec.head>=k.surge&&depth>=k.deep&&(c===main||c===other);
  const start=s.tick,finish=b.end;
  const shore=rip?0:Math.max(3,c.z-Math.min(k.slide,depth*k.drag));
  if(shore>=c.z)continue;
  c.pull={start,finish,x:c.x,z:c.z,shore,drift:b.spec.drift,rip,wave:b.spec.start,depth,previous:c.state};
  if(rip&&other)c.pull.seconds=c===main?3.5:k.rescue;
  c.state='swept';c.coast=0;c.hideUntil=0;c.shy=null;c.mood='danger';c.moodUntil=finish;
  b.crabs[c.i].current=rip?'rip':'wash';
  note(s,c,'current_start',{rip,depth,...(rip&&other?{pair:true}:{})});
  if(rip)say(s,c,'danger',5,'Pull me back!');
 }
}
function stop(s,c,reason,i){
 const p=c.pull;
 c.state=p.previous==='leave'?'leave':'scurry';
 c.heading=c.state==='leave'?-Math.PI/2:Math.PI/2;
 c.until=s.tick+at(.85);
 const bank=i!=null&&s.a[i]>=C.current.bank;
 const fresh=bank&&s.crestAt[i]>=p.start;
 note(s,c,'current_stop',{reason:bank?'bank':reason,bank:bank?i:null,fresh,rip:p.rip});
 c.pull=null;c.mood=bank?'relief':'startled';c.moodUntil=s.tick+at(1.6);
 if(bank)say(s,c,'caught',4,'Caught the edge!');
}
export function currentStep(s,c){
 const p=c.pull,t=s.tick;
 if(c.state==='drifting'){
  const u=clamp((t-p.finish)/at(p.seconds??C.current.rescue));
  c.offshore=fixed(3+u*22);
  c.x=fixed(clamp(c.x+p.drift*.08+Math.sin(t*.12)*.09,4,N-5));
  if(t===p.finish+at((p.seconds??C.current.rescue)-2))say(s,c,'danger',5,'Help!');
  if(u>=1){
   c.state='gone';c.goneAt=t;c.lost=true;c.retryAt=0;
   note(s,c,'current_lost');c.pull=null;
   for(const friend of s.crabs)if(friend.state!=='gone'&&friend.state!=='carried'&&!friend.submerged){
    say(s,friend,'missing',3,c.id[0].toUpperCase()+c.id.slice(1)+'?');break;
   }
  }
  return;
 }
 // Accelerate with the outgoing water. Subcell steps keep even a narrow
 // cross-stroke capable of catching a shell at the fastest point.
 const start=p.restart??p.start,u=clamp((t-start)/(p.finish-start)),v=u*(.48+.52*u);
 const targetZ=p.z+(p.shore-p.z)*v;
 const targetX=clamp(p.x+p.drift*Math.min(7,(p.z-p.shore)*.12)*v+Math.sin(v*Math.PI*2)*1.1,1,N-2);
 const n=Math.max(1,Math.ceil(Math.hypot(targetZ-c.z,targetX-c.x)*3));
 for(let j=n;j>0;j--){
  const x=fixed(c.x+(targetX-c.x)/j),z=fixed(c.z+(targetZ-c.z)/j);
  const i=cell(x,z);
  // A fast shell coasts briefly across the wet lip behind a new ridge.
  c.coast=t<p.finish&&s.water[i]<32&&z>1?fixed((c.coast||0)+Math.hypot(x-c.x,z-c.z)):0;
  if(s.a[i]>=C.current.bank||c.submerged||c.room!=null||c.coast>(p.rip?6:0)){
   stop(s,c,'shallows',i);return;
  }
  c.x=x;c.z=z;
 }
 if(t<p.finish)return;
 if(!p.rip){stop(s,c,'shallows');return}
 c.state='drifting';c.offshore=4;c.mood='danger';c.moodUntil=t+at(C.current.rescue);
 note(s,c,'current_offshore',p.seconds?{deadline:p.finish+at(p.seconds)}:{});
 say(s,c,'danger',5,'Drag me ashore!');
}
export function dropInCurrent(s,c,h){
 const p=c.pull;
 if(!p)return;
 const dry=c.z>=C.current.land&&s.water[cell(c.x,c.z)]<32&&!s.pool[cell(c.x,c.z)];
 const forced=[C.kid,C.leave,C.sunset].some(n=>s.tick===at(n));
 note(s,c,'current_drop',{dry,forced,pick:h.tick,rip:p.rip,offshore:h.state==='drifting'});
 if(dry){
  c.pull=null;c.offshore=0;c.heading=Math.PI/2;c.state='scurry';c.until=s.tick+at(.65);c.mood='relief';c.moodUntil=s.tick+at(1.7);
  say(s,c,'landed',4,'Dry land!');
 }else if(p.rip&&c.z<C.current.land){
  c.z=0;c.state='drifting';c.offshore=4;
  say(s,c,'danger',5,'Farther up!');
 }else if(s.tick<p.finish){
  c.state='swept';
  c.pull={...p,x:c.x,z:c.z,restart:s.tick,shore:Math.min(c.z,p.shore)};
 }else{
  c.pull=null;c.offshore=0;
 }
}
