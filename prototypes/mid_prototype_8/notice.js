import {C,HZ,at,cell,clamp,distance} from './config.js';
import {dilate} from './metrics.js';

// Patterns a player repeats without choosing to. Each one needs several
// instances, so a single flick or a lucky pour can’t produce it.
const K={first:6,busy:12,answer:5,already:2,after:8,back:.6,door:10,ebb:6,quiet:.07,most:.7,minimum:10};
const words=['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
const word=n=>words[n]??'more than twelve';
const cap=t=>t[0].toUpperCase()+t.slice(1);
const times=n=>n===1?'once':n===2?'twice':word(n)+' times';
// Only lines a crab says unprompted about its space. “Wait for me!” follows the player’s own pour.
const asks={coral:['want','space','shared'],teal:['want','closed','shared'],yellow:['want','closed']};

function touches(s){
 const place=(t,p)=>{
  const row=s.snapshots.findLast(r=>r.tick<=t)||s.snapshots[0];
  const c=row?.crabs.map(c=>({id:c.id,d:distance(c,p)})).sort((a,b)=>a.d-b.d)[0];
  return c&&c.d<=C.R_HOME?c.id:null;
 };
 return s.events.flatMap(e=>e.type==='pour'?[{tick:e.tick,type:'pour',crab:e.distance<=C.R_HOME?e.nearest:null,x:e.x,z:e.z,amount:e.amount}]:
  e.type==='dig'?[{tick:e.tick,type:'dig',crab:place(e.tick,e),x:e.x,z:e.z}]:
  e.type==='crab_pick'||e.type==='crab_tap'?[{tick:e.tick,type:e.type==='crab_tap'?'tap':'pick',crab:e.crab}]:[]);
}
const within=(acts,from,to)=>acts.filter(a=>a.tick>from&&a.tick<=to);
const busy=list=>list.filter(a=>a.type==='pour').length>=K.busy||list.some(a=>a.type==='pick'||a.type==='dig');

function firstAfter(s,acts,waves){
 const rows=waves.map(w=>{
  const list=within(acts,w.tick,w.tick+at(K.first)),first=list[0];
  if(!first||first.type==='pour'&&!busy(list))return null;
  // A first pour counts for a crab when the opening half second stays beside it.
  const opening=list.filter(a=>a.tick<first.tick+K.busy&&a.type==='pour');
  const crab=first.type==='pour'?opening.every(a=>a.crab===first.crab)?first.crab:null:first.crab;
  return {wave:w.wave,tick:first.tick,type:first.type,crab};
 }).filter(Boolean);
 const n=rows.length,total=waves.length;
 if(n<4)return [];
 const hands=rows.filter(r=>r.type==='pick'||r.type==='tap');
 const ids=['coral','teal','yellow'].map(id=>({id,rows:rows.filter(r=>r.crab===id&&r.type==='pour')})).sort((a,b)=>b.rows.length-a.rows.length);
 const sand=rows.filter(r=>r.type==='pour'&&!r.crab);
 const make=(variant,list,rate,line,question,answers,follow,crab=null)=>{
  const k=list.length,last=list.at(-1);
  return {kind:'first_after',variant,theme:'start',start:last.tick/HZ-3,end:last.tick/HZ+4,facts:{k,n,total,crab,waves:list.map(r=>r.wave)},
   contrast:k/total,magnitude:k/total,sure:clamp(.4+.12*k),rate,line,question,answers,follow};
 };
 if(hands.length>=3&&hands.length/n>=.6)return [make('a crab before the sand',hands,.1,
  `After ${word(hands.length)} of the ${word(total)} waves, you reached for a crab first.`,
  'What were you checking for?',['That they were okay','Where they’d ended up','Getting them somewhere dry'],{
   'That they were okay':['You wanted to see how they were doing.','After a rough week at work, who do you check on before you look at what broke?'],
   'Where they’d ended up':['You wanted to know where everyone was before you moved.','When a plan at work gets knocked over, what do you need to know before you touch anything?'],
   'Getting them somewhere dry':['You wanted them somewhere dry.','Tell me about a time at work you moved people out of the way of a problem before fixing the problem.']})];
 const top=ids[0];
 if(top.rows.length>=3&&top.rows.length/n>=.75)return [make('the same crab first',top.rows,.12,
  `After ${word(top.rows.length)} of the ${word(total)} waves, your first sand landed beside the ${top.id} crab.`,
  'What took you to that one first?',['It was closest to the water','It seemed the most shaken','That’s where my wall was'],{
   'It was closest to the water':['You went to whoever was most exposed.','When several things at work need you at once, how do you pick the one you go to first?'],
   'It seemed the most shaken':['You went by how it looked, more than where it stood.','Who at work do you find yourself going to first after something goes wrong? What do you look for in them?'],
   'That’s where my wall was':['The wall led and the crab happened to be there.','When you come back to work after an interruption, where do you pick up? Tell me about the last time.']},top.id)];
 if(sand.length>=4&&sand.length===n&&!hands.length)return [make('the sand first',sand,.3,
  `After ${sand.length===total?'each':word(sand.length)} of the ${word(total)} waves, your first sand went down away from all three crabs.`,
  'Where was your attention as the water went out?',['On the wall','On the next wave','On the whole beach'],{
   'On the wall':['The thing you’d made came first.','When something of yours takes a knock at work, what do you look at first?'],
   'On the next wave':['You were already thinking about the one after.','Tell me about a time at work you were preparing for the next problem while others were still on the last one.'],
   'On the whole beach':['You stepped back before stepping in.','When things go sideways at work, how do you get the wide view before you act?']})];
 return [];
}

function returned(s,acts,waves){
 const rows=waves.filter(w=>w.affected?.length&&w.removed>=1).map(w=>{
  const pours=within(acts,w.tick,w.tick+at(K.after)).filter(a=>a.type==='pour');
  if(pours.length<K.busy*2)return null;
  // Compare with the last sand before the water came, so a wide wet zone can’t pass by size alone.
  const before=acts.filter(a=>a.type==='pour'&&a.tick<w.tick-at(4)).slice(-pours.length);
  if(before.length<K.busy)return null;
  const zone=dilate(w.affected,C.dilate),share=list=>list.filter(p=>zone.has(cell(p.x,p.z))).length/list.length;
  return {wave:w.wave,tick:w.tick,share:share(pours),usual:share(before)};
 }).filter(Boolean);
 const n=rows.length;
 if(n<3)return [];
 const back=rows.filter(r=>r.share>=K.back&&r.share>=r.usual+.2),away=rows.filter(r=>r.share<=.15&&r.usual>=.4);
 const make=(variant,list,rate,line,question,answers,follow)=>({kind:'returned',variant,theme:'loss',start:list.at(-1).tick/HZ-4,end:list.at(-1).tick/HZ+K.after,
  facts:{k:list.length,n,waves:list.map(r=>r.wave)},contrast:list.length/n,magnitude:list.length/5,sure:clamp(.4+.13*list.length),rate,line,question,answers,follow});
 if(back.length>=3&&back.length/n>=.75)return [make('back to the same stretch',back,.15,
  `The sea took sand from your build ${times(n)}. ${cap(times(back.length))}, your next sand went straight back to the stretch it had taken.`,
  'What was it about that stretch?',['It had to be whole again','It was the weak spot','I hadn’t planned to'],{
   'It had to be whole again':['The gap itself was the thing to deal with.','What’s something at work you’ve rebuilt more than once? What made it worth doing again?'],
   'It was the weak spot':['You read the damage as a map of where to work.','When the same thing keeps breaking at work, how do you decide between patching it and changing it?'],
   'I hadn’t planned to':['Your hand went there before you’d decided.','What do you find yourself fixing at work before anyone asks? Tell me about the last one.']})];
 if(away.length>=3&&away.length/n>=.75)return [make('somewhere the sea hadn’t been',away,.12,
  `The sea took sand from your build ${times(n)}. ${cap(times(away.length))}, your next sand went somewhere the water hadn’t touched.`,
  'What made you leave that stretch to the sea?',['It would only go again','I had a new idea','The crabs had moved'],{
   'It would only go again':['You took the wave as information.','When did you last stop repairing something at work and build around it? What told you it was time?'],
   'I had a new idea':['The wave cleared room for something else.','Tell me about a setback at work that turned into a different plan.'],
   'The crabs had moved':['You were following them, and the wall followed you.','When the people you’re building for change what they need, how quickly do you let go of what you’d made?']})];
 return [];
}

function attention(s,acts){
 const end=at(C.leave),ids=s.snapshots[0]?.crabs.map(c=>c.id)||[];
 const sum=Object.fromEntries(ids.map(id=>[id,0]));
 let loose=0;
 for(const a of acts){
  if(a.tick>=end)break;
  const weight=a.type==='pour'||a.type==='dig'?1/HZ:a.type==='tap'?.5:0;
  if(a.crab)sum[a.crab]+=weight;else loose+=weight;
 }
 for(const e of s.events)if(e.type==='crab_drop'&&e.from<end)sum[e.crab]+=e.held/HZ;
 const total=ids.reduce((n,id)=>n+sum[id],0);
 if(ids.length!==3||total<K.minimum||loose>total)return [];
 const [low,mid,high]=ids.map(id=>({id,share:sum[id]/total})).sort((a,b)=>a.share-b.share);
 const sure=clamp(.5+total/60);
 if(low.share<=K.quiet&&mid.share>=.25){
  const said=s.events.findLast(e=>e.type==='crab_thought'&&e.crab===low.id&&e.tick<end&&asks[low.id].includes(e.reason));
  const others=acts.filter(a=>a.crab&&a.crab!==low.id&&a.tick<end),tick=said?.tick??others[Math.floor(others.length/2)].tick;
  return [{kind:'attention',variant:'one left out',theme:'care',start:tick/HZ-3,end:tick/HZ+4,facts:{crab:low.id,share:low.share,others:[mid.id,high.id],said:said?.text??null},
   contrast:1-low.share/mid.share,magnitude:clamp(total/30),sure,rate:.14,
   line:`Nearly all your sand and carrying went to the ${high.id} and ${mid.id} crabs. Almost none of it reached the ${low.id} one${said?', which said “'+said.text+'”':''}.`,
   question:`What was different about the ${low.id} one?`,answers:['It seemed fine on its own','The others needed more','I hadn’t noticed'],follow:{
    'It seemed fine on its own':['It looked settled, so you left it be.','Who at work do you leave alone because they seem fine? When did you last check?'],
    'The others needed more':['You went where the need looked biggest.','When your time is short at work, how do you decide who gets less of it?'],
    'I hadn’t noticed':['It only shows up when you count.','Is there someone at work who gets less of your attention than you’d choose? What would change that?']}}];
 }
 if(high.share>=K.most){
  const mine=acts.filter(a=>a.crab===high.id&&a.tick<end),middle=mine[Math.floor(mine.length/2)].tick;
  return [{kind:'attention',variant:'mostly one',theme:'care',start:middle/HZ-4,end:middle/HZ+4,facts:{crab:high.id,share:high.share},
   contrast:high.share,magnitude:clamp(total/30),sure,rate:.2,
   line:`There were three crabs on the beach. Most of your sand and carrying happened around the ${high.id} one.`,
   question:'What was it about that one?',answers:['It needed the most','It’s where I started','I liked it most'],follow:{
    'It needed the most':['You gave the most to the one that seemed to need it.','When one person or project at work needs far more than the rest, how do you handle the others?'],
    'It’s where I started':['The first place you put your hands stayed the place.','How much does where you start at work shape where your time ends up? Tell me about a recent project.'],
    'I liked it most':['That one had your eye.','Which part of your work gets more of you than the plan says it should? What draws you to it?']}}];
 }
 return [];
}

function heard(s,acts){
 const end=at(C.leave),rows=[];
 for(const e of s.events){
  if(e.type!=='crab_thought'||e.tick>=end||!asks[e.crab]?.includes(e.reason))continue;
  if(within(acts,e.tick-at(K.already),e.tick).some(a=>a.crab===e.crab))continue;
  const next=within(acts,e.tick,e.tick+at(K.answer));
  if(!busy(next)&&!next.some(a=>a.type==='tap'))continue;
  rows.push({tick:e.tick,crab:e.crab,text:e.text,answered:next.some(a=>a.crab===e.crab)});
 }
 const n=rows.length,yes=rows.filter(r=>r.answered),k=yes.length;
 if(n<3)return [];
 const by=Object.keys(asks).map(id=>({id,n:rows.filter(r=>r.crab===id).length,k:yes.filter(r=>r.crab===id).length}));
 const listened=by.filter(c=>c.k>=2&&c.k/c.n>=.67).sort((a,b)=>b.k-a.k)[0],passed=by.filter(c=>c.n>=2&&!c.k).sort((a,b)=>b.n-a.n)[0];
 const make=(variant,row,rate,contrast,line,question,answers,follow)=>({kind:'heard',variant,theme:'care',start:row.tick/HZ-2,end:row.tick/HZ+K.answer+1,
  facts:{k,n,by,said:row.text,crab:row.crab},contrast,magnitude:clamp(n/6),sure:clamp(.35+.1*n),rate,line,question,answers,follow});
 if(listened&&passed)return [make('one voice',yes.findLast(r=>r.crab===listened.id),.1,1,
  `When the ${listened.id} crab spoke up, your next sand or touch was beside it ${times(listened.k)}. The ${passed.id} one spoke up ${times(passed.n)}, and your sand stayed where it was.`,
  `What was different when the ${listened.id} one spoke?`,['It was easier to understand','It sounded more urgent','The other seemed fine'],{
   'It was easier to understand':['You could act on what it said.','Whose requests at work are easiest for you to act on? Whose take you longer to hear?'],
   'It sounded more urgent':['You went by how pressing it sounded.','At work, how do you tell the difference between the loudest request and the most pressing one?'],
   'The other seemed fine':['It spoke, and it still looked settled to you.','Think of someone at work who says what they need quietly. How do you make sure it reaches you?']})];
 if(k>=3&&k/n>=.7)return [make('went to the voice',yes.at(-1),.15,k/n,
  `${cap(times(n))}, a crab spoke up while you were building somewhere else. ${k===n?'Each time':cap(times(k))}, your next sand or touch was beside the one that spoke.`,
  'What did you hear in them?',['They sounded unhappy','I wanted to get it right for them','I was curious'],{
   'They sounded unhappy':['You picked up the tone and moved.','When someone at work sounds unhappy with what you’re making, what do you do in the next five minutes?'],
   'I wanted to get it right for them':['Their idea of home counted more than yours.','Tell me about a time at work you changed your plan mid-way because of what someone said.'],
   'I was curious':['You wanted to see what it meant.','When someone interrupts your work with a comment, what makes you stop and follow it up?']})];
 if(!k&&n>=4)return [make('kept building',rows.at(-1),.3,.8,
  `${cap(times(n))}, a crab spoke up while you were building. Each time, your sand kept going where it was already going.`,
  'What were you in the middle of?',['Finishing the wall first','I didn’t see them say anything','They’d be fine once it was done'],{
   'Finishing the wall first':['You wanted the thing finished before you turned to them.','When you’re deep in something at work and someone asks for you, how do you decide whether to stop?'],
   'I didn’t see them say anything':['Your eyes were on the sand.','When you’re focused at work, what do you tend to miss? How does it reach you in the end?'],
   'They’d be fine once it was done':['You were building the answer, so the question could wait.','Tell me about a time at work you kept going with your plan because you trusted where it would end up.']})];
 return [];
}

function door(s,acts){
 const said=s.events.find(e=>e.type==='crab_thought'&&e.crab==='teal'&&e.reason==='closed');
 if(!said)return [];
 const shut=s.events.findLast(e=>e.type==='room_closed'&&e.crab==='teal'&&e.tick<=said.tick);
 if(!shut||shut.cause!=='pour')return [];
 const limit=said.tick+at(K.door),next=within(acts,said.tick,limit);
 const open=s.events.find(e=>e.type==='room_opened'&&e.crab==='teal'&&e.from===shut.tick&&e.tick>said.tick&&e.tick<=limit&&e.by!=='terrain');
 if(!open&&(!busy(next)||s.events.some(e=>e.type==='room_opened'&&e.crab==='teal'&&e.from===shut.tick&&e.tick<=limit)))return [];
 const coral=s.events.find(e=>e.type==='crab_thought'&&e.crab==='coral'&&e.reason==='closed'&&e.tick>=shut.tick&&e.tick<=limit);
 const variant=!open?'the wall stayed':open.by==='dig'?'dug a door':'lifted it out';
 const line='You closed a wall around the teal crab and it asked “Where’s the door?” '+(!open?'The room stayed closed while you kept playing.':
  open.by==='dig'?'A few seconds later, you dug one.':'A few seconds later, you lifted it over the wall.')+
  (coral&&!open?' Coral said “'+coral.text+'”':'');
 return [{kind:'door',variant,theme:'care',start:said.tick/HZ-3,end:(open?.tick??limit)/HZ+1,facts:{crab:'teal',said:said.tick,closed:shut.tick,opened:open?.tick??null,by:open?.by??null},
  contrast:open?.85:.75,magnitude:1,sure:.85,rate:open?.1:.2,line,
  question:open?'What told you it wanted out?':'What was that wall for?',
  answers:open?['It said so','It kept turning around','I’d want a door too']:['Keeping the water out','Keeping it safe','I didn’t catch that it asked'],follow:open?{
   'It said so':['It asked and you answered.','When someone at work tells you what you built doesn’t suit them, what do you do with the thing you built?'],
   'It kept turning around':['You read what it did, more than what it said.','How do you find out something isn’t working for a colleague when they haven’t told you?'],
   'I’d want a door too':['You put yourself inside the wall.','When you make something for others at work, how do you check it against what you’d want yourself?']}:{
   'Keeping the water out':['The wall had a job, and the door could wait.','When what protects people at work also hems them in, how do you choose?'],
   'Keeping it safe':['Safe mattered more than free, just then.','Tell me about a time at work you decided for someone what was safest for them. How did it land?'],
   'I didn’t catch that it asked':['The question went past while your hands were busy.','What’s a request at work that reached you later than it was made? What were you busy with?']}}];
}

function hearts(s,acts,waves){
 const taps=acts.filter(a=>a.type==='tap'),n=taps.length;
 if(n<3)return [];
 const ebb=taps.filter(t=>waves.some(w=>t.tick>w.tick-at(2)&&t.tick<=w.tick+at(K.ebb)));
 const ids=Object.keys(asks).map(id=>({id,n:taps.filter(t=>t.crab===id).length})).sort((a,b)=>b.n-a.n);
 const make=(variant,list,rate,contrast,line,follow)=>({kind:'hearts',variant,theme:'meaning',start:list[0].tick/HZ-4,end:list[Math.min(1,list.length-1)].tick/HZ+2,
  facts:{n,ebb:ebb.length,by:ids},contrast,magnitude:clamp(n/6),sure:clamp(.45+.08*n),rate,line,question:'What were those taps for?',
  answers:['Checking they were okay','Saying hello','Seeing what they’d do'],follow});
 const follow={
  'Checking they were okay':['A tap was your way of asking.','How do you check in on people at work when there’s nothing you can fix for them?'],
  'Saying hello':['Nothing to solve, just company.','What small things do you do at work that aren’t part of the task? Who are they for?'],
  'Seeing what they’d do':['You were learning them.','How do you get to know what a new colleague is like before you need something from them?']};
 // The share of the session near a wave is about two fifths, so ask for well above that.
 if(ebb.length>=3&&ebb.length/n>=.75)return [make('as the water went out',ebb,.08,ebb.length/n,
  `You tapped the crabs ${times(n)}. ${ebb.length===n?'Every tap':cap(word(ebb.length))+' of the taps'} came as a wave was going out.`,follow)];
 if(n>=4&&ids[0].n/n>=.8)return [make('one crab',taps.filter(t=>t.crab===ids[0].id),.12,ids[0].n/n,
  `You tapped a crab ${times(n)}. ${ids[0].n===n?'Every tap':cap(word(ids[0].n))+' of them'} went to the ${ids[0].id} one.`,follow)];
 if(n>=5)return [make('between pours',taps,.2,.5,`Between pours, you stopped to tap the crabs ${times(n)}.`,follow)];
 return [];
}

export function notice(s){
 if(!s.snapshots?.length)return [];
 const acts=touches(s),waves=s.events.filter(e=>e.type==='event_end'&&e.kind==='sea');
 return [firstAfter,returned,attention,heard,door,hearts].flatMap(f=>f(s,acts,waves));
}

// What Thomas asks next depends on what the player said, so the same clip can open different conversations.
export const keyed={
 leaver:{
  'It belonged there':['For you, that was already its home.','When has someone at work wanted to leave something you’d set up for them? What did you do first?'],
  'I built it for them':['You had the crabs in mind as you built.','Think of the last thing you made for someone that they didn’t take up. What happened next?'],
  'I wanted all three':['You wanted to keep them together.','Who on a team do you tend to go and bring back in? Tell me about the last time.'],
  'It wanted to go':['You went with what it seemed to want.','When did you last let someone at work go their own way, though you’d have chosen differently?'],
  'Busy with the others':['Your hands were full elsewhere.','When several things at work need you at once, how do you decide which one waits?'],
  'Didn’t notice':['It sounds like your attention was somewhere else.','What’s something at work you found out about later than you’d have liked? What were you looking at instead?'],
  'Helping it along':['You were helping it get where it was going.','When did you last help someone at work do something you weren’t sure about yourself?'],
  'Keeping it safe':['You wanted a bit of protection around it.','When have you protected someone at work from something they hadn’t asked to be protected from?'],
  'Keeping it home':['Home was where you’d put it.','When someone at work pulls away from a plan you made for them, what’s your first move?'],
  'Seeing what happens':['You were watching the meeting of crab and wall.','When did you last run a small experiment at work just to see how people would react?']
 },
 flood:{
  'The water rising':['You caught it as it built up.','When did you last spot a problem at work building up before others did? What tipped you off?'],
  'The crab trying to leave':['The crab told you before the water did.','Whose reaction at work has told you something was wrong before the numbers did?'],
  'I missed that':['It happened behind your own wall.','What’s a side effect of your own work that surprised you recently? How did you find out?']
 },
 trap:{
  'Keep it safe':['The wall was for its sake.','When have you set something up at work to protect someone? How did they take it?'],
  'See if it could get out':['You were curious what it would do.','When did you last test how something at work would hold up before relying on it?'],
  'I hadn’t meant to close it':['The gap closed while you were working on something else.','When has something you set up at work boxed someone in without you meaning to? How did you find out?']
 },
 after_kid:{
  'Getting it back how it was':['You had the earlier shape in mind.','When someone undoes part of your work, what do you restore first, and what do you let change?'],
  'It bugged me':['That gap kept pulling at you.','What’s a small flaw at work you couldn’t leave alone lately? What did it cost you to fix it?'],
  'I had another idea':['The gap mattered less than the next thing.','Tell me about a time at work something of yours got broken and you used the moment to change direction.']
 },
 after_sea:{
  'Deciding what to do':['You took a moment to choose a direction.','Think of the last setback at work. What did you do in the first minute?'],
  'Annoyed':['That wave was frustrating.','What do you do with that kind of annoyance at work? Tell me about one time it changed what you did next.'],
  'Taking it in':['You let it land before you moved.','When something at work goes wrong in front of you, what does taking it in look like?']
 }
};
