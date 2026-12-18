import {decisions} from './decisions.js';
import {careerPath} from './career.js';
import {C as current,HZ,at,clamp,fixed} from './config.js';
import {outline} from './home.js';
import {active,metrics} from './metrics.js';
import {keyed,notice} from './notice.js';

const pct=x=>Math.round(x*100),seconds=t=>Number(t.toFixed(1));
const duration=t=>t<.1?'less than a second':seconds(t)===1?'1 second':seconds(t)+' seconds';
const change=r=>r===null?0:r===0?1:fixed(clamp(Math.abs(Math.log(r))/Math.log(4)));
const bridges={
 start:'When you start something at work, what helps you find a first step?',
 meaning:'Where does that show up in something you’ve made for someone at work?',
 loss:'When something you’ve built at work changes unexpectedly, what do you do next?',
 care:'How do you handle it at work when someone wants something different from what you planned?'
};
const reflections={
 'It bugged me':'That gap kept pulling at you.',
 'Getting it back how it was':'You had the earlier shape in mind.',
 'Just what I was doing':'It sounds like there wasn’t a big decision in it.',
 'Watching the crabs':'You were following what they did.',
 'Deciding what to do':'You took a moment to choose a direction.',
 'Annoyed':'That wave was frustrating.',
 'It belonged there':'For you, that was already its home.',
 'I built it for them':'You had the crabs in mind as you built.',
 'I wanted all three':'You wanted to keep them together.',
 'Helping it along':'You were helping it get where it was going.',
 'Keeping it safe':'You wanted a bit of protection around it.',
 'I didn’t notice':'There was plenty else happening on that beach.',
 'Didn’t notice':'It sounds like your attention was somewhere else.',
 'A castle':'You had a castle in mind.',
 'I was finished':'You’d reached a stopping point.',
 'Getting them together':'You wanted them in the same place.',
 'Something else':'Thanks for putting that in your own words.'
};
const homes={
 Walls:['The sand wrapped around the crabs in several directions.','What did you want the walls to do?'],
 Together:['The crabs were together before the sea came in.','How did they end up together?'],
 Apart:['The crabs inside walls each had a separate space.','How did you choose their places?'],
 Tall:['Before the wave, one pile rose high above the beach.','What were you picturing as it grew?'],
 'Low and wide':['The sand spread out in a low, wide layer.','What did you have in mind for that space?'],
 Decorated:['There were several small patches of sand around the crabs.','What were those little patches for?'],
 Elsewhere:['Most of the sand was farther inland than the crabs when the wave came.','What were you building over there?'],
 Sketch:['There was just a little sand on the beach before the wave.','What were you trying out?'],
 Open:['There was sand on the beach as the wave came in.','What did home look like to you?']
};
function selection(candidates){
 const layout=candidates.find(c=>c.kind==='layout'&&c.eligible);
 const duplicate=c=>layout&&c.kind==='home'&&c.from<layout.to&&layout.from<c.to;
 const ranked=candidates.filter(c=>c.eligible&&!duplicate(c)).sort((a,b)=>b.rank-a.rank);
 const chosen=[];
 const intersects=(c,b)=>b.from<c.to&&c.from<b.to;
 const overlaps=c=>chosen.some(b=>intersects(c,b));
 const repeated=(c,b)=>c.interest&&c.interest.title===b.interest?.title;
 while(chosen.length<3){
  // A two-trip clip can bridge both fallback windows. Never select a
  // lead that would leave no independent second question.
  const options=ranked.filter(c=>chosen.length?!overlaps(c)&&!chosen.some(b=>repeated(c,b)):
   ranked.some(b=>b!==c&&!intersects(c,b)&&!repeated(c,b)));
  // After the lead, show one thing the player repeated without choosing to, when there is one.
  const pattern=chosen.length===1&&!chosen[0].noticed&&options.find(c=>c.noticed);
  const next=pattern||options.find(c=>c.interest)||options.find(c=>!chosen.some(b=>b.theme===c.theme))||
   options.find(c=>c.theme!==chosen[0]?.theme)||options[0];
  if(!next)break;
  chosen.push(next);
 }
 for(const c of candidates){
  const index=chosen.indexOf(c);
  c.reason=index===0?(c.interest?'Lead · strongest decision':'Lead · highest adjusted score'):index>0?'Selected · '+(index+1):!c.eligible?'Below confidence threshold':duplicate(c)?'Covered by the occupied rooms clip':overlaps(c)?'Overlapping clip':'Lower rank or repeated theme';
 }
 return chosen;
}
export function moments(s,m=metrics(s),config=current){
 const C={...current,...config,rates:current.rates},LENGTH=s.length??at(C.sunset);
 const decisive=m.rooms?.find(e=>e.type==='crab_rescued'||e.type==='crab_drowned');
 const summary=p=>outline(p).around.length;
 const awayFromGroup=p=>p.behind>.5&&p.crabs.some(c=>c.state!=='gone')&&p.mass>=C.MIN_MASS&&!summary(p)&&!p.enclosed&&p.labels.includes('Elsewhere')&&
  p.crabs.filter(c=>c.state!=='gone').every(c=>p.centroid.z>c.z+C.R_HOME);
 const {sea,kid,leaver:l,style,first:f,profiles:[a,b,c]}=m,candidates=[];
 const unusual=t=>t>=C.rhythm*(m.idle.usual??0);
 function add(kind,variant,theme,start,end,facts,contrast,magnitude,margin,line,question,answers,bridge=bridges[theme],{rate,sure}={}){
  const from=Math.max(0,at(start)),to=Math.min(LENGTH,at(end));
  const base=kind==='home'?C.labels[variant]??.5:rate??C.rates[kind][variant]??C.rates[kind];
  const rarity=1-base,peak=['after_sea','after_kid','leaver','contrast','flood'].includes(kind)?1:kind==='crab_style'?.5:.3;
  contrast=clamp(contrast);magnitude=clamp(magnitude);
  const salience=[rarity,contrast,magnitude,peak].reduce((v,n,i)=>v+n*C.weights[i],0);
  // Count time spent touching. Three flicks touch three different seconds and say very little.
  const seconds=Math.min(active(s.inputs,from,to),s.inputs.filter(p=>p.tick>=from&&p.tick<to&&p.phase!=='tap'&&p.phase!=='test').length/HZ);
  const tuned=s.changes.some(e=>e.tick>=from&&e.tick<to);
  // A logged flood with its outcome is evidence even during a long pause.
  const floor=kind==='decision'&&!tuned?.94:kind==='food'&&!tuned?(variant==='blocked'?.62:.92):kind==='current'&&!tuned?.84:kind==='flood'&&!tuned?1:['after_sea','leaver'].includes(kind)?C.floor:0;
  // A repeated pattern is judged on how often it happened across the session, not on one clip.
  const confidence=Math.max(floor,(sure??.18+.56*clamp(seconds/C.minAction)+.26*clamp(margin))*(tuned?.48:1));
  const score=salience*confidence,rank=score+(theme==='loss'?C.lossBonus:0);
  const chips=[...answers,'Something else','Leave it aside'];
  const followUps=Object.fromEntries(chips.map((chip,i)=>[chip,i===chips.length-1?['Of course. We can leave it here.','']:bridge[chip]||keyed[kind]?.[chip]||[
   reflections[chip]||'“'+chip+'” is how you’d put it.',typeof bridge==='string'?bridge:bridges[theme]]]));
  for(const chip of chips){
   const route=careerPath(kind,chip);
   if(route)followUps[chip]=[route.reflection,route.bridge];
  }
  candidates.push({id:kind+'-'+from,kind,variant,theme,from,to,facts,rarity,contrast,magnitude,peak,salience,confidence,seconds,tuned,
   score,rank,eligible:confidence>=C.eligible,line,question,chips,followUps,...(sure==null?{}:{noticed:true})});
 }
 const ring=f.inside?.length===3&&f.type.startsWith('built');
 const firstCopy={
  berry:['The first thing you picked up was a berry.','What caught your eye about it?',['The little trail','Someone looked hungry','Trying the controls']],
  dug:['You tried Dig before pouring any sand.','What did you want to try first?',['Making a channel','Clearing some space','Trying the controls']],
  outline:['Before the first wave, there was sand on every side of all three crabs.','What did you have in mind as you drew around them?',['One shared home','Keeping the water out','Trying a shape']],
  'carried first':[`Before pouring sand, you picked up the ${f.crab} one.`,'What were you picturing?',['A place to live','Getting them together','Moving it aside']],
  'built by them':[`Your first sand landed near the ${f.crab} one.`,'What made you start there?',['It needed a home','I liked that spot','Trying the controls']],
  'built elsewhere':[f.sea<50?'You started pouring near the water.':f.sea>110?'You started pouring near the back of the beach.':'You started with sand in the middle stretch of the beach.','What were you starting to draw?',['More room','A place for a castle','I just started']],
  tapped:[`You tapped the ${f.crab} one first.`,'What were you looking for?',['A reaction','How to move it','Just saying hi']],
  waited:[`The crabs had the beach to themselves for the first ${C.wait} seconds.`,'What were you watching for?',['Where they went','How to start','Just taking it in']]
 };
 const firstKind=ring?'outline':f.variant;
 add('first_move',firstKind,'start',0,f.openingTick?f.openingTick/HZ:8,f,ring?.82:f.variant==='carried first'?.6:.18,ring||f.variant==='waited'?1:.5,1,...firstCopy[firstKind]);
 const label=a.labels.filter(x=>x!=='Elsewhere'||awayFromGroup(a)).sort((x,y)=>C.labels[x]-C.labels[y])[0]||'Open';
 const homeCopy=a.mass?homes[label]:['The beach was still flat before the wave arrived.','What caught your eye before the wave?'];
 add('home',label,'meaning',C.sea-8,C.sea,{mass:a.mass,share:a.share},label==='Apart'?.84:.24,a.mass/800,1,...homeCopy,['A place of their own','I had a plan','It just happened']);
 // Require consecutive observations with everyone on the sand. Never
 // infer sharing from closeness, or separate rooms from distance alone.
 const join=m.habitat?.frames.find((f,i,all)=>f.joins&&!f.disturbance&&f.share>=.85&&all[i+1]?.share>=.85);
 if(join)add('join','connected banks','meaning',join.tick/HZ-5,join.tick/HZ+1,{tick:join.tick},.7,.85,1,
  'Two separate stretches of wall met as you poured sand.',
  'What did you have in mind when those edges met?',['Turning the water','Closing a room','Trying a shape']);
 const layout=m.habitat?.layout;
 if(layout){
  const separate=layout.pattern==='separate',one=layout.pattern==='shared';
  const line=one?'All three crabs were inside the same sand wall.':separate?'Each crab had a room of its own, with sand walls between them.':'Two crabs shared a room and one had a room of its own.';
  const question=one?'What did you want it to be like inside that space?':separate?'What went into giving them separate spaces?':'How did that pair end up together?';
  const choices=one?['Company','One wall was easier','They just ended up there']:separate?['Some privacy','Their different needs','Trying out walls']:['They got along','A quieter corner','It just happened'];
  add('layout',layout.pattern,'meaning',layout.from/HZ-4,layout.to/HZ,layout,.7,.92,1,line,question,choices,
   'When you make space for others at work, how do you find out what each person needs?');
 }
 let variant,copy;
 if(sea.restart===null){
  variant='didn’t rebuild';
  const hit=m.waves?.find(w=>w.wave===C.sea)?.crabs.find(c=>c.hit);
  const lost=m.currents?.find(e=>e.type==='current_lost'&&e.wave===C.sea);
  copy=[lost?`The current swept the ${lost.crab} crab out to sea and you didn’t pour any more sand after that wave.`:!a.mass&&hit?`The wave reached the ${hit.id} crab, and you didn’t pour any sand after it passed.`:'After this wave, you didn’t pour any more sand before sunset.','What were you watching as the wave went out?',['Watching the crabs','I was done','I wasn’t sure how to start']];
 }else if(sea.restart>=C.pause&&unusual(sea.restart)){
  variant='paused';
  copy=[`After the sea went out, ${duration(sea.restart)} passed before your next pour.`,'What were those seconds like?',['Deciding what to do','Annoyed','Taking it in']];
 }else if(sea.place==='same place'&&sea.kind==='same kind'){
  variant='same again';
  copy=[`You poured again after ${duration(sea.restart)}, and much of the sand stayed in the same spot.`,'What were you working on after that wave?',['I liked it','It was the plan','Didn’t think about it']];
 }else if(sea.retreat){
  variant='moved back from the sea';
  copy=['After the wave, the middle of your build moved farther inland.','What led you up the beach?',['More room','Away from the sea','Following the crabs']];
 }else if(sea.kind==='something new'&&sea.place==='elsewhere'&&a.mass&&b.mass){
  variant='made something new';
  copy=['The sand covered a different part of the beach by the time the kid arrived.','What changed for you?',['Trying a new idea','The crabs moved','Starting fresh']];
 }else{
  variant='continued';
  copy=[`You poured sand ${duration(sea.restart)} after the water went out.`,'What was on your mind as you started?',['Rebuilding','Trying it out','Following the crabs']];
 }
 const pause=variant==='paused'||sea.restart===null;
 add('after_sea',variant,'loss',C.sea-3,Math.min(C.kid,C.seaEnd+Math.max(7,(sea.restart??0)+3)),sea,
  pause?Math.max(change(sea.paceRatio),sea.restart===null?m.base.activity:sea.restart/10):change(sea.paceRatio),
  pause?(sea.restart??10)/10:sea.iou??.38,pause?Math.abs((sea.restart??10)-C.pause)/3:1,...copy);
 if(kid.removed>=C.MIN_MASS){
  const fix=kid.repair==='repair-first'&&kid.neglect>0;
  const variant=fix?'fixation':kid.repair||'paused';
  const line=kid.share===null?'After the kid ran through, you didn’t pour sand for 15 seconds.':
   kid.share===1?`For the next ${C.repairSeconds} seconds after the kid ran through, every pour went into that path${fix&&kid.colour?', while the '+kid.colour+' crab walked over sand elsewhere':''}.`:
   `In the ${C.repairSeconds} seconds after the kid ran through, about ${pct(kid.share)}% of your sand went into the path${fix&&kid.colour?', while the '+kid.colour+' crab crossed sand elsewhere':''}.`;
  const question=fix?'What drew you to that gap?':variant==='repair-first'?'What drew you back to that path?':variant==='built on'?'Where did you want the next bit of sand to go?':variant==='paused'?'What did you make of the gap?':'How did you choose where to build next?';
  const {zone,...facts}=kid;
  add('after_kid',variant,'loss',C.kid-1,C.kidEnd+C.repairSeconds,facts,
   Math.max(change(kid.paceRatio),clamp(((kid.fixation??1)-1)/3)),fix?kid.share:kid.share===null?.54:Math.abs(kid.share-.5)*1.5,
   kid.share==null?1:Math.min(Math.abs(kid.share-C.repair),Math.abs(kid.share-C.builtOn))/.25,line,question,
   fix||variant==='repair-first'?['Getting it back how it was','It bugged me','Just what I was doing']:['I had another idea','Watching the crabs','Just what I was doing'],
   'When something you’ve made breaks at work, what pulls you back in?');
 }
 if(style.dominant){
  const {dominant,k,n}=style,g=style.episodes.find(e=>e.response===dominant);
  const verb={'moved them':'picked up the crab','repaired after them':'poured most of your sand back there','walled them':'built a wall ahead','let them be':'neither picked it up nor put most of your next sand on the dent'}[dominant];
  add('crab_style',dominant,'care',g.from/HZ-.5,g.to/HZ+C.responseSeconds,{k,n,crab:g.crab},
   dominant==='let them be'?.18:k/n,k/Math.max(n,6),(k/n-C.dominant)*3,
   `When a crab walked over your sand, you ${verb} ${k} of ${n} times.`,'What guided you when they crossed your work?',['Move the crab','Fix the sand','Let them explore']);
 }
 for(const w of m.waves||[]){
  const shield=w.crabs.find(c=>c.protected);
  if(!shield)continue;
  const splash=w.crabs.find(c=>c.hit);
  const line=splash?`The wave reached the ${splash.id} crab, but the sand kept the water off the ${shield.id} one.`:
   `The sand kept the wave from reaching the ${shield.id} crab.`;
  add('shelter','held back water','care',w.wave-4,w.tick/HZ+.25,{crab:shield.id,other:splash?.id??null,wave:w.wave},splash?.85:.5,.9,1,line,
   'What did you notice as the water came in?',['Where it stopped','Where it got through','I was still drawing']);
  break;
 }
 const sealed=(m.rooms||[]).filter(e=>e.type==='room_closed'&&e.cause==='pour'&&LENGTH-e.tick>=at(1)&&!m.rooms.some(k=>k.type==='room_opened'&&k.crab===e.crab&&k.from===e.tick&&k.tick-e.tick<at(1)));
 const closed=sealed.find(e=>e.guideTick)||sealed[0];
 if(closed){
  const {crab,tick,guideTick}=closed;
  add('trap',guideTick?'guided inside':'closed room','care',(guideTick||tick)/HZ-3,tick/HZ+2,{crab,tick,guideTick},
   guideTick?.95:.65,1,1,guideTick?
    `The ${crab} crab backed away from your pour, then the sand closed around it.`:
    `As you poured, the last way out of the ${crab} crab’s room closed up.`,
    'What did you have in mind when the gap closed?',['Keep it safe','See if it could get out','I hadn’t meant to close it']);
 }
 if(decisive){
  const {crab,tick,from,by}=decisive,loss=decisive.type==='crab_drowned';
  add('flood',loss?'trapped underwater':by==='carry'?'lifted out':'water drained','loss',from/HZ-2,tick/HZ+1.5,{crab,from,tick,by:by||null},1,1,1,
   loss?`Water pooled inside the walls and the ${crab} crab went under.`:by==='carry'?`When water pooled inside the walls, you picked up the ${crab} crab.`:by==='dig'?`The water around the ${crab} crab drained as you dug through the sand.`:`Water pooled around the ${crab} crab and then drained away.`,
   by==='dig'?'What made you open the wall there?':by==='carry'?'What made you pick it up then?':'What did you see happening in that room?',['The water rising','The crab trying to leave','I missed that']);
 }
 const meals=m.food?.filter(e=>e.type==='food_help')||[];
 const firstMeal=meals[0],next=meals[1];
 const who=e=>e.recipient==='teal'?'Teal':'Coral';
 if(firstMeal){
  const direct=e=>['feed','lift'].includes(e.method);
  const changed=next&&direct(next)!==direct(firstMeal);
  const pair=next&&(changed||next.method==='feed'&&firstMeal.method==='feed');
  const last=pair?next:firstMeal;
  function mealLine(e){
   const friend=who(e);
   return {
    feed:'You carried a berry straight to '+friend+'.',
    dig:'Yellow went through the gap you dug and brought a berry to '+friend+'.',
    move:'You moved the berry within reach. Yellow picked it up and took it to '+friend+'.',
    lift:'You gave Yellow a lift on the way to feeding '+friend+'.'
   }[e.method];
  }
  const line=changed?mealLine(firstMeal)+' '+mealLine(next):pair?
   'You brought a berry straight to '+who(firstMeal)+', then another to '+who(next)+'.':mealLine(firstMeal);
  const prompt=changed?'What made you change how you helped?':direct(firstMeal)?'What made you step in for that delivery?':'What were you hoping Yellow would do next?';
  const answers=changed?['The tide was coming','I wanted to help differently','Just experimenting']:
   direct(firstMeal)?['It was quicker','I wanted to help directly','Just experimenting']:['Do it without me','Keep the food safe','Just experimenting'];
  const facts={...last,crab:last.method==='feed'?last.recipient:'yellow',trips:(pair?[firstMeal,next]:[firstMeal]).map(e=>e.trip)};
  add('food',changed?'changed approach':firstMeal.method,'care',Math.max(last.tick/HZ-10,last.from/HZ-1.7),last.tick/HZ+1.3,
   facts,pair?1:.93,1,1,line,prompt,answers,bridges.care,{rate:.13});
 }else{
  const block=m.food?.find(e=>e.type==='food_blocked'&&e.leg==='out'&&s.events.some(p=>p.type==='pour'&&p.tick<=e.tick&&p.tick>e.tick-at(2)&&p.walls?.length));
  if(block&&!s.events.some(e=>e.trip===block.trip&&e.type==='food_taken')){
   add('food','blocked','care',block.tick/HZ-2,block.tick/HZ+3,{...block,crab:'yellow'},.62,.76,1,
    'After you poured, Yellow couldn’t find a path to the berry.','What were you watching at that point?',
    ['The next wave','Where Yellow went','Just experimenting'],bridges.care,{rate:.28});
  }
 }
 const caught=m.currents?.find(e=>e.rip&&(e.type==='current_drop'&&e.dry&&!e.forced||e.type==='current_stop'&&e.fresh));
 if(caught){
  const {crab,from,tick}=caught,wall=caught.type==='current_stop';
  add('current',wall?'caught with sand':'pulled ashore','care',from/HZ-1.4,tick/HZ+1.25,caught,.94,1,.8,
   wall?`As the current pulled the ${crab} crab toward the sea, it caught on the bank you’d just poured.`:
    `The current pulled the ${crab} crab ${caught.offshore?'out to sea':'toward the sea'} and you carried it back to dry sand.`,
   wall?'What made you put the sand there?':'What caught your eye just before you reached for it?',
   ['The shell moving','The gap in the wall','I was trying something'],{
    'The shell moving':['You spotted it moving.','When something starts going wrong at work, what draws you in first?'],
    'The gap in the wall':['You noticed where the water got through.','When something breaks at work, how do you decide between helping right away and fixing the cause?'],
    'I was trying something':['You wanted to see what would happen.','When did you last test an idea at work while things were changing?']
   });
 }
 const colour=l.crab;
 const noResponse=s.crestAt?'no early response':'didn’t notice';
 variant=l.allGone?'empty shore':l.water?'carried to the water':l.brought?'brought back':l.walled?'walled in':
  l.swept?'swept away':l.letGo?'let go':l.first===null||l.first>C.notice?noResponse:'approached';
 const leaverCopy={
  'empty shore':['By the time the sun went down, there were no crabs left on the beach.','What were you looking at then?',['The water','The walls','I was done']],
  'carried to the water':[`You carried the ${colour} one ${l.toEdge?'to the water':'closer to the sea'}.`,'What made you take it that way?',['Helping it along','Trying something','It wanted to go']],
  'brought back':[`When the ${colour} one headed for the sea, you carried it inland ${l.brought===1?'once':l.brought+' times'}.`,'What made you bring it back?',['It belonged there','I built it for them','I wanted all three']],
  'walled in':[l.enclosed?`At sunset, a wall surrounded the ${colour} crab.`:`The ${colour} crab kept bumping into fresh sand on its way to the sea.`,'What did you make of the crab meeting that wall?',['Keeping it safe','Keeping it home','Seeing what happens']],
  'let go':[`The ${colour} one reached the sea without a lift or new sand nearby.`,'What did you make of it leaving?',['It wanted to go','Busy with the others','Didn’t notice']],
  [noResponse]:[`The ${colour} one turned toward the sea as the sun went down.`,'What were you looking at then?',['That crab','The other two','I didn’t notice']],
  'swept away':[`The ${colour} crab started walking toward the sea and the last wave swept it away.`,
   'What did you see as it reached the water?',['It wanted to go','I tried to stop it','I missed that']],
  approached:[`${l.action==='crab_pick'?'You picked up the '+colour+' crab':'You poured sand near the '+colour+' crab'} as it headed toward the water.`,'What were you hoping would happen?',['It would stay','It would go','I was curious']]
 };
 const move=variant==='carried to the water'||variant==='walled in';
 add('leaver',variant,'care',C.choose,C.sunset,l,move?1:l.brought?.72:.2,
  move?1:l.brought?l.brought/C.attempts:.55,1,...leaverCopy[variant]);
 const span=m.idle.putDown||m.idle.longest;
 if(span.seconds>=C.stop&&(m.idle.putDown||unusual(span.seconds))){
  const event=span.from===at(C.seaEnd)?'wave':span.from===at(C.kidEnd)?'kid':null;
  const v=m.idle.putDown?'before sunset':event?'after an event':'mid-game';
  const line=m.idle.putDown?`There was no pouring or carrying for the last ${duration(span.seconds)} before sunset.`:
   `${event?'After the '+event+', there':'There'} was a break of ${duration(span.seconds)} in the pouring and carrying.`;
  add('stopped',v,'loss',span.from/HZ-3,Math.min(span.to/HZ+1,span.from/HZ+10),span,
   m.base.activity,span.seconds/10,(span.seconds-C.stop)/4,line,'What was happening in that pause?',
   ['Thinking','Waiting to see','I was finished']);
 }
 if(m.last.push)add('last_push','last push','start',C.sunset-C.pushSeconds,C.sunset,m.last,change(m.last.ratio),
  m.last.ratio/3,m.last.ratio-C.push,'In the last 10 seconds, you poured at least twice as fast as at the start.',
  'What did you want to finish before sunset?',['One last detail','A bigger home','I was experimenting']);
 for(const metric of ['restart','paceRatio']){
  const x=sea[metric],y=kid[metric];
  if(x===null||y===null||x===y||Math.max(x,y)<C.contrast*Math.min(x,y))continue;
  if(metric==='restart'?!unusual(Math.max(x,y)):[C.seaEnd,C.kidEnd].some(t=>active(s.inputs,at(t),at(t+C.paceSeconds))<C.minAction))continue;
  const slower=(metric==='restart'?x>y:x<y)?'sea':'kid';
  const line=metric==='restart'?`Your next pour came after ${duration(x)} following the wave and ${duration(y)} following the kid.`:
   `You poured more slowly after the ${slower==='sea'?'wave than after the kid':'kid than after the wave'}.`;
  const gap=1-Math.min(x,y)/Math.max(x,y);
  add('contrast','slower after the '+slower,'loss',C.kid-1,C.kidEnd+C.paceSeconds,{metric,x,y},gap,gap,
   (gap-.5)*2,line,'What felt different the second time?',['I was ready','The gap was different','I was distracted']);
  break;
 }
 const away=awayFromGroup(c)?c:awayFromGroup(b)?b:null;
 if(away){
  const early=away===b,end=early?C.kid:C.sunset;
  const firstShare=a.share??0;
  add('elsewhere','away from the crabs','meaning',end-12,end,{share:away.share,tick:away.tick},
   Math.max(Math.abs(firstShare-away.share),1-away.share/C.elsewhere),1-away.share,(C.elsewhere-away.share)/.22,
   `Just before ${early?'the kid ran through':'sunset'}, most of the sand was up the beach behind the crabs.`,
   'What were you picturing for that part of the beach?',['A castle','Room to explore','My own design']);
 }
 for(const n of notice(s))add(n.kind,n.variant,n.theme,n.start,n.end,n.facts,n.contrast,n.magnitude,1,n.line,n.question,n.answers,n.follow,n);
 if(s.choices){
  // Preserve the original confidence, salience and loss bonus for comparison.
  // The general library fills empty slots below directly observed decisions.
  for(const c of candidates)c.rank*=.45;
  for(const d of decisions(s.events)){
   const match=d.match&&candidates.find(c=>c.kind===d.match[0]&&c.variant===d.match[1]&&
    (!d.trip||c.facts.trip===d.trip||c.facts.trips?.includes(d.trip))&&
    (c.kind!=='flood'||c.facts.crab===d.facts.crab&&c.facts.tick===d.facts.tick));
   if(!match&&!d.answers)continue;
   if(match?.interest)continue;
   const kind=match?.kind||'decision',variant=match?.variant||d.variant;
   const start=match&&!d.answers?Math.min(match.from,d.from):d.from,end=match&&!d.answers?Math.max(match.to,d.to):d.to;
   const facts=match?{...match.facts,...(d.facts.other?{other:d.facts.other}:{})}:d.facts;
   if(match)candidates.splice(candidates.indexOf(match),1);
   add(kind,variant,d.theme,start/HZ,end/HZ,facts,match?.contrast??1,match?.magnitude??1,1,
    d.line??match.line,d.question,d.answers??match.chips.slice(0,-2),
    match&&!d.answers?match.followUps:bridges[d.theme],{rate:match?1-match.rarity:.15});
   const c=candidates.at(-1);
   if(match&&!d.answers){
    for(const key of ['confidence','eligible','score','salience'])c[key]=match[key];
   }
   if(!match)c.id+='-'+d.variant.replaceAll(' ','-');
   c.interest=d.interest;c.rank=c.interest.points/100;
  }
 }
 const chosen=selection(candidates);
 return {metrics:m,candidates,chosen};
}
