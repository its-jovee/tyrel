import {at} from '../config.js';

function path(t,duration,points){
 const v=t/duration*(points.length-1),i=Math.min(Math.floor(v),points.length-2);
 const [x,z]=points[i],[u,w]=points[i+1];
 return {x:x+(u-x)*(v-i),z:z+(w-z)*(v-i),down:t===0};
}
function drag(c,t,length,x,z){
 if(!t)return {crab:c.id,phase:'pick',x:c.x,z:c.z};
 if(!c.hold)return null;
 return {crab:c.id,phase:t===length?'drop':'move',x:c.hold.x+(x-c.hold.x)*t/length,z:c.hold.z+(z-c.hold.z)*t/length};
}
// These are regular gestures. Use the same open room for both rescue paths.
export function roomPlay(s,choice){
 if(choice==='rescue'||choice==='catch'){
  const c=s.crabs.find(c=>c.pull?.rip);
  if(choice==='rescue'){
   if(!c)return null;
   const u=s.tick-c.pull.finish-at(1.25);
   if(u>=0&&u<=at(1))return drag(c,u,at(1),52,113);
  }else{
   const t=s.tick-at(20.2);
   if(t>=0&&t<=at(1))return path(t,at(1),[[49,33],[79,33]]);
  }
  return null;
 }
 if(choice==='join'){
  const t=s.tick;
  if(t<=at(1.5))return path(t,at(1.5),[[6,53],[6,36],[41,36]]);
  if(t>=at(2)&&t<=at(3.5))return path(t-at(2),at(1.5),[[98,53],[98,36],[63,36]]);
  if(t>=at(5)&&t<=at(6))return path(t-at(5),at(1),[[37,36],[67,36]]);
  return null;
 }
 const t=s.tick-(['guide','outline'].includes(choice)?0:at(9)),c=s.crabs[1];
 if(t<0)return null;
 if(choice==='outline'){
  if(t<=200)return path(t,200,[[7,38],[96,38],[96,116],[7,116],[7,38]]);
  return null;
 }
 if(t<=at(5))return path(t,at(5),[[45,42],[35,42],[35,60],[35,78],[52,78],[69,78],[69,60],[69,42],[59,42]]);
 // Coral will otherwise go looking for the same sheltered spot. Keep the
 // three flood demonstrations about a single crab in that room.
 if(choice!=='guide'&&t>=at(5.1)&&t<=at(5.1)+at(.75))return drag(s.crabs[0],t-at(5.1),at(.75),18,110);
 if(t>=at(6)&&t<=at(7))return drag(c,t-at(6),at(1),52,choice==='guide'?43:60);
 if(choice==='guide'){
  if(t>=at(7.1)&&t<at(7.5))return {x:52,z:35};
  if(t>=at(8)&&t<=at(9))return path(t-at(8),at(1),[[42,42],[62,42]]);
  return null;
 }
 if(t>=at(10.35)&&t<=at(11.1))return path(t-at(10.35),at(.75),[[42,42],[62,42]]);
 if(choice==='carry'&&t>=at(12)&&t<=at(13))return drag(c,t-at(12),at(1),80,104);
 if(choice==='dig'&&t>=at(12)&&t<=at(13))return {...path(t-at(12),at(1),[[52,53],[52,31]]),dig:true};
 return null;
}
