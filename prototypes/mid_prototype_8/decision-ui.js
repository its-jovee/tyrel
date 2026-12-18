import {HZ} from './config.js';
import {decisions} from './decisions.js';
const seconds=t=>(t/HZ).toFixed(1)+'s';
function node(parent,tag,text,cls=''){
 const el=document.createElement(tag);
 el.className=cls;el.textContent=text;parent.append(el);return el;
}
const interestLabel=m=>m.interest?.title||m.variant;

// Completed recording. All copy and evidence come from the rebuilt report.
// Link every sentence in the trace to its own frame on the beach.
export function decisionUI(root,record,name,local,play){
 const list=record.chosen,other=record.candidates.filter(m=>m.interest&&!list.includes(m)).sort((a,b)=>b.rank-a.rank);
 function render(m){
  root.replaceChildren();
  const i=list.indexOf(m),d=m.interest;
  const header=node(root,'div','','decisionTitle');
  const label=node(header,'div','');
  node(label,'small',i===0?'Thomas’s opening':i>0?'Also in the debrief':'Outside the debrief');
  node(label,'h2',interestLabel(m));
  const rating=node(header,'div',d?'Topic interest':'Observation','rating');
  if(d)node(rating,'b',d.points+' / 100');
  const quote=node(root,'div','','decisionQuote');
  node(quote,'p',m.line);
  node(quote,'h3',m.question);
  const actions=node(root,'div','','decisionActions');
  node(actions,'button','▶  Replay this part').onclick=()=>play(m.from,m.to);
  if(!local&&i>=0){
   const link=node(actions,'a','Answer Thomas →');
   link.href='./?session='+encodeURIComponent(name)+'&moment='+encodeURIComponent(m.id);
  }
  if(d){
   const proof=node(root,'div','','proof');
   for(const e of d.proof){
    const b=node(proof,'button','');b.dataset.at=e.tick;
    node(b,'b',seconds(e.tick));node(b,'span',e.text);b.onclick=()=>play(e.tick);
   }
   const tally=node(root,'div','','tally');
   for(const [reason,points] of Object.entries(d.parts)){
    const row=node(tally,'span',reason+' ');node(row,'b','+'+points);
   }
   node(root,'p','These hand-set points rank questions for Thomas. They say nothing about a person’s suitability for a job.','explain');
  }else{
   node(root,'p','This clip gives Thomas something concrete to ask about. There isn’t enough evidence here to say the player faced competing demands.','explain');
  }
  const picks=node(root,'div','','shortlist');
  node(picks,'h3','In the debrief');
  function row(b,index){
   const button=node(picks,'button','');
   button.setAttribute('aria-pressed',String(m===b));
   node(button,'small',index<0?seconds(b.from):String(index+1).padStart(2,'0'));
   node(button,'span',index<0?interestLabel(b)+' · '+b.reason:b.question);
   node(button,'b',b.interest?.points??'—');
   button.onclick=()=>{render(b);play(b.interest?.proof[0].tick??b.from)};
  }
  list.forEach(row);
  if(other.length){node(picks,'h3','Also detected');for(const b of other)row(b,-1)}
 }
 render(list[0]);
 return t=>{
  const steps=[...root.querySelectorAll('[data-at]')];
  const current=steps.findLast(b=>+b.dataset.at<=t);
  for(const b of steps)b.classList.toggle('past',b===current);
 };
}

// This smaller readout runs during actual gameplay. Never use the finished
// shortlist or a future event to build it, including during a rewind.
export function liveDecisions(root){
 let lastLog,lastSecond=-1,lastKey;
 return (game,t)=>{
  root.hidden=!game?.choices;
  if(root.hidden)return;
  const sec=Math.floor(t/HZ);
  if(lastLog===game.events&&lastSecond===sec)return;
  lastLog=game.events;lastSecond=sec;
  const options=decisions(game.events,t);
  const key=options.map(d=>[d.variant,d.facts.tick,d.facts.crab]).join('|');
  if(key===lastKey)return;
  lastKey=key;root.replaceChildren();
  const best=options[0],header=node(root,'div','','liveHeader');
  node(header,'strong',best?'Question taking shape':'Watching for a choice');
  const a=node(header,'a','See examples ↗');a.href='network.html?moments=1&session=example-crossroads.json';
  if(!best){node(root,'p','Waiting for competing needs, a player action and a visible result.');return}
  node(root,'p',best.question);
  node(root,'small',best.interest.title+' · '+best.interest.points+' / 100 topic interest · '+seconds(best.facts.tick));
 };
}
