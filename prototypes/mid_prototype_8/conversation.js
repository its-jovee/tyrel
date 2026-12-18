import {optionsFor,proposal,keptFor} from './career.js';
export function conversation({tutorial,playAgain,watch,film,save,pilot}){
 const root=document.querySelector('#thread'),head=document.querySelector('#head');
 const $=selector=>root.querySelector(selector);
 let current,showing,history;
 function button(label,id,cls=''){
  return '<button type="button" data-action="'+id+'" class="'+cls+'">'+label+'</button>';
 }
 function show(html,cls='threadBody'){
  document.querySelector('#field').hidden=true;
  document.querySelector('#voice').hidden=true;
  root.innerHTML='<div class="'+cls+'">'+html+'</div>';
  root.hidden=false;root.scrollTop=0;
  $('.speaker')?.prepend(head);
 }
 function speaker(line){return '<div class="speaker"><div><strong>Thomas</strong><h2>'+line+'</h2></div></div>'}
 function entrance(){
  show(`<div class="earlier"><div class="stamp">Earlier in Explore</div>
   <p>Sometimes it’s easier to talk about a real moment than to answer a big question.</p>
   <p class="mine">What do you mean?</p></div>
   ${speaker('Want to try something with me? Let’s build on a beach, then look back at one moment together.')}
   <section class="fork"><h2>Where next?</h2>
   <button class="invitation" data-action="beach"><canvas id="postcard" aria-label="Three hermit crabs by the sea"></canvas>
   <span><b>A home for the crabs</b><small>Take me to the beach · About 90 seconds</small></span><i>→</i></button>
   ${button('Keep talking <span>→</span>','explore','branch')}${button('See roles <span>→</span>','roles','branch')}</section>
   ${button('I’ll stay on my line for now','line','quiet')}`,'threadBody intro');
 }
 function log(action,data={}){
  if(current)current.transcript.push({id:showing.id,action,...data});
 }
 function cold(record){
  const question='How do you deal with setbacks?';
  show(speaker(question)+'<form><textarea id="thought" placeholder="In your own words" rows="4" maxlength="600" required></textarea><div class="choices"><button type="submit">Send reply</button><button type="button" id="pass">Leave it aside</button></div></form>');
  function next(text){
   record.cold={question,text,skipped:!text};
   record.transcript.push({action:'cold',...record.cold});result(record);
  }
  $('#pass').onclick=()=>next('');
  $('form').onsubmit=e=>{e.preventDefault();next($('#thought').value.trim())};
 }
 function result(record,moment=record.chosen[0],opening=true){
  current=record;showing=moment;
  if(opening)log('opened');
  const m=moment,others=record.chosen.filter(b=>b!==m);
  show(`${speaker('Can I show you something I noticed?')}
   <button class="clip" data-action="moment" aria-label="Replay this part"><canvas id="clip"></canvas><span class="clipfoot"><span>▶ Replay this part</span><span>3×</span></span></button>
   <p class="observation">${m.line}</p><h2>${m.question}</h2><div id="answers"></div>
   <div class="more"><h3>Other things I noticed</h3>${others.map(b=>button(b.line+'<span>Ask me about this →</span>',b.id,'rowMoment')).join('')}</div>
   <div class="more"><h3>Want to pick this up in Explore?</h3>
   <div class="choices">${button('Pick this up in Explore →','explore')}${button('Watch it all','film')}${button('Play again','again')}</div></div>
   ${pilot?'<details><summary>Save for the pilot</summary><p>This includes gestures, timing, settings and your words. Only save if you agree to share them.</p>'+button('I agree · Save JSON','save')+'</details>':''}`);
  const earlier=record.dialogue?.filter(e=>e.by==='player');
  if(earlier?.length){
   const memory=document.createElement('details');
   memory.innerHTML='<summary>Our chat on the beach</summary>';
   for(const e of record.dialogue){
    const line=document.createElement('p');if(e.by==='player')line.className='mine';
    line.textContent=e.text;memory.append(line);
   }
   $('.more').before(memory);
  }
  answers();
  watch(m,$('#clip'));
 }
 function answers(){
  const target=$('#answers'),a=current.answers[showing.id];
  if(!a){
   target.innerHTML='<div class="choices">'+showing.chips.map((s,i)=>button(s,'chip'+i,s==='Leave it aside'?'quiet':'')).join('')+button('That’s not quite right','correct','quiet')+'</div>';return;
  }
  if(a.corrected){
   target.innerHTML='<p class="mine"></p><p>Thanks for correcting me. I’ll leave that question here.</p>';
   target.firstChild.textContent=a.text;return;
  }
  if(a.skipped){target.innerHTML='<p>Of course. We can leave it here.</p>';return}
  target.innerHTML='<p class="mine"></p><p></p><p></p><div class="choices"></div>';
  target.children[0].textContent=a.text;
  target.children[1].textContent=a.reflection;target.children[2].textContent=a.bridge;
  if(!a.bridge&&!a.followUp){target.lastChild.remove();target.lastChild.remove();return}
  if(a.followUp||a.declined){
   target.lastChild.className=a.followUp?'mine':'';
   target.lastChild.textContent=a.followUp||'Of course. We can leave it here.';
   if(a.followUp&&!a.declined)workCheck(target,a);
  }else target.lastChild.innerHTML=button('Reply','reply')+button('Leave it aside','decline');
 }
 function workCheck(target,a){
  const choices=optionsFor(showing,a);
  if(!a.dismissed&&!choices.length)return;
  const slot=document.createElement('div');slot.className='workCheck';target.append(slot);
  const item=proposal(showing,a,a.workKey);
  if(a.dismissed){slot.textContent='I’ll leave that out of Explore.';return}
  if(!item){
   slot.innerHTML='<p>What, if anything, would you want to check before joining another team?</p><div class="choices">'+
    choices.map(q=>button(q.label,'work-'+q.key)).join('')+button('Neither of these','dismiss-work','quiet')+'</div>';
   if(choices.length!==2)slot.querySelector('[data-action=dismiss-work]').textContent='None of these';
   return;
  }
  slot.innerHTML='<strong>'+(a.kept?'In Explore for this session':'Would you put it this way?')+'</strong><p class="criterion"></p><p>One question for a future teammate</p><p class="interview"></p><div class="choices">'+
   (a.kept?button('Open Explore','explore')+button('Remove','remove-work','quiet'):
    button('Yes, use in Explore','keep-work')+button('Change it','remove-work')+button('Leave it here','dismiss-work','quiet'))+'</div>';
  slot.querySelector('.criterion').textContent=item.criterion;
  slot.querySelector('.interview').textContent='“'+item.question+'”';
 }
 function setWork(action){
  const a=current.answers[showing.id];
  if(!a?.followUp)return;
  if(action.startsWith('work-')){
   const item=proposal(showing,a,action.slice(5));if(!item)return;
   a.workKey=item.key;a.kept=false;log('considered',{key:item.key});
  }else if(action==='keep-work'){
   const item=proposal(showing,a,a.workKey);if(!item)return;
   a.kept=true;log('confirmed_work_check',item);
  }else{
   log(action==='remove-work'?'removed_work_check':'declined_work_check',{key:a.workKey??null});
   delete a.workKey;delete a.kept;a.dismissed=action==='dismiss-work';
  }
  answers();$('.workCheck')?.scrollIntoView({block:'nearest'});
 }
 function respond(chip,text=chip){
  const [reflection,bridge]=showing.followUps[chip],skipped=chip==='Leave it aside';
  const answer={id:showing.id,question:showing.question,chip,text,reflection,bridge,skipped};
  current.answers[showing.id]=answer;log(skipped?'skipped':'answered',{chip,text});
  answers();$('#answers').scrollIntoView({block:'nearest'});
 }
 function edit(mode){
  const target=$('#answers');
  if(mode==='reply')target.lastChild.remove();else target.replaceChildren();
  const label=mode==='correct'?'What did I get wrong?':'Your reply';
  const cancel=mode==='correct'?button('Back','cancel'):button('Leave it aside',mode==='reply'?'decline':mode==='explore'?'back':'skip');
  target.insertAdjacentHTML('beforeend','<form><label for="thought">'+label+'</label><textarea id="thought" placeholder="Tell Thomas in your own words" maxlength="600" rows="3" required></textarea><div class="choices"><button type="submit">Send reply</button>'+cancel+'</div></form>');
  $('#thought').focus();
  $('form').onsubmit=e=>{
   e.preventDefault();const text=$('#thought').value.trim();if(!text)return;
   if(mode==='reply'){current.answers[showing.id].followUp=text;log('follow_up',{text});answers();$('.workCheck')?.scrollIntoView({block:'nearest'})}
   if(mode==='answer')respond('Something else',text);
   if(mode==='correct'){
    const {id,question,line}=showing;
    current.answers[id]={id,question,line,text,corrected:true};
    log('corrected',{line,text});answers();
   }
   if(mode==='explore'){
    log('explore_reply',{text});target.innerHTML='<p class="mine"></p><p>Thanks for sharing that with me.</p>';
    target.firstChild.textContent=text;
   }
  };
 }
 root.onclick=e=>{
  const action=e.target.closest('[data-action]')?.dataset.action;
  if(!action)return;
  if(action.startsWith('work-')||['keep-work','remove-work','dismiss-work'].includes(action)){setWork(action);return}
  if(action==='beach')tutorial();
  if(action==='again'){current=null;playAgain()}
  if(action==='save')save();
  if(action==='moment'){log('replayed');watch(showing,$('#clip'))}
  if(action==='film')film();
  if(action==='reply')edit('reply');
  if(action==='correct')edit('correct');
  if(action==='cancel')answers();
  if(action==='decline'){current.answers[showing.id].declined=true;log('declined_bridge');answers()}
  if(action==='skip')respond('Leave it aside');
  if(action.startsWith('chip')){
   const chip=showing.chips[+action.slice(4)];
   if(chip==='Something else')edit('answer');else respond(chip);
  }
  if(action==='line'){
   history=false;show(speaker('Let’s leave it here for now. We can pick this up whenever you like.')+button('Back to Thomas','back','back'));
  }
  if(action==='roles'){
   history=false;show(speaker('What would you like to do more of in your next role?')+'<div id="answers"></div>'+button('Back to Thomas','back','back'));edit('explore');
  }
  if(action==='explore'){
   log('explore');history=!!current;
   const checks=current?keptFor(current):[],a=current?.answers[showing.id];
   const question=checks.length?'Here’s what you wanted to check. What answer would make you excited to join?':
    a?.followUp&&!a.dismissed?'What would you like to explore about that experience?':'What’s one thing you’d like to change about how you work today?';
   show(speaker(question)+'<div id="checks"></div><div id="answers"></div>'+button('Back to Thomas','back','back'));
   for(const check of checks){
    const part=document.createElement('section');part.className='workCheck';
    part.innerHTML='<strong></strong><p></p><p class="interview"></p>';
    part.children[0].textContent=check.label;part.children[1].textContent=check.criterion;
    part.children[2].textContent='“'+check.question+'”';$('#checks').append(part);
   }
   edit('explore');
  }
  if(action==='back'){if(history)result(current,showing,false);else playAgain()}
  const other=current?.chosen.find(c=>c.id===action);
  if(other)result(current,other);
 };
 return {entrance,result,cold,resume:()=>result(current,showing,false),reset:()=>{current=null;showing=null}};
}
