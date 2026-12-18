import {C,HZ,LENGTH} from './config.js';
import {liveDecisions} from './decision-ui.js';
import {playerUI} from './player-ui.js';
import {networkUI} from './network-ui.js';
const fmt=x=>x==null?'—':typeof x==='number'?Number(x.toFixed(3)):String(x);
const clock=t=>(t/HZ).toFixed(1)+'s';
const table=(head,rows)=>'<div class="scroll"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+fmt(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
function numbers(title,values){
 return '<section><h3>'+title+'</h3><dl>'+Object.entries(values).filter(([,v])=>v==null||typeof v!=='object').map(([key,v])=>'<div><dt>'+key.replace(/[A-Z]/g,m=>' '+m.toLowerCase())+'</dt><dd>'+fmt(v)+'</dd></div>').join('')+'</dl></section>';
}
function charts(record){
 const {metrics:m,candidates}=record;
 const profiles=table(['Time','Home','Mass','Area','Near','Height','Shelter','Closed','Mean gap','Min gap','Tiny','Parts'],
  m.profiles.map((p,i)=>[record.config.profiles[i],p.labels.join(' · ')||'Open',p.mass,p.area,p.share,p.max,p.meanShelter,p.enclosed,p.meanDistance,p.minDistance,p.decorations,p.structures.length]));
 const moments=table(['Moment','Why','Topic interest','Base score','Confidence','Eligible','Rank','Rarity','Contrast','Size','Peak','Salience'],
  candidates.slice().sort((a,b)=>b.rank-a.rank).map(c=>[
   '<button data-tick="'+c.from+'">'+c.kind+' · '+c.variant+'</button>',c.reason+(c.tuned?' · tuned':''),c.interest?.points,c.score,c.confidence,c.eligible?'Yes':'No',c.rank,c.rarity,c.contrast,c.magnitude,c.peak,c.salience]));
 return '<section><h3>Moment candidates</h3><p>A verified decision ranks by topic interest divided by 100. Other clips use 45% of the base score with its loss bonus. Confidence below 0.5 excludes a clip. Overlapping seconds count once.</p>'+moments+'</section>'+
  (m.waves?'<section><h3>Wave contact</h3>'+table(['Time','Coral','Teal','Yellow','Sand lost','Deposited'],m.waves.map(w=>[w.wave+'s',...w.crabs.map(k=>k.current==='rip'?'Rip current':k.current==='wash'?'Pulled':k.hit?'Splash':k.lifted?'Lifted':k.protected?'Shielded':'No contact'),w.removed,w.redeposited]))+'</section>':'')+
  (m.food?.length?'<section><h3>Berry deliveries</h3>'+table(['Time','Trip','For','What happened'],m.food.map(e=>[
   '<button data-tick="'+e.tick+'">'+clock(e.tick)+'</button>',e.trip,e.recipient,
   ({food_ready:'Berry appeared',food_blocked:'Route blocked',food_taken:'Yellow picked it up',food_target:'New destination',food_lift:'Player picked it up',food_drop:'Player put it down',food_lost:'Yellow left with the berry',food_crossed:'Yellow used the gap',food_shared:e.by==='yellow'?'Yellow delivered it':'Player delivered it',food_help:'Evidence · '+e.method})[e.type]]))+'</section>':'')+
  (m.currents?.length?'<section><h3>Outgoing water</h3>'+table(['Time','Shell','What happened'],m.currents.map(e=>[
   '<button data-tick="'+e.tick+'">'+clock(e.tick)+'</button>',e.crab,
   e.type==='current_start'?e.rip?'Caught in a rip':'Sliding':e.type==='current_stop'?e.fresh?'Caught by new sand':e.reason==='bank'?'Caught by a bank':'Found footing':
    e.type==='current_drop'?e.forced?'Automatic drop':e.dry?'Carried to dry sand':'Dropped into water':e.type==='current_offshore'?'Drifting offshore':'Swept away']))+'</section>':'')+
  (m.rooms?.length?'<section><h3>Rooms</h3>'+table(['At','Crab','Observed','How'],m.rooms.map(e=>[clock(e.tick),e.crab,e.type,e.guideTick?'Fled a pour':e.cause||e.by||'—']))+'</section>':'')+
  '<section><h3>Home profiles</h3>'+profiles+'</section>'+
  numbers('First move',m.first)+numbers('Baseline',m.base)+numbers('After the sea',m.sea)+numbers('After the kid',m.kid)+numbers('Leaver',m.leaver)+
  numbers('Crab style',{...m.style,episodes:m.style.episodes.length,...m.style.counts})+
  numbers('Before sunset',{longestPause:m.idle.longest.seconds,putDown:m.idle.putDown?.seconds,...m.last,...m.sunset})+
  '<section><h3>Trample episodes</h3>'+table(['Crab','From','Until','Mass','Response'],m.style.episodes.map(g=>[g.crab,clock(g.from),clock(g.to),g.mass,g.response||'Window excluded']))+'</section>';
}
function timeline(record){
 const LENGTH=record.config.sunset*HZ;
 const marks=[];
 function mark(key,start,to,label){
  marks.push(`<button class="${key}" data-tick="${start}" style="left:${100*start/LENGTH}%;width:${Math.max(.7,(to-start)*100/LENGTH)}%" title="${label} · ${clock(start)}" aria-label="${label} · ${clock(start)}"></button>`);
 }
 for(const e of record.events)if(e.type==='event_start')mark('beat',e.tick,record.events.find(k=>k.type==='event_end'&&k.kind===e.kind&&k.tick>=e.tick).tick,e.kind);
 else if(e.type==='crab_drop')mark('carry',e.from,e.tick,'Carried '+e.crab);
 for(const p of record.metrics.idle.spans)mark('gap',p.from,p.to,'Idle');
 for(const e of record.metrics.style.episodes)mark('feet',e.from,e.to,'Trampled by '+e.crab);
 return marks.join('');
}
export function presenter(api){
 const root=document.querySelector('#lab'),$=q=>root.querySelector(q);
 root.hidden=false;root.classList.toggle('observer',api.observe);
 root.innerHTML=`<div class="labHead"><h2>Beach lab</h2><output id="status">Ready</output><button id="export" disabled>Save JSON</button></div>
 <div class="settings"><select id="bot" aria-label="Player"><option value="manual">You</option>${Object.entries(api.names).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')}</select>
 <label>Seed <input type="number" min="0" value="${api.seed}" id="seed"></label>
 <select id="speed" aria-label="Playback speed">${[1,2,4,8,16].map(v=>'<option value="'+v+'">'+v+'×</option>').join('')}</select>
 <button id="restart">Restart</button><button id="freeze" hidden>Pause</button></div>
 <div id="liveDecisions" hidden></div>
 <div id="playerGraph" aria-label="Live player hypotheses"></div>
 <div class="labLinks"><a href="./?lab=1&observe=1">Play with the network</a><a href="network.html?session=example-switch.json&lens=food&t=18">Food runs ↗</a><a href="./?lab=1&observe=1&bot=burrows">Watch a simulation</a><a href="network.html">Compare recordings ↗</a></div>
 <details><summary>Sand settings</summary><div id="tuning"></div></details><p id="flag"></p>

 <section><h3>Timeline</h3><div id="tracks"></div>
 <input type="range" aria-label="Seek recording" min="0" max="${LENGTH}" id="seek" value="0" disabled>
 <div class="legend"><i class="beat">Event</i><i class="gap">Idle</i><i class="feet">Trample</i><i class="carry">Carry</i></div></section>
 <section id="evidence" hidden><div id="reasoning"></div><button id="focus">See this second on the beach</button></section>
 <div id="charts"></div><a href="study.html">Review pilot sessions ↗</a>`;
 for(const [k,v] of Object.entries(api.get().settings)){
  const label=document.createElement('label');
  label.innerHTML=k+`<input type="range" min="${k==='smoothing'?0:.45}" max="${k==='smoothing'?.92:2.2}" step=".01" value="${v}"><output>${v}</output>`;
  label.querySelector('input').oninput=e=>{
   label.lastChild.textContent=e.target.value;api.tune({[k]:+e.target.value});
   $('#flag').textContent=api.get().mode==='live'?'Settings changed during play.':'Settings apply on restart.';
  };
  $('#tuning').append(label);
 }
 const showTopics=liveDecisions($('#liveDecisions'));
 const showPlayer=playerUI($('#playerGraph'),new URLSearchParams(location.search).get('lens'));
 const empty=[];
 $('#freeze').onclick=()=>{$('#freeze').textContent=api.pause()?'Resume':'Pause'};
 $('#speed').onchange=e=>api.speed(+e.target.value);
 $('#restart').onclick=()=>{
  api.start($('#bot').value,Number($('#seed').value)|0);
  window.scrollTo(0,0);root.scrollTop=0;
 };
 $('#export').onclick=api.save;
 const seek=t=>{api.seek(t);tick(t)};
 $('#seek').oninput=e=>seek(+e.target.value);
 root.addEventListener('click',e=>{
  const hit=e.target.closest('[data-tick]');
  if(hit)seek(+hit.dataset.tick);
  else if(e.target.id==='tracks'&&api.get().record){
   const r=e.target.getBoundingClientRect();seek(Math.round((e.clientX-r.left)*Number($('#seek').max)/r.width));
  }
 });
 let previous,showGraph,graphFrame;
 $('#focus').onclick=()=>{if(graphFrame)seek(graphFrame.tick)};
 function tick(t){
  $('#seek').value=Math.min(t,Number($('#seek').max));$('#status').textContent=api.get().mode+' · '+clock(t);
  const {mode,game}=api.get();
  showTopics(game,t);
  showPlayer(game&&mode!=='ready'&&mode!=='intro'&&['crabs-8.3','crabs-8.4','crabs-8.5','crabs-8.6'].includes(game.version)?game.events:empty,t);
  if(mode==='review'&&showGraph&&game?.events===previous.events){
   const f=previous.metrics.habitat.frames[Math.max(0,Math.floor(t/HZ)-1)];
   if(f&&f!==graphFrame){graphFrame=f;showGraph(f)}
  }
 }
 function update(){
  const {game,record,source,mode}=api.get();
  $('#playerGraph').hidden=!!record&&!['crabs-8.3','crabs-8.4','crabs-8.5','crabs-8.6'].includes(record.version);
  $('#freeze').hidden=mode!=='live';$('#freeze').textContent='Pause';
  $('#restart').textContent=mode==='intro'||mode==='ready'?'Start':'Restart';
  if(game){$('#seed').value=game.seed;$('#bot').value=Object.hasOwn(api.names,source)?source:'manual'}
  $('#seek').max=game?.length||LENGTH;tick(game?.tick||0);
  $('#export').disabled=!record;$('#seek').disabled=!record||mode!=='review'&&mode!=='debrief';
  if(record===previous&&mode!=='intro')return;
  previous=record;
  const habitat=record?.metrics.habitat;
  $('#evidence').hidden=!habitat;showGraph=null;
  if(habitat){
   graphFrame=habitat.frames.find(f=>f.tick===habitat.focus);
   showGraph=networkUI($('#reasoning'));showGraph(graphFrame);
  }
  $('#flag').textContent=record?.tuned?'Settings changed during play.':'';
  $('#tracks').innerHTML=record?timeline(record):'';
  $('#charts').innerHTML=record?charts(record):'<p>Start a session to record gestures. Seek and compare clips after sunset.</p>';
 }
 return {update,tick};
}
