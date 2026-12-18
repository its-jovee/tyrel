import {HZ} from './config.js';
import {inferPlayer,playReader,lenses,likelihoods,transfer,prior} from './player-model.js';

const percent=n=>(100*n).toFixed(1)+'%';
const stamp=t=>+(t/HZ).toFixed(1)+'s';
const cueNames={meal:'Food run',tide:'Tide',carry:'Carry',layout:'Enclosure',wave:'After wave',opening:'Opening',repair:'New focus',continuity:'Same focus',rescue:'Rescue',exit:'Departure',door:'Door'};
function math(m,link){
 const cols=['First','Second','Varies'];
 const table=(names,rows)=>'<div class="scroll"><table><thead><tr><th></th>'+cols.map(k=>'<th>'+k+'</th>').join('')+'</tr></thead><tbody>'+rows.map((row,i)=>'<tr><th>'+names[i]+'</th>'+row.map(n=>'<td>'+percent(n)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const cues=({meal:['meal'],tide:['tide'],carry:['carry','layout'],wave:['opening','wave','rescue'],repair:['repair','continuity'],exit:['exit','door']})[m.cue];
 return '<p>'+m.rule+'</p><p>Work preference → strategy this round → choices. Read the arrows backwards to update the model. Each work hypothesis starts at ⅓. The three strategy columns below are in the same order as the chart.</p>'+
  '<b>Strategy given a work preference</b>'+table(['First','Second','No lean'],link?transfer:transfer.map(()=>prior))+
  '<b>Chance of a choice in the first direction</b>'+table(cues.map(k=>cueNames[k]),cues.map(k=>likelihoods[k]))+
  '<p>For each strategy, multiply the probabilities of the choices so far. For the second direction use 1 − p. Average those products under each row of the first table, multiply by the prior, then normalise. All choices share one strategy per topic. The six topics are estimated separately.</p>'+
  '<p>These probabilities are hand-set for illustration. The link to work has never been measured. No player profile, job ranking or chat reply enters the calculation.</p>';
}
function history(m,rows,r,disabled){
 return rows.map(e=>{
  const s=r.steps.find(s=>s.id===e.id),side=e.side;
  const change=s?percent(s.before[side])+' → '+percent(s.work[side]):'Excluded';
  return '<label class="decision"><input type="checkbox" data-choice="'+e.id+'" '+(disabled.has(e.id)?'':'checked')+'><span class="decisionTime">'+stamp(e.tick)+'</span><span>'+e.text+'</span><span class="change" title="'+m.work[side]+'">'+change+'</span></label>';
 }).reverse().join('');
}
function branches(rows,disabled){
 const slice=rows.slice(-3),n=slice.length;
 if(!n)return '';
 return '<svg class="branches" viewBox="0 0 600 27" preserveAspectRatio="none" aria-hidden="true">'+slice.map((e,i)=>{
  const x=600*(i+.5)/n;
  return '<path class="'+(disabled.has(e.id)?'off':'')+'" d="M'+x+' 27 V21 Q'+x+' 14 '+(x+(300-x)*.1)+' 14 H'+(300+(x-300)*.1)+' Q300 14 300 8 V1"/>';
 }).join('')+'</svg><div class="choiceNodes">'+slice.map(e=>'<button type="button" data-action-id="'+e.id+'" aria-pressed="'+(!disabled.has(e.id))+'" title="'+e.text+'"><span>'+stamp(e.tick)+' · '+cueNames[e.cue]+'</span><b>'+({meal:['Cleared the way','Direct help'],tide:['Early bank','Caught in motion'],carry:['Farther apart','Closer together'],layout:['Separate rooms','Shared room'],opening:['Crab first','Sand first'],wave:['Crab first','Sand first'],rescue:['Lifted out','Dug a drain'],repair:['Back to gap','Elsewhere'],continuity:['Back to gap','Elsewhere'],exit:['Seaward','Inland'],door:['Opened room','Added wall']})[e.cue][e.side]+'</b></button>').join('')+'</div>';
}
function meter(m,r){
 return m.work.map((name,i)=>'<div class="workRow" data-lead="'+(r.lead===i)+'"><span>'+name+'</span><span class="workBar"><i style="width:'+percent(r.work[i])+'"></i></span><strong>'+percent(r.work[i])+'</strong></div>').join('');
}
function trajectory(m,r,rows){
 if(!rows.length)return '<p>Each new choice will add a point to the chart.</p>';
 const labels=['Prior',...rows.map(e=>stamp(e.tick))];
 const points=[prior,...r.steps.map(s=>s.work)];
 const x=i=>30+348*i/rows.length,y=v=>97-v*123;
 const line=k=>'<path d="'+points.map((p,i)=>(i?'L':'M')+x(i)+' '+y(p[k])).join(' ')+'"/>'+
  points.map((p,i)=>'<circle cx="'+x(i)+'" cy="'+y(p[k])+'" r="3.3"><title>'+labels[i]+' · '+m.work[k]+' · '+percent(p[k])+'</title></circle>').join('');
 return '<div class="trackTitle">Work hypotheses by choice</div><svg viewBox="0 0 408 119" role="img" aria-label="Changes in work hypotheses, in order of play">'+
  labels.map((label,i)=>'<path d="M'+x(i)+' 9 V99" stroke="#d7e6da"/><text x="'+x(i)+'" y="114" text-anchor="middle">'+(labels.length<=8||i%2===0||i===rows.length?label:'')+'</text>').join('')+
  [2,1,0].map(k=>'<g class="path'+k+'">'+line(k)+'</g>').join('')+'</svg>'+
  m.work.map((v,k)=>'<div class="trackKey path'+k+'">'+v+'<b>'+percent(r.work[k])+'</b></div>').join('');
}
export function playerUI(root,initial,plot){
 root.classList.add('playerNet');
 let reader,stream,available=[],key=Object.hasOwn(lenses,initial)?initial:'ownership',link=true,follow=!Object.hasOwn(lenses,initial);
 const disabled=new Set();
 function render(){
  const open=root.querySelector('.playMath')?.open;
  const m=lenses[key],rows=available.filter(e=>e.key===key);
  const used=rows.filter(e=>!disabled.has(e.id));
  const r=inferPlayer(key,used,link),n=used.length,last=used.at(-1);
  if(plot)plot.innerHTML=trajectory(m,r,used);
  const step=r.steps.at(-1),predictedSide=r.next>=.5?0:1;
  const delta=step?100*(step.work[last.side]-step.before[last.side]):0;
  const hint=last?last.text:'Waiting for a choice. '+({
   ownership:'Move a crab closer to the others or farther away.',
   priority:'Start a steady pour, tap a crab or pick one up.',
   recovery:'After a wave or the runner damages sand, watch where the next stroke lands.',
   food:'Dig a way through a blocked route or drag a berry to a friend. Watch for a completed delivery.',
   timing:'Draw a bank before the wave, or catch a shell as the current pulls it away.',
   feedback:'Watch what happens when Teal asks for an exit or a crab heads for the sea.'
  })[key];
  const active=root.contains(document.activeElement)?document.activeElement:null;
  const oldFocus=active?.getAttributeNames().find(a=>a.startsWith('data-'));
  const oldBars=[...root.querySelectorAll('.workBar i')].map(el=>el.style.width);
  const sameKey=root.dataset.key===key;
  root.dataset.key=key;
  root.innerHTML=`<div class="playerTop"><span>Bayesian network · gameplay only</span>
   <button data-follow aria-pressed="${follow}">${follow?'Following play':'Follow play'}</button></div>
   <div class="lenses" role="group" aria-label="Player hypotheses">${Object.entries(lenses).map(([k,l])=>`<button data-lens="${k}" aria-pressed="${k===key}">${l.name}<span>${available.filter(e=>e.key===k&&!disabled.has(e.id)).length}</span></button>`).join('')}</div>
   <div class="inference">
    <div class="workNode">
     <div class="nodeCaption">Work hypothesis <span>Unvalidated · ⅓ prior</span></div>
     <h3>${m.title}</h3>${meter(m,r)}
    </div>
    <div class="connection ${link?'':'broken'}"><i></i><label><input type="checkbox" data-transfer ${link?'checked':''}>Assume a link to work</label></div>
    <div class="roundNode">
     <div class="nodeCaption">Strategy this round <span>${n} ${n===1?'choice':'choices'}</span></div>
     <div class="roundBar">${r.play.map(v=>'<i style="width:'+percent(v)+'"></i>').join('')}</div>
     <div class="roundKey">${[...m.play,'Varies'].map((v,i)=>'<span>'+v+' <b>'+percent(r.play[i])+'</b></span>').join('')}</div>
    </div>
    ${branches(rows,disabled)}
    <div class="latestChoice" role="status"><b>${last?stamp(last.tick):rows.length?'All excluded':'Prior only'}</b><span>${!n&&rows.length?'Enable a choice to see how it changes the model.':hint}</span>${last&&link?'<strong title="Change in weight for '+m.work[last.side]+'">'+(delta>=0?'+':'')+delta.toFixed(1)+' pts</strong>':''}</div>
   </div>
   <div class="reading">
    ${n?'<p><b>Next test</b> · '+percent(predictedSide===0?r.next:1-r.next)+' chance '+m.predict[predictedSide]+', if there is one.</p>':''}
    <p><b>Career angle</b> · ${!link?'The work hypotheses stay equal when the link is off.':r.lead==null?'No clear direction yet.':n===1?'One observation so far. Look for a repeat or a reversal.':m.use[r.lead]}</p>
    ${n?'<p><b>Another explanation</b> · '+m.other+'</p>':''}
   </div>
   ${rows.length?`<div class="playLog"><div class="logTop"><b>Choices so far</b><button data-restore>Use all</button></div><small>Toggle any choice. The change is for the hypothesis it supports.</small>${history(m,rows,r,disabled)}</div>`:''}
   <details class="playMath" ${open?'open':''}><summary>Evidence rules and probability tables</summary>${math(m,link)}</details>`;
  if(sameKey&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   root.querySelectorAll('.workBar i').forEach((el,i)=>{
    if(oldBars[i]&&oldBars[i]!==el.style.width)el.animate([{width:oldBars[i]},{width:el.style.width}],{duration:350,easing:'ease-out'});
   });
  }
  if(oldFocus)root.querySelector('['+oldFocus+'="'+active.getAttribute(oldFocus)+'"]')?.focus({preventScroll:true});
 }
 function toggle(id){
  if(disabled.has(id))disabled.delete(id);else disabled.add(id);
  follow=false;render();
 }
 root.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.actionId)return toggle(b.dataset.actionId);
  if(b.dataset.lens){key=b.dataset.lens;follow=false}
  else if(b.hasAttribute('data-follow')){follow=!follow;if(follow)key=available.at(-1)?.key||'ownership'}
  else if(b.hasAttribute('data-restore'))disabled.clear();
  else return;
  render();
 };
 root.onchange=e=>{
  if(e.target.hasAttribute('data-transfer')){link=e.target.checked;render()}
  else if(e.target.dataset.choice)toggle(e.target.dataset.choice);
 };
 return (events,t)=>{
  const reset=events!==stream;
  if(reset){reader=playReader();stream=events;disabled.clear()}
  const choices=reader.advance(events,t);
  let end=choices.length;
  while(end&&choices[end-1].tick>t)end--;
  if(!reset&&available.length===end)return;
  available=choices.slice(0,end);
  if(follow)key=available.at(-1)?.key||'ownership';
  render();
 };
}
