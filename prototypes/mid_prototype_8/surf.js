import {random} from './config.js';
// Filtered noise only. Short, quiet bursts accompany sand, footsteps and shell contact.
export function surf(){
 let ctx,wind,air,buffer,enabled=false;
 function toggle(){
  if(!ctx){
   ctx=new AudioContext();
   buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
   const data=buffer.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=random(8,0,i)*2-1;
   const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;
   wind=ctx.createBiquadFilter();wind.type='lowpass';wind.frequency.value=610;
   air=ctx.createGain();air.gain.value=0;
   src.connect(wind).connect(air).connect(ctx.destination);src.start();
  }
  enabled=!enabled;
  if(enabled){ctx.resume();update(0,0)}else ctx.suspend();
  return enabled;
 }
 function update(t,wave){
  if(!enabled)return;
  wind.frequency.setTargetAtTime(580+wave*1390+100*Math.sin(.8*t),ctx.currentTime,.24);
  air.gain.setTargetAtTime(.047+.018*Math.sin(1.11*t)+wave*.109,ctx.currentTime,.13);
 }
 function effect(kind){
  if(!enabled)return;
  const sand=kind==='pour',step=kind==='kid',now=ctx.currentTime;
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
  src.buffer=buffer;filter.type='bandpass';filter.frequency.value=sand?3600:step?530:1400;
  gain.gain.setValueAtTime(sand?.019:.125,now);gain.gain.exponentialRampToValueAtTime(.0001,now+(sand?.2:.11));
  src.connect(filter).connect(gain).connect(ctx.destination);src.start(now,now%3,.2);
 }
 return {toggle,update,effect};
}
