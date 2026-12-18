import {recordingFile} from './recording.js';
import {C,HZ,LENGTH,FINALE,clamp,at,createSession,distance,defaults} from './beach.js';
import {testableWave} from './water.js';
import {nearest} from './crabs.js';
import {tape} from './tape.js';
import {surf} from './surf.js';
import {chatter} from './chatter.js';
import {guide} from './guide.js';
import {createView,postcard} from './mobile.js';
import {conversation} from './conversation.js';
import {report,restore,save} from './session.js';
import {bot,names} from './bots.js';

const $=q=>document.querySelector(q),url=new URLSearchParams(location.search);
const demo=url.has('demo'),seed=demo?7:Number(url.get('seed')??7)|0;
const observe=!demo&&url.has('lab')&&url.has('observe')&&!url.has('session');
const canvas=$('#beach'),view=createView(canvas),portrait=$('#head'),head=guide(portrait),sound=surf();
const chat=chatter(portrait,observe);
let dig=false;
function tool(value){
 dig=value;$('#pour').setAttribute('aria-pressed',String(!dig));$('#dig').setAttribute('aria-pressed',String(dig));
}
$('#pour').onclick=()=>tool(false);$('#dig').onclick=()=>tool(true);
let mode,game,recording,record,actor,source,preview,card,clip,lab;
let last=performance.now(),acc=0,hold=false,linger=0,speed=1,settings={...defaults};
let pointer=null,pending=[],lastCard=-1;
const thread=conversation({tutorial,playAgain:entrance,watch,film,save:()=>save(record),pilot:url.has('pilot')});
function change(next){
 mode=next;acc=0;hold=false;pointer=null;pending=[];clip=null;
 document.body.dataset.mode=mode;
 $('#hands').hidden=mode!=='live';$('#probe').hidden=true;
 $('#voice').classList.remove('faded');
 const chat=mode==='intro'||mode==='debrief';
 $('#thread').hidden=!chat;$('#field').hidden=chat;$('#panel').hidden=mode!=='ready';
 $('#film').hidden=!['film','review'].includes(mode);$('#voice').hidden=true;
 $('#pause').textContent='Pause';$('#pause').hidden=false;
 if(observe&&mode==='review')$('#film').prepend(portrait);
 else if(!chat)$('#player').append(portrait);else sound.update(0,0);
 lab?.update();
}
function entrance(){
 change('intro');thread.reset();thread.entrance();card=postcard($('#postcard'));card(0);
}
function tutorial(){
 game=createSession(seed,settings);change('ready');exampleTime=0;
 $('#panel .speaker').prepend(portrait);view.draw(game);
}
// A separate, disposable beach shows one stroke taking a wave. No tutorial
// positions, statements or inputs enter the player's session.
let exampleTime=0;
function previewStroke(dt){
 exampleTime+=dt*2.3;
 if(exampleTime>=14){exampleTime=0;game=createSession(seed,settings)}
 while(game.tick<Math.floor(exampleTime*HZ)){
  const u=(game.tick-3)/at(3.5);
  game.step(u>=0&&u<=1?{x:6+88*u,z:46-12*Math.sin(u*Math.PI)}:null);
 }
 view.draw(game);
}
function start(id='manual',value=seed){
 source=id;record=null;thread.reset();
 game=createSession(value,settings);recording=tape(game);actor=bot(id);
 change('live');tool(false);chat.reset(game);chat.update();view.draw(game);
}
function film(){
 preview=recording.playback();change('film');
 $('#speedLabel').textContent='Replay · '+C.filmSpeed+'×';$('#finish').textContent='Skip to chat →';
 view.draw(preview.until(0));
}
function debrief(){
 change('debrief');
 if(url.get('pilot')==='cold'&&!url.has('session')&&!record.cold)thread.cold(record);
 else {
  const requested=url.has('session')?url.get('moment'):null;
  thread.result(record,record.chosen.find(m=>m.id===requested||m.kind===requested));
 }
 lab?.update();
}
function watch(m,canvas){
 const mark={crab:m.facts.crab,other:m.facts.other};
 if(m.kind==='after_kid')mark.cells=record.metrics.kid.zone;
 if(m.kind==='crab_style')mark.cells=record.metrics.style.episodes.find(e=>e.response===m.variant)?.cells;
 if(['leaver','trap','flood','current','food'].includes(m.kind))mark.path=record.snapshots.flatMap(s=>s.crabs.filter(c=>c.id===mark.crab&&s.tick>=m.from).map(c=>({...c,tick:s.tick})));
 const cache=recording.playback();
 try{
  clip={canvas,view:createView(canvas),mark,t:m.from,stop:m.to,cache};
  clip.view.draw(cache.until(m.from),mark);
 }catch{still(canvas,cache,m.from,m.to)}
}
function still(target,cache,t,end){
 clip=null;
 const ctx=target.getContext('2d');
 if(!ctx)return;
 target.width=216;target.height=161;
 for(const [offset,tick] of [[0,t],[111,end]]){
  const s=cache.until(tick);
  ctx.fillStyle='#fff5dc';ctx.fillRect(offset,0,105,161);
  for(let i=0;i<s.a.length;i++)if(s.a[i]>.08){
   ctx.fillStyle=s.a[i]>.6?'#b3974c':'#e2c679';ctx.fillRect(offset+i%105,i/105|0,1,1);
  }
  ctx.fillStyle='#47bd9c';ctx.fillRect(offset,0,105,Math.max(3,s.actor?.front||0));
  for(const a of s.crabs)if(a.state!=='gone'){
   ctx.fillStyle={coral:'#fe643a',yellow:'#febc33',teal:'#118b7d'}[a.id];ctx.fillRect(offset+a.x-3,a.z-3,6,6);
  }
 }
}
function gesture(e){
 const r=canvas.getBoundingClientRect();
 return view.point(e.clientX-r.left,e.clientY-r.top);
}
canvas.onpointerdown=e=>{
 if(mode!=='live'||actor||pointer||hold||game.active||!e.isPrimary||e.button!==0)return;
 const p=gesture(e),{crab,d}=nearest(game,p);
 const r=canvas.getBoundingClientRect(),floating=view.driftingAt(game,e.clientX-r.left,e.clientY-r.top);
 if(e.clientY-r.top<canvas.clientHeight*.22&&!floating&&d>C.pick)return;
 pointer={...p,dig,id:e.pointerId,origin:p,crab:floating?.id??(!dig&&d<=C.pick&&crab.state!=='drifting'?crab.id:null),tick:game.tick};
 canvas.setPointerCapture(e.pointerId);
 const f=game.food;
 if(!pointer.crab&&!dig&&f&&!f.picked&&view.berryAt(f,e.clientX-r.left,e.clientY-r.top)){
  pointer.berry=true;pending.push({berry:true,x:f.x,z:f.z,phase:'pick'});
 }else if(floating?.state==='drifting'){
  pointer.picked=true;pending.push(contact(floating.id,'pick'));
 }else if(!pointer.crab)pending.push({...p,dig,down:true});
};
function movePointer(e,end=false){
 if(!pointer||pointer.id!==e.pointerId)return;
 const p=gesture(e),h=pointer;Object.assign(h,p);
 if(h.berry){
  if(end){pending.push({...p,berry:true,phase:'drop'});pointer=null}
  return;
 }
 if(h.crab){
  if(!h.picked&&(distance(p,h.origin)>.9||game.tick-h.tick>at(C.tapSeconds))){
   pending.push(contact(h.crab,'pick'));h.picked=true;
  }
  if(end)pending.push(h.picked?{...p,crab:h.crab,phase:'drop'}:contact(h.crab,'tap'));
 }
 if(end&&!h.crab&&distance(p,h.origin)>.3&&(!game.finger||distance(p,game.finger)>.25)){
  pending.push({...p,dig:h.dig,down:false,end:true});
 }
 if(end)pointer=null;
}
canvas.onpointermove=e=>movePointer(e);
canvas.onpointerup=canvas.onpointercancel=e=>movePointer(e,true);
canvas.oncontextmenu=e=>e.preventDefault();
function contact(id,phase){
 const {x,z}=game.crabs.find(c=>c.id===id);
 return {x,z,crab:id,phase};
}
function input(){
 if(pending.length)return pending.shift();
 if(!pointer)return null;
 const {x,z,crab,tick}=pointer;
 if(pointer.berry)return {x,z,berry:true,phase:'move'};
 if(!crab)return {x,z,dig:pointer.dig,down:false};
 if(!pointer.picked&&game.tick-tick>=at(C.tapSeconds)){
  pointer.picked=true;return contact(crab,'pick');
 }
 return pointer.picked?{x,z,crab,phase:'move'}:null;
}
const probe=$('#probe');
probe.onclick=()=>{
 if(mode==='live'&&!actor&&!pointer&&!hold&&testableWave(game))pending.push({phase:'test'});
};
function step(){
 if(mode==='live'){
  const p=actor?actor(game):input();
  game.step(p);recording.capture();chat.update();
  probe.hidden=!!actor||!!pointer||!(game.probe||testableWave(game));
  if(probe.disabled!==!!game.probe){
   probe.disabled=!!game.probe;probe.querySelector('span').textContent=game.probe?'Preview':'Test wave';
  }
  $('#voice').classList.toggle('faded',!!pointer&&pointer.z>120);
  if(p?.phase==='drop'||p?.phase==='tap')sound.effect('shell');
  if(game.finger&&game.tick%3===0)sound.effect('pour');
  if(game.actor?.kind==='kid'&&game.tick%6===0)sound.effect('kid');
  if(game.active||game.tick===at(C.leave)){pointer=null;pending=[]}
  if(game.tick===LENGTH){
   record=report(game,source);
   if(observe){
    preview=recording.playback();change('review');preview.until(game.length);
    $('#speedLabel').textContent='Sunset';$('#pause').hidden=true;$('#finish').textContent='Open debrief';
    return;
   }
   change('sunset');linger=1.2;$('#voice').hidden=false;$('#voice .avatar').prepend(portrait);
  }
 }else if(mode==='film'){
  const t=preview.s.tick+1;preview.until(t);
  if(t>=game.length+FINALE)debrief();
 }
}
let lastDraw=-1;
function frame(now){
 const dt=clamp((now-last)/1000,0,.5);last=now;
 head(now/1000,mode==='debrief'?'thinking':mode==='live'?chat.mood():null);
 if(mode==='intro'&&now-lastCard>65&&$('#postcard')){card(now/1000);lastCard=now}
 if(mode==='ready')previewStroke(dt);
 if(mode==='sunset'&&(linger-=dt)<=0)film();
 if(['live','film'].includes(mode)&&!hold){
  const mult=mode==='film'?(preview.s.tick<game.length?C.filmSpeed:1):speed;
  acc+=dt*HZ*mult;
  while(acc>=1){acc--;step()}
  const s=mode==='film'?preview.s:game;
  if(mode!=='debrief')view.draw(s,null,acc);
  if(mode!=='debrief'&&s.tick!==lastDraw){
   lastDraw=s.tick;
   sound.update(s.tick/HZ,s.actor?.level??clamp((s.actor?.front||0)/130));
   lab?.tick(s.tick);
  }
 }
 if(clip&&clip.canvas.isConnected&&clip.t<clip.stop){
  clip.t=Math.min(clip.stop,clip.t+dt*HZ*C.clipSpeed);
  try{clip.view.draw(clip.cache.until(clip.t),clip.mark)}catch{still(clip.canvas,clip.cache,clip.t,clip.stop)}
 }
 requestAnimationFrame(frame);
}
$('#start').onclick=()=>start();
$('#pause').onclick=()=>{hold=!hold;$('#pause').textContent=hold?'Resume':'Pause'};
$('#finish').onclick=()=>{if(mode==='review'&&!observe){change('debrief');thread.resume()}else debrief()};
$('#audio').onclick=()=>{
 const on=sound.toggle();$('#audio span').textContent=on?'Sound on':'Sound off';
 $('#audio').setAttribute('aria-pressed',String(on));
};
window.addEventListener('resize',()=>{
 lastDraw=-1;
 if(mode==='ready'||mode==='live'&&hold)view.draw(game);
 if(mode==='review')view.draw(preview.s);
 if(clip?.canvas.isConnected)clip.view.draw(clip.cache.until(clip.t),clip.mark);
});
if(url.has('lab')&&!demo){
 const {presenter}=await import('./lab.js');
 lab=presenter({start,seed,names,observe,pause:()=>{hold=!hold;return hold},get:()=>({game,record,mode,settings,source}),save:()=>save(record),
  speed:v=>speed=v,tune:v=>{Object.assign(settings,v);if(mode==='live')game.tune(v)},
  seek:t=>{
   if(!record)return;
   if(mode!=='review'){preview=recording.playback();change('review')}
   $('#speedLabel').textContent='Review · '+(t/HZ).toFixed(1)+'s';$('#finish').textContent=observe?'Open debrief':'Back to chat';
   $('#pause').hidden=true;view.draw(preview.until(t));
  }});
}
const file=url.get('session');
if(file){
 try{
  if(!/^(sessions\/)?[^/\\]+\.json$/i.test(file))throw Error();
  const raw=await recordingFile(file.replace(/^sessions\//,''));
  ({game,recording,record}=restore(raw));source=record.source;
  debrief();
 }catch{
  entrance();$('.length').textContent='Couldn’t open that recording. You can still play.';
 }
}else if(!demo&&Object.hasOwn(names,url.get('bot')))start(url.get('bot'));
else if(observe)start();
else entrance();
requestAnimationFrame(frame);
