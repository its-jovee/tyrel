import {at} from '../config.js';

// Each run starts with the same wall. No changes to crab positions or
// hunger. The interventions below are ordinary pointer gestures.
export function foodPlay(s,name){
 const t=s.tick,f=s.food;
 if(t<=at(1.25))return {x:104*t/at(1.25),z:56,down:t===0,end:t===at(1.25)};
 if(s.active||!f||name==='blocked')return null;
 const elapsed=t-f.from;
 const open=name==='doorway'||name==='switch'&&f.trip===1;
 if(open){
  if(!f.blocked)return null;
  const u=t-f.blocked-at(.8);
  if(u>=0&&u<=at(.9))return {dig:true,x:f.x,z:67-22*u/at(.9),down:u===0};
  return null;
 }
 if(f.picked)return null;
 const u=elapsed-at(1.25),length=at(.75),friend=s.crabs.find(c=>c.id===(name==='seconds'?'teal':f.to));
 if(!u)return {berry:true,phase:'pick',x:f.x,z:f.z};
 if(!f.hold)return null;
 return {berry:true,phase:u>=length?'drop':'move',x:f.hold.x+(friend.x-f.hold.x)*u/length,z:f.hold.z+(friend.z-f.hold.z)*u/length};
}
