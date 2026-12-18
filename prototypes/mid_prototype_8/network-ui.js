import {models,infer,conditional} from './network.js';
import {HZ} from './config.js';

const pct=x=>Number((100*x).toFixed(1))+'%';
const number=n=>n==null?'—':Number(n.toFixed(1));
const plural=(n,word)=>n+' '+word+(n===1?'':'s');
const names={coral:'Coral',yellow:'Yellow',teal:'Teal'};
export function crabRows(f){
 return Object.entries({coral:'#eb6243',teal:'#158174',yellow:'#eda323'}).map(([id,color])=>{
  const room=f.rooms.findIndex(g=>g.includes(id)),z=f.crabZ[id];
  const place=z==null?'Off sand':room<0?'Outside':'Room '+(room+1)+(f.rooms[room].length>1?' · shared':' · alone');
  return '<div class="crabRow"><strong><i style="--shell:'+color+'"></i>'+names[id]+'</strong><span>'+place+'</span><span>'+(z==null?'—':z+' cells inland')+'</span></div>';
 }).join('');
}
function describe(f,key){
 const last=f.carry;
 const shift=n=>n==null?'—':(n>0?'+':'')+number(n)+' cells';
 if(key==='rooms')return [
  f.inside+' inside · '+plural(f.rooms.length,'room'),
  f.pattern?number(f.closest)+'–'+number(f.farthest)+' cells':'Missing a crab',
  last?names[last.crab]+' · '+shift(last.gapChange):'No lift yet'
 ];
 if(key==='walls')return [
  f.share==null?'No crest':pct(f.share)+' in largest',
  plural(f.rooms.length,'occupied room')+' · '+f.empty+' empty',
  f.opportunities?plural(f.joined,'join'):'No comparison'
 ];
 return [
  f.shore==null?'No sand':f.shore+' cells inland',
  f.crabMean==null?'Missing a crab':number(f.crabMean)+' cells inland',
  last?names[last.crab]+' · '+shift(last.dz):'No lift yet'
 ];
}
const cutoffs={
 rooms:'Close means all pairs are within 20 cells. Spread means every pair is at least 20 cells apart. A carry must move a crab at least six cells. The first complete layout seen across three consecutive calm seconds sets the initial view.',
 walls:'Sparse means fewer than 20 crest cells. A continuous bank holds at least 85% of all crest cells. The join count is cumulative. A broken wall can still show an earlier join.',
 coast:'The shore band spans 0–53 cells, the middle 54–106, and the back 107–160. The sand centre uses cells above 0.08. A higher number is farther inland.'
};
function observation(key,f){
 if(key==='rooms'){
  if(!f.pattern)return 'One or more crabs are off the sand. The room and spacing observations are unavailable.';
  const fact={shared:'All three share a room.',separate:'Each crab is in its own room.',mixed:'Two share a room. The third has its own.',partial:f.inside+' of the three are inside.',open:'All three are outside.'}[f.pattern];
  return fact+' The average gap is '+number(f.meanGap)+' cells. '+(f.disturbance?'During a '+f.disturbance+', room use and spacing are excluded.':f.farthest<=20?'All three are within 20 cells of one another.':'The farthest pair is '+number(f.farthest)+' cells apart.');
 }
 if(key==='walls')return plural(f.parts,'connected piece')+' of wall at this second. '+(f.wallCells?plural(f.wallCells,'cell')+' can block a crab. ':'')+plural(f.joined,'join')+' observed so far.';
 return f.shore==null?'There is no sand to locate yet.':(f.front==null?'There is no high wall yet.':'The closest wall is '+f.front+' cells from the resting shoreline.')+' The sand centre is '+f.shore+' cells inland on a 160-cell beach.';
}
function tables(m,r){
 const table=(head,rows)=>'<div class="netScroll"><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const tab=(index,rows)=>table(['Hypothesis',...m.states[index]],m.labels.map((h,i)=>[h,...rows[i].map(pct)]));
 return '<p>Each hypothesis starts at ⅓. Arrows show what a hypothesis predicts. Evidence updates the weights in reverse. Multiply the prior by the likelihood of the included observations and divide by the sum across hypotheses.</p>'+
 table(['Hypothesis','Prior','Likelihood','Posterior'],m.labels.map((h,i)=>[h,'⅓',r.likelihood[i].toFixed(5),pct(r.posterior[i])]))+
 '<p>Assumed probabilities for '+m.nodes[0].toLowerCase()+' by hypothesis</p>'+tab(0,m.primary)+
 '<p>'+m.nodes[1]+' also depends on '+m.nodes[0].toLowerCase()+'. When the first node is hidden, the model sums over all its possible states. This avoids counting related observations as independent.</p>'+
 m.states[0].map((state,a)=>'<details><summary>Given “'+state+'”</summary>'+tab(1,m.labels.map((_,h)=>m.states[1].map((_,b)=>conditional(m,h,a,b))))+'</details>').join('')+
 '<p>Assumed probabilities for '+m.nodes[2].toLowerCase()+' by hypothesis</p>'+tab(2,m.action);
}
export function networkUI(root,key='rooms'){
 if(!Object.hasOwn(models,key))key='rooms';
 let frame,enabled=[true,true,true],why=true,math=false;
 root.classList.add('bayes');
 function render(){
  const m=models[key],e=frame.evidence[key],r=infer(key,e,enabled),values=describe(frame,key);
  const previous=root.querySelector('details');
  if(previous){why=previous.open;math=root.querySelector('.formula').open}
  const edge=(index,d)=>'<path class="'+(r.evidence[index]==null?'off':'')+'" d="'+d+'" marker-end="url(#tip)"/>';
  root.innerHTML=`<div class="netTop"><h2>Bayesian network</h2><span>Experimental · hand-set probabilities</span></div>
   <div class="netTabs" role="group" aria-label="Question">${Object.keys(models).map(k=>'<button type="button" data-model="'+k+'" aria-pressed="'+(k===key)+'">'+models[k].title+'</button>').join('')}</div>
   <p class="readout"><b>${frame.tick/HZ}s</b> · ${observation(key,frame)}</p>
   <div class="map">
   <div class="hypothesis" aria-live="polite">
    <h3>${m.question}</h3>
    ${m.labels.map((v,i)=>'<div class="prob">'+v+'<span><i style="width:'+pct(r.posterior[i])+'"></i></span><strong>'+pct(r.posterior[i])+'</strong></div>').join('')}
   </div>
   <svg class="netLinks" viewBox="0 0 600 40" preserveAspectRatio="none" aria-hidden="true">
    <defs><marker id="tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><polygon points="0,0 10,5 0,10" fill="#337553"/></marker></defs>
    ${edge(0,'M226 0 V8 Q226 16 218 16 H100 Q92 16 92 24 V37')}${edge(1,'M300 0 V37')}${edge(2,'M374 0 V8 Q374 16 382 16 H500 Q508 16 508 24 V37')}
   </svg>
   <div class="netNodes">${m.nodes.map((node,i)=>`<label><b><input type="checkbox" data-evidence="${i}" aria-label="Use ${node}" ${e[i]==null?'disabled':enabled[i]?'checked':''}>${node}</b>
    <strong>${e[i]==null?'Unknown':m.states[i][e[i]]}</strong><small>${values[i]}</small></label>`).join('')}</div>
   <div class="netFooter"><span>${r.observed?r.observed+' of 3 observations in use':'Prior only · no evidence in use'} · white line = ⅓ prior</span><button type="button" data-reset>Reset</button></div>
   </div>
   <p class="netNote">Toggle observations to see what changes. These weights compare possible builds under the model’s assumptions. Only the player can explain their motives.</p>
   <details ${why?'open':''}><summary>What counts and why?</summary>
    ${m.nodes.map((node,i)=>'<p><strong>'+node+'.</strong> '+m.why[i]+'</p>').join('')}
    <p>${cutoffs[key]}</p><p>Sand evidence needs a continuous half-second pour and either 40 units of sand or an occupied room for room use. Forced drops are excluded. Idle movement alone leaves the weights unchanged.</p>
   </details>
   <details class="formula" ${math?'open':''}><summary>Prior, conditional tables and calculation</summary>${tables(m,r)}</details>
   <p class="follow">${r.observed?'“'+m.questionForPlayer+'”':'No evidence selected. The three hypotheses have equal weight.'}</p>`;
 }
 root.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.model)key=b.dataset.model;
  else if(!b.hasAttribute('data-reset'))return;
  enabled=[true,true,true];render();
  root.querySelector(b.dataset.model?'[data-model="'+key+'"]':'[data-reset]').focus({preventScroll:true});
 };
 root.onchange=e=>{
  if(!e.target.hasAttribute('data-evidence'))return;
  const i=e.target.dataset.evidence;enabled[i]=e.target.checked;render();
  root.querySelector('[data-evidence="'+i+'"]').focus({preventScroll:true});
 };
 return f=>{if(f){frame=f;render()}};
}
