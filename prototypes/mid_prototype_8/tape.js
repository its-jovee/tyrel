import {SIZE,LENGTH as duration,FINALE,clamp,wave} from './beach.js';
// Only the display cache is quantized. Analysis always uses full-precision replay.
export function tape(game){
 const frames=[],stride=3,LENGTH=game.length||duration;
 let last=-1,heights;
 function capture(){
  const {tick,dirty,actor,finger,crabs}=game;
  if(tick%stride&&tick!==LENGTH)return;
  if(last!==dirty){
   heights=new Uint8Array(SIZE);
   for(let i=0;i<SIZE;i++)heights[i]=Math.min(255,Math.round(game.a[i]*48));
   last=dirty;
  }
  let liquid=null;
  if(game.water){
   // Pack damp sand and standing/flowing water in one display byte.
   liquid=new Uint8Array(SIZE);
   for(let i=0;i<SIZE;i++)liquid[i]=Math.max(game.water[i],game.pool[i],game.wet[i]>>3);
  }
  const food=game.food?{...game.food}:null;
  frames[tick]={heights,food,actor,finger,liquid,probe:game.probe?{water:game.probe.water.slice(),from:game.probe.from}:null,crabs:crabs.map(c=>({...c}))};
 }
 capture();
 function playback(){
  const s={length:LENGTH,a:new Float32Array(SIZE),dirty:0};
  let seen;
  function until(t){
   const tick=clamp(Math.floor(t),0,LENGTH+FINALE),n=Math.min(game.tick,LENGTH,tick);
   const frame=frames[n-n%stride];
   Object.assign(s,frame,{tick,final:tick>LENGTH});
   if(seen!==frame.heights){
    for(let i=0;i<SIZE;i++)s.a[i]=frame.heights[i]/48;
    seen=frame.heights;s.dirty++;
   }
   if(s.final){
    const u=(tick-LENGTH)/FINALE;
    s.actor={kind:'final',u,front:wave(u),cleared:wave(Math.min(u,.54))};
   }
   return s;
  }
  return {s,until};
 }
 return {capture,playback};
}
