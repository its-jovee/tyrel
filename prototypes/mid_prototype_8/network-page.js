import {recordingFile} from './recording.js';
import {decisionUI} from './decision-ui.js';
import {coachView} from './coach-view.js';
import {HZ,clamp} from './config.js';
import {restore} from './session.js';
import {createView} from './view.js';
import {playerUI} from './player-ui.js';
import {networkUI,crabRows} from './network-ui.js';

const $=q=>document.querySelector(q);
const options={crossroads:'Three decisions',reinforce:'Keep Teal dry',priority:'Save Yellow first',both:'Save both crabs',shore:'Give Coral a sea view',inland:'Take Coral inland',exit:'Open Teal’s door',seconds:'Feed Teal twice',redirect:'Call Yellow over',doorway:'Dig a path for Yellow',delivery:'Hand out the berries',switch:'Change how you help',blocked:'A blocked food run',rescue:'Drag from the surf',catch:'Catch with a bank',fortress:'One shared room',burrows:'Three rooms',join:'Join two walls',outline:'Wide enclosure',elsewhere:'Build inland',guide:'Guide Teal',dig:'Drain a room',carry:'Lift Teal',stay:'Flooded room',fixer:'Fix the gap',carer:'Checking on the crabs',idle:'No input'};
const source=$('#source'),query=new URLSearchParams(location.search);
$('#facts').open=innerWidth>950;
for(const [id,label] of Object.entries(options))source.add(new Option(label,'example-'+id+'.json'));
const sections={moments:'#decisions',player:'#playerGraph',model:'#reasoning',coach:'#coach'};
function switchView(active){
 for(const [id,selector] of Object.entries(sections)){
  $('#'+id+'Tab').setAttribute('aria-pressed',String(id===active));
  $(selector).hidden=id!==active;
 }
 $('#playerMarks').hidden=active!=='player';$('#markers').hidden=['moments','player'].includes(active);
 $('#facts').hidden=['moments','player'].includes(active);$('#trajectory').hidden=active!=='player';
 bar.min=['player','moments'].includes(active)?0:1;
 if(cache&&active==='moments'){stop();seek(opening()/HZ);return}
 if(second===0&&active!=='player')seek(1);
 else if(cache)beach.draw(cache.s);
}
for(const id of Object.keys(sections))$('#'+id+'Tab').onclick=()=>switchView(id);
const beach=createView($('#still')),bar=$('#second');
let record,cache,habitat,second,update,showPlayer,showDecision,run=0,request=0,position=0,stopAt=Infinity;
const opening=()=>record.chosen[0].interest?.proof[0].tick??record.chosen[0].from;
switchView(query.has('moments')?'moments':query.has('view')||query.has('model')?'model':query.has('coach')?'coach':'player');
function stop(){
 clearInterval(run);run=0;stopAt=Infinity;$('#run').textContent='Play';
}
function seek(n,exact=false){
 second=clamp(exact?Math.round(n*HZ)/HZ:Math.round(n),+bar.min,habitat.frames.length);bar.value=second;
 const f=habitat.frames[Math.floor(second)-1];
 $('#time').textContent=Number(second.toFixed(1))+' / '+habitat.frames.length+' s';
 position=Math.round(second*HZ);beach.draw(cache.until(position));
 showDecision(position);showPlayer(record.events,position);
 if(!f)return;
 $('#occupants').innerHTML=crabRows(f);
 update(f);
}
function show(raw,name,local){
 const restored=restore(raw);
 const data=restored.record.metrics.habitat;
 if(!data)throw Error('This recording predates the home measurements. Use the beach lab to replay it.');
 record=restored.record;habitat=data;cache=restored.recording.playback();
 const custom=source.querySelector('[data-custom]');
 if(custom)custom.remove();
 if(local||![...source.options].some(o=>o.value===name)){
  const option=new Option(name,local?'local':name);option.dataset.custom='';source.add(option);
 }
 source.value=local?'local':name;
 $('#loading').hidden=true;$('.spread').hidden=false;
 $('#origin').textContent=(record.source==='manual'?'Manual play':'Simulation')+' · Seed '+record.seed+' · Recomputed from inputs. Files stay in this tab.';
 const marks=$('#markers');marks.replaceChildren();
 const buttons=new Map();
 function mark(t,label){
  if(!t||buttons.has(t))return;
  const b=document.createElement('button');b.textContent=label+' · '+t/HZ+'s';
  b.onclick=()=>{stop();seek(t/HZ)};buttons.set(t,b);
 }
 const join=habitat.frames.find(f=>f.joins);
 const focus=habitat.focus;
 mark(focus,habitat.layout?'First layout':'Sample');
 if(join){mark(join.tick-HZ,'Before join');mark(join.tick,'Joined')}
 if(!join)mark(8*HZ,'First build');
 mark(39*HZ,'Before runner');mark(78*HZ,'Sunset');
 for(const [,b] of [...buttons].sort((a,b)=>a[0]-b[0]))marks.append(b);
 const layout=habitat.layout;
 $('#capture').textContent=layout?'First stable layout from '+layout.from/HZ+' to '+layout.to/HZ+' seconds. Each crab was inside a room across at least three samples.':'No complete layout held across three calm samples. The sample uses the last calm second with all three on the sand before departure.';
 bar.max=habitat.frames.length;
 const topic=local?null:query.get('view');
 const isJoin=name==='example-join.json';
 const initial=topic||(isJoin?'walls':name==='example-elsewhere.json'?'coast':'rooms');
 update=networkUI($('#reasoning'),initial);
 const meals=['example-doorway.json','example-delivery.json','example-switch.json','example-blocked.json'].includes(name);
 showPlayer=playerUI($('#playerGraph'),meals?'food':query.get('lens'),$('#trajectory'));
 const shortcuts=$('#playerMarks');shortcuts.replaceChildren();
 for(const [s,label] of [[0,'Watch from start'],[15,'15s'],[43,'After runner'],[72,'Last wave'],[78,'Sunset']]){
  const b=document.createElement('button');b.textContent=label;
  b.onclick=()=>{stop();seek(s);if(!s)$('#run').click()};shortcuts.append(b);
 }
 showDecision=decisionUI($('#decisions'),record,name,local,(start,end)=>{
  stop();seek(start/HZ,true);
  if(end){stopAt=end;$('#run').click()}
 });
 const anchor=coachView($('#coach'),record,name,local,t=>{stop();seek(t)});
 const time=anchor.facts.to??anchor.facts.tick??anchor.to;
 const tide=['example-rescue.json','example-catch.json','example-idle.json'].includes(name);
 const start=!$('#decisions').hidden?opening()/HZ:!$('#coach').hidden?time/HZ:!$('#reasoning').hidden?((isJoin?join?.tick:null)??focus)/HZ:meals?18:tide?25:15;
 seek(query.has('t')&&Number.isFinite(+query.get('t'))?+query.get('t'):start,!$('#decisions').hidden);
 if(query.has('play')){$('#run').click();query.delete('play')}
}
async function load(name,file){
 const id=++request;
 stop();$('#loading').hidden=false;$('.spread').hidden=true;
 $('#loading').textContent='Replaying the recorded inputs…';
 try{
  const raw=file?JSON.parse(await file.text()):await recordingFile(name);
  if(id===request)show(raw,name,!!file);
 }catch(e){
  if(id!==request)return;
  $('#loading').hidden=false;$('#loading').textContent=e.message+' Choose a different recording to continue.';
  source.selectedIndex=-1;
 }
}
source.onchange=()=>{
 if(source.value==='local')return;
 query.delete('view');query.delete('t');query.set('session',source.value);
 if(location.protocol!=='file:')history.replaceState(null,'','?'+query);
 load(source.value);
};
$('#file').onchange=e=>{
 const file=e.target.files[0];
 if(!file)return;
 query.delete('t');query.delete('view');load(file.name,file);e.target.value='';
};
bar.oninput=()=>{stop();seek(+bar.value)};
$('#run').onclick=()=>{
 if(run){stop();return}
 if(second>=habitat.frames.length)seek(+bar.min);
 $('#run').textContent='Pause';
 run=setInterval(()=>{
  position++;
  if(position%HZ===0)seek(position/HZ);
  else{beach.draw(cache.until(position));showPlayer(record.events,position);showDecision(position)}
  if(position>=stopAt||position>=habitat.frames.length*HZ){seek(position/HZ,true);stop()}
 },1000/HZ);
};
window.addEventListener('resize',()=>{if(cache&&!$('.spread').hidden)beach.draw(cache.s)});
document.fonts.ready.then(()=>{if(cache)beach.draw(cache.s)});
load((query.get('session')||(query.has('moments')?'example-crossroads.json':'example-burrows.json')).replace(/^sessions\//,''));
