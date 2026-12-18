import {C,at,HZ} from './config.js';

const help=[
 ['Their likes?','Coral wants a quiet sea view. Teal hates closed rooms. Yellow brings them berries.'],
 ['Guiding?','Pour just behind it. It’ll scuttle away from the falling sand.'],
 ['Berries?','Follow the dots. Dig a gap for Yellow, or drag a berry straight to Coral or Teal.'],
 ['Walls?','See that pale crest? Crabs can’t climb it. Dig through it to make a door.'],
 ['Currents?','Draw a bank across its path or grab the shell and drag it up to dry sand.'],
 ['Floods?','Lift the crab out, or switch to Dig and cut all the way through the wall.']
];
const prompts=[
 [5.8,'What would help?',[
  ['Pouring','A slow stroke builds higher. Go over a low spot again to raise it.'],
  ['Moving them','Drag a shell, or pour just behind a crab to guide it.'],
  ['Berries?','Drag a berry to a friend, or tap a friend while Yellow carries it.']
 ]],
 [26,'Want a hint?',help.slice(0,2)],
 [54,'What caught your eye?',[
  ['The water','I keep watching the little streams curl around the sand.'],
  ['The crabs','They really do have minds of their own.'],
  ['The walls','You can cut a doorway with Dig.']
 ]]
];
export function chatter(portrait,observe=false){
 const box=document.querySelector('#voice'),avatar=box.querySelector('.avatar'),say=document.querySelector('#say');
 const replies=document.querySelector('#suggestions'),ask=document.querySelector('#ask');
 let until=0,last=-1,game,mood,busy=false,seen;
 function speak(text,face='happy',seconds=3.3,options=[],prompt=false){
  box.hidden=false;if(portrait.parentElement!==avatar)avatar.prepend(portrait);mood=face;
  say.textContent=text;replies.replaceChildren();
  until=game.tick+at(seconds);busy=prompt;
  ask.setAttribute('aria-expanded',String(busy));
  game.dialogue.push({tick:game.tick,by:'Thomas',text});
  for(const [label,line] of options){
   const b=document.createElement('button');
   b.textContent=label;
   b.onclick=()=>{
    game.dialogue.push({tick:game.tick,by:'player',text:label,question:text});
    speak(line,'grin',4.2,[],true);
   };
   replies.append(b);
  }
 }
 function clear(){
  replies.replaceChildren();mood=null;busy=false;until=0;ask.setAttribute('aria-expanded','false');
 }
 ask.onclick=()=>{
  if(busy&&replies.children.length){speak('I’ll keep an eye on the waves.','wink',2);return}
  speak('What would you like to know?','thinking',9,help,true);
 };
 function reset(s){
  game=s;last=-1;until=0;seen=new Set();clear();
 }
 function update(){
  const t=game.tick;
  if(t===last)return;
  if(until&&t>=until)clear();
  const events=game.events;
  for(let j=events.length-1;j>=0&&events[j].tick===t;j--){
   const e=events[j],id=e.crab;
   if(e.type==='wave_test'){
    speak('The stripes show where the next wave could reach. A second pass raises a thin bank.','thinking',3,[],true);
    last=t;return;
   }
   if(e.type==='current_start'&&e.pair){
    speak('Two crabs are being pulled out! You can catch them with sand or drag them back.','surprised',2.2,[],true);
    last=t;return;
   }
   if(e.type==='current_start'&&e.rip){
    speak('The current’s pulling the '+id+' one out! Drag it back or pour a bank across its path.','surprised',2.3,[],true);
    last=t;return;
   }
   if(e.type==='current_offshore'&&game.crabs.filter(c=>c.state==='drifting').length===2){
    speak('Two shells in the water. The bubbles show how long each has left.','surprised',5,[],true);
    last=t;return;
   }
   if(e.type==='current_offshore'){
    speak('Grab the '+id+' shell before those bubbles run out. Drag it onto dry sand!','surprised',C.current.rescue,[],true);
    last=t;return;
   }
   if(e.type==='current_lost'||e.type==='current_drop'||e.type==='current_stop'&&e.rip){
    const line=e.type==='current_lost'?'The current carried the '+id+' one out to sea.':
     e.type==='current_drop'?e.dry?'The '+id+' one’s back on dry sand.':'Try a little farther up the beach.':
     e.reason==='bank'?'That bank caught the '+id+' one.':'The '+id+' one found its footing.';
    const remaining=game.crabs.find(c=>c.state==='drifting'&&c.id!==id);
    speak(remaining?'The '+remaining.id+' one is still out there!':line,e.type==='current_lost'?'thinking':e.dry||e.reason==='bank'?'grin':'happy',2.5,[],true);
    last=t;return;
   }
   if(e.type==='room_flooded'){
    speak('Water’s trapped! Lift the '+id+' one or dig an opening.','surprised',C.breath,[],true);
    last=t;return;
   }
   if(e.type==='crab_rescued'||e.type==='crab_drowned'){
    speak(e.type==='crab_rescued'?'The '+id+' one can breathe again.':'The '+id+' one went under. The water couldn’t drain.','thinking',3.7,[],true);
    last=t;return;
   }
   if(busy||seen.has(e.type))continue;
   if(e.type==='berry_requests'&&e.trip===1){
    speak('One berry. They both want it. Drag it to a crab or let Yellow take it.','thinking',2.6);
    last=t;return;
   }
   if(e.type==='crab_thought'&&e.reason==='view'){
    speak('Coral wants a sea view. A bigger wave is on its way.','thinking',2.5);
    last=t;return;
   }
   if(e.type==='food_target'&&e.by==='tap'){
    speak('Yellow’s taking the berry to '+(id==='coral'||e.recipient==='coral'?'Coral.':'Teal.'),'grin',2);
    last=t;return;
   }
   const line={
    food_blocked:'Yellow can’t get through. You can dig a gap or carry the food across.',
    food_shared:e.by==='player'?'You brought the berry straight to '+(e.recipient==='teal'?'Teal.':'Coral.'):'Yellow shared a berry with '+(e.recipient==='teal'?'Teal.':'Coral.'),
    food_taken:'Tap Coral or Teal to call Yellow over with the berry.',
    coral_nook:'That spot is quiet, dry and close to the water. Coral’s settling in.',
    crab_tap:{coral:'Coral wants a quiet nook by the sea, away from the others.',teal:'Teal hates closed rooms. Leave a doorway to explore.',yellow:'Yellow brings berries back for the others.'}[id],
    crab_react:e.reason==='sand close'?'See it scoot? Try pouring just behind it.':null,
    crab_settle:'The '+id+' one tucked in for a nap.',
    room_closed:e.cause==='pour'?'That wall closes the room. Dig through the pale crest to open a door.':null,
    crab_sheltered:'The ridge kept the '+id+' one dry.',
    crab_retry:'There it goes again.',
    crab_gone:'The '+id+' one made it out to sea.'
   }[e.type];
   if(line&&(t>until-at(.7)||['food_blocked','food_shared','food_taken'].includes(e.type))){speak(line,'grin',3);seen.add(e.type);break}
  }
  if(!busy){
   if(!observe&&!game.food?.blocked)for(const [time,text,choices] of prompts)if(last<at(time)&&t>=at(time))speak(text,'thinking',4.5,choices);
   for(const [time,text] of C.lines)if(last<at(time)&&t>=at(time)){
    if(time===60&&!game.leaver)continue;
    speak(time===0?'Drag to build a bank. Yellow’s on berry duty. Tap me for help.':text,time===C.kid?'surprised':'happy',time===C.kid?2:3);
   }
  }
  if(!busy&&!until&&t%HZ===0&&t<at(74)){
   const [coral,teal,yellow]=game.crabs;
   const f=game.food;
   const line=game.crabs.every(c=>c.state==='gone')?'The beach is quiet. We can look back together at sunset.':
    teal.closed&&teal.state!=='gone'?'Teal’s looking for a way out. Dig through the pale part of a wall.':
    f&&!f.picked&&(yellow.state==='gone'||yellow.attempt)?'You can drag a berry to a hungry crab while Yellow’s away.':
    f&&!f.open&&f.blocked?'Yellow’s stuck. Try digging a way through the bank.':
    f&&!f.picked?'Pick up the berry yourself or leave it for Yellow.':
    f?.picked?'Yellow’s taking a berry to '+(f.to==='coral'?'Coral.':'Teal.'):
    coral.state!=='gone'&&!coral.attempt&&!coral.seaside?'Coral likes to be alone by the water. A little cove might work.':
    'Tap a shell to hear what that crab wants.';
   if(say.textContent!==line)speak(line,'thinking',4);
  }
  if(t===at(C.sunset)&&busy)speak('That’s sunset.','wink');
  last=t;
 }
 return {reset,update,clear,mood:()=>mood};
}
