import {C,N,at,random,clamp} from './config.js';

export const names={fixer:'Fixer',fortress:'Fortress',burrows:'Burrows',elsewhere:'Elsewhere',stopper:'Stopper',idle:'Idle',scribble:'Random scribble'};
function drag(c,t,start,length,x,z){
 if(t===start)return {crab:c.id,phase:'pick',x:c.x,z:c.z};
 if(!c.hold)return null;
 const f=clamp((t-start)/length);
 return {crab:c.id,phase:f>=1?'drop':'move',x:c.hold.x+(x-c.hold.x)*f,z:c.hold.z+(z-c.hold.z)*f};
}
function ring(x,z,r,t,period){
 const a=t*Math.PI*2/period;
 return {x:x+r*Math.sin(a),z:z-r*Math.cos(a),down:t===0};
}
function other(name,s,t){
 const u=t<at(C.sea)?t:t<at(C.kid)?t-at(C.seaEnd):t-at(C.kidEnd);
 if(t>=at(C.sea)&&t<=at(C.seaEnd))return null;
 if(name==='scribble'){
  // Brief, unprompted flicks. A dense random walk is a separate stress case.
  const stroke=Math.floor(t/at(7)),v=t%at(7);
  const r=k=>random(s.seed,stroke,k);
  return v<3?{x:5+94*r(v+3),z:8+142*r(v+14),down:v===0}:null;
 }
 if(name==='elsewhere'){
  if(u%55>=28)return null;
  const x=12+17*(Math.floor(u/55)%3);
  return {x:x+4*Math.sin(u/9),z:140+6*Math.cos(u/13),down:u%55===0};
 }
 if(name==='stopper'){
  if(t>=at(C.seaEnd)&&t<at(C.seaEnd+15))return null;
  if(u%52>30&&t!==at(C.seaEnd+15))return null;
  return ring(50,72,26,u,156);
 }
 if(name==='burrows'){
  if(t>=at(C.leave)+12&&s.leaver)return drag(s.leaver,t,at(C.leave)+12,at(3),s.leaver.x,0);
  const i=Math.floor((u-1)/at(5)),v=(u-1)%at(5);
  if(i<0||i>2)return null;
  const x=18+34*i,z=i===1?46:89;
  if(v<at(3.5))return ring(x,z,12,v,at(1.75));
  return drag(s.crabs[i],t,t-v+at(3.5),at(1.25),x,z);
 }
 if(name==='fortress'){
  if(t>at(C.leave)&&s.leaver){
   const p=s.events.find(e=>e.type==='crab_leave'),v=t-at(C.leave)-1;
   if(v<at(5))return ring(p.x,p.z-5,13,v,at(2.5));
   return null;
  }
  if(t>=at(C.leave-6)){
   const i=Math.floor((t-at(C.leave-6))/at(2));
   if(i>=3)return null;
   return drag(s.crabs[i],t,at(C.leave-6+2*i),at(1.5),52+4*(i-1),127);
  }
  if(u<at(11))return ring(52,70,25,u,at(7));
  if(u>=at(11)&&u<at(14)){
   const i=Math.floor(u/at(1))-11;
   return drag(s.crabs[i],t,t-u+at(11+i),at(.75),46+6*i,70);
  }
 }
 return null;
}
export function bot(name){
 if(name==='manual')return null;
 return s=>{
  const t=s.tick+1;
  if(name==='idle'||s.active)return null;
  if(name!=='fixer')return other(name,s,t);
  const u=t<at(C.sea)?t:t-at(C.seaEnd);
  if(t<at(C.kid)&&u>0&&u<at(13)){
   const a=u/24;
   return {x:52+32*Math.cos(a),z:72+19*Math.sin(a),down:u===1};
  }
  // Return coral to the low, landward lip before the runner arrives.
  if(t>=at(C.kid)-20&&t<at(C.kid)){
   const c=s.crabs[0];
   if(t===at(C.kid)-20)return {crab:c.id,phase:'pick',x:c.x,z:c.z};
   if(c.hold){
    let z=92;
    while(z<130&&s.a[52+z*N]>.44)z++;
    const f=(t-c.hold.tick)/18;
    return {crab:c.id,phase:f>=1?'drop':'move',x:c.hold.x+(52-c.hold.x)*f,z:c.hold.z+(z-c.hold.z)*f};
   }
  }
  if(t>at(C.kidEnd)&&t<at(C.kidEnd+C.repairSeconds)){
   const e=s.events.find(e=>e.type==='event_end'&&e.kind==='kid');
   const x=81+3*Math.sin(t/16);
   return {x,z:e.center+4*Math.sin(x*.08),down:false};
  }
  if(t>at(C.leave)&&s.leaver){
   const c=s.leaver;
   if(c.state==='leave'&&t>at(C.leave)+c.attempt*at(1.5)&&(t%24===0))return {crab:c.id,phase:'pick',x:c.x,z:c.z};
   if(c.hold){
    const f=(t-c.hold.tick)/12;
    return {crab:c.id,phase:f>=1?'drop':'move',x:c.x,z:c.hold.z+f*10};
   }
  }
  return null;
 };
}
