import {HZ,at,C} from './config.js';
import {careerPath,confirmed} from './career.js';

export function movement(record,m){
 if(m.kind!=='layout')return [];
 // Count actual lifts, excluding the game's forced releases. The start of
 // the most recent build and the end of the observed layout bound the clip.
 const from=Math.max(0,...record.events.filter(e=>e.type==='event_end'&&e.kind==='kid'&&e.tick<m.facts.from).map(e=>e.tick));
 return record.events.filter(e=>e.type==='crab_drop'&&!e.current&&e.from>=from&&e.tick<=m.facts.to&&
  ![C.kid,C.leave,C.sunset].some(t=>at(t)===e.tick)&&e.displacement>=C.toward&&e.gapChange!=null);
}
export function coachView(root,record,name,local,seek){
 const shown=record.chosen;
 const first=shown.find(m=>confirmed(m,record.answers[m.id]))||shown.find(m=>record.answers[m.id])||
  shown.find(m=>['layout','join'].includes(m.kind))||shown[0];
 const demo=!local&&record.source!=='manual'&&/^example-/.test(name)&&Object.keys(record.answers).length===0;
 root.innerHTML='<div class="pickMoment"><label for="moment">Replay moment</label><select id="moment"></select></div><div class="coachBody"></div>';
 const select=root.querySelector('select'),body=root.querySelector('.coachBody');
 shown.forEach((m,i)=>select.add(new Option(({food:'Bringing food home',layout:'Room choices',join:'Connecting walls',first_move:'First move',after_kid:'After the runner',after_sea:'After a wave',leaver:'Leaving the beach',trap:'Closing a room',flood:'Trapped water',current:'Caught in the current',elsewhere:'Building inland',shelter:'Holding back water'})[m.kind]||m.variant,''+i)));
 select.value=String(shown.indexOf(first));
 function render(){
  const m=shown[+select.value],answer=record.answers[m.id];
  body.replaceChildren();
  function line(tag,text,cls='',parent=body){
   const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el;
  }
  line('h2',m.line);
  const drops=movement(record,m);
  if(drops.length){
   const away=drops.filter(e=>e.gapChange>=6),near=drops.filter(e=>e.gapChange<=-6);
   const direct=away.length===drops.length?'increased':near.length===drops.length?'reduced':null;
   const label=direct&&drops.length>1?'Each of the '+drops.length+' carries '+direct+' the average distance to the other crabs.':'The player made '+drops.length+(drops.length===1?' carry.':' carries.');
   line('p',label,'measured');
   const row=line('div','','carryMarks');
   for(const e of drops.slice(-3)){
    const b=line('button',e.crab+'  '+(e.gapChange>0?'+':'')+Number(e.gapChange.toFixed(1)),'',row);
    b.title='Replay at '+(e.tick/HZ).toFixed(1)+' seconds';
    b.onclick=()=>seek(e.tick/HZ);
   }
   line('small','Change in mean gap, in beach cells. Tap a carry to see its landing.','muted');
  }
  const ask=line('div','','coachAsk');
  const avatar=line('img','','',ask);avatar.src='assets/thinking.png';avatar.alt='Thomas';
  line('strong',m.question,'',ask);
  if(!demo){
   if(!answer||answer.corrected||answer.skipped||answer.declined){
    line('p',answer?.corrected?'The player corrected the observation.':'No career preference has been confirmed.','measured');
    if(answer?.corrected)line('p',answer.text,'sampleReply');
    return;
   }
   line('p',answer.text,'sampleReply');
   if(answer.bridge)line('p',answer.bridge,'bridgeQuestion');
   if(answer.followUp)line('p',answer.followUp,'sampleReply');
   const kept=confirmed(m,answer);
   if(kept)outcome(kept,false,body);
   else line('p','No career preference has been confirmed.','measured');
   return;
  }
  line('p','Simulated recording · Try different example answers','demoFlag');
  const chips=line('div','','demoChoices'),detail=line('div','','caseDetail');
  detail.setAttribute('aria-live','polite');
  function outcome(item,sample,parent){
   const result=line('div','','caseOutcome',parent);
   line('strong',sample?'If the player confirms':'Kept in Explore','',result);
   line('p',item.criterion,'criterion',result);
   line('strong','Ask a future teammate','',result);
   line('p','“'+item.question+'”','interview',result);
  }
  const reasons=m.chips.slice(0,-2);
  function choose(chip){
   [...chips.children].forEach((button,i)=>button.setAttribute('aria-pressed',String(reasons[i]===chip)));
   detail.replaceChildren();
   const path=careerPath(m.kind,chip);
   if(path?.beachOnly){
    line('p',path.reflection,'bridgeQuestion',detail);
    line('p','Nothing goes into Explore. We can leave this on the beach.','measured',detail);
   }else{
    line('p',m.followUps[chip][1],'bridgeQuestion',detail);
    if(path){
     line('p','“'+path.example+'”','sampleReply',detail);
     outcome(path.options[0],true,detail);
    }else line('p','Thomas needs a work example and an explicit choice before using this in Explore.','measured',detail);
   }
  }
  for(const chip of reasons)line('button',chip,'',chips).onclick=()=>choose(chip);
  choose(reasons[0]);
  const link=line('a','Try this conversation with Thomas →','openDebrief');
  link.href='./?session='+encodeURIComponent(name)+'&moment='+encodeURIComponent(m.id);
 }
 select.onchange=()=>{const m=shown[+select.value];render();seek((m.facts.to??m.facts.tick??m.to)/HZ)};
 render();
 return first;
}
