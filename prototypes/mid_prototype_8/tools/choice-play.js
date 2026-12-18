import {at} from '../config.js';
import {roomPlay} from './room-play.js';
import {foodPlay} from './food-play.js';

export const choices=['priority','both','seconds','shore','inland','exit','redirect','reinforce','crossroads'];
function carry(c,u,x,z){
 const n=at(.9);
 if(!c||u<0||u>n)return null;
 if(!u)return {crab:c.id,phase:'pick',x:c.x,z:c.z};
 if(!c.hold)return null;
 return {crab:c.id,phase:u===n?'drop':'move',x:c.hold.x+(x-c.hold.x)*u/n,z:c.hold.z+(z-c.hold.z)*u/n};
}
// The examples share a seed. Only ordinary pointer gestures differ.
export function choicePlay(s,name){
 const t=s.tick,[coral,,yellow]=s.crabs;
 if(name==='crossroads'){
  if(t<at(12))return choicePlay(s,'redirect');
  if(t<at(16))return choicePlay(s,'inland');
  if(t<at(68))return choicePlay(s,'priority');
  return carry(s.crabs[1],t-at(72.6),42,117);
 }
 if(name==='reinforce'){
  const u=t-at(13.6);
  if(u<0)return roomPlay(s,'guide');
  return u<=at(1.8)?{x:34+36*u/at(1.8),z:42,down:!u}:null;
 }
 if(name==='priority'||name==='both'){
  if(t<at(30))return roomPlay(s,'rescue');
  if(name==='priority')return carry(yellow,t-at(53.6),80,115);
  return carry(coral,t-at(53.6),23,115)||carry(yellow,t-at(55.1),80,115);
 }
 if(name==='shore'||name==='inland')return carry(coral,t-at(14.2),22,name==='shore'?36:155);
 if(name==='seconds')return t<at(18)?foodPlay(s,name):null;
 if(name==='redirect'&&t===at(4))return {crab:coral.id,phase:'tap',x:coral.x,z:coral.z};
 if(name==='exit'){
  if(t<at(12))return roomPlay(s,'guide');
  const u=t-at(13.3);
  if(u>=0&&u<=at(1))return {dig:true,x:52,z:54-23*u/at(1),down:!u};
 }
 return null;
}
