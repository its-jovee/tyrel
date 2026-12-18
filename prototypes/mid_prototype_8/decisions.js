import {at,C,HZ,cell} from './config.js';
import {dilate} from './metrics.js';

// Interest belongs to a conversation topic. A round can have no such topics.
// Every detector needs two live alternatives, a gesture, and its resolution.
// Read only the prefix supplied by the caller. Neither chat nor the candidate
// probabilities in the separate exploratory model enter this calculation.
const cap=s=>s[0].toUpperCase()+s.slice(1);
const forced=t=>[C.kid,C.leave,C.sunset].some(n=>at(n)===t);
const step=(e,text)=>({tick:e.tick,event:e.type,text});
export function decisions(events,until=Infinity){
 const log=events.filter(e=>e.tick<=until),out=[];
 const all=type=>log.filter(e=>e.type===type);
 const waves=all('event_end').filter(e=>e.kind==='sea');
 const thoughts=all('crab_thought');
 const nextWave=e=>waves.find(w=>at(w.wave)>=e.tick&&at(w.wave)-e.tick<=at(6));
 function offer(variant,title,crab,proof,copy,{other,clock,change,second,match,trip,wave,theme='care'}={}){
  const parts={'Competing needs':25,'Player action':20,'Observed result':15};
  if(clock)parts['Time pressure']=15;
  if(change)parts['Changed course']=15;
  if(second)parts['Second consequence']=10;
  const points=Object.values(parts).reduce((a,b)=>a+b,0);
  const tick=proof.at(-1).tick;
  const from=Math.max(0,proof[0].tick-at(1.2)),to=Math.min(at(C.sunset),tick+at(1));
  const [line,question,answers]=copy;
  out.push({variant,theme,from,to,match,trip,facts:{tick,crab,other:other??null,wave:wave??null,trip:trip??null},line,question,answers,
   interest:{title,points,parts,proof}});
 }

 // A second shell offshore alone is insufficient. Both countdowns must
 // still be running at the first grab and the first landing must be real.
 const offshore=all('current_offshore').filter(e=>e.deadline);
 for(const a of offshore){
  const b=offshore.find(e=>e.wave===a.wave&&e.crab!==a.crab);
  if(!b||a.tick!==b.tick)continue;
  const grab=log.find(e=>e.type==='crab_pick'&&e.current===a.wave&&e.tick>a.tick&&[a.crab,b.crab].includes(e.crab));
  if(grab?.crab!==a.crab||grab.tick>=Math.min(a.deadline,b.deadline))continue;
  const saved=log.find(e=>e.type==='current_drop'&&e.from===a.from&&e.crab===a.crab&&e.pick===grab.tick&&e.dry&&!e.forced);
  const other=log.find(e=>e.from===b.from&&e.crab===b.crab&&(e.type==='current_lost'||e.type==='current_drop'&&e.dry&&!e.forced));
  if(!saved||!other)continue;
  const name=cap(a.crab),friend=cap(b.crab),lost=other.type==='current_lost';
  const urgent=a.deadline<b.deadline?name:friend;
  const result=lost?friend+' drifted out of reach.':friend+' made it back too.';
  offer('rescue order','Two crabs in the current',a.crab,[
   step(a,'Both were offshore. '+urgent+' had less time.'),
   step(grab,'You reached for '+name+' first.'),
   ...[step(saved,name+' landed on dry sand.'),step(other,result)].sort((u,v)=>u.tick-v.tick)
  ],[name+' and '+friend+' were both drifting out. '+urgent+' had less time. '+(lost?'You got '+name+' back. '+result:'You got them both back.'),
    'What made you reach for '+name+' first?',['The countdown','I thought I could get both','It was closer','I only saw one']],
   {other:b.crab,clock:true,second:true,wave:a.wave,theme:'loss'});
 }

 // Separate a player choosing a recipient from Yellow's default itinerary.
 const helps=all('food_help'),fed=all('food_shared'),requests=all('berry_requests');
 for(const ask of requests){
  const meal=fed.find(e=>e.trip===ask.trip&&e.both);
  if(!meal)continue;
  const help=helps.find(e=>e.trip===ask.trip&&e.method==='feed');
  const redirect=log.findLast(e=>e.type==='food_target'&&e.trip===ask.trip);
  const took=log.find(e=>e.type==='food_taken'&&e.trip===ask.trip);
  const tap=redirect?.by==='tap'&&took&&took.recipient!==meal.recipient&&redirect.recipient===meal.recipient&&redirect.tick>took.tick;
  if(!help&&!tap)continue;
  const action=help?log.find(e=>e.type==='food_lift'&&e.tick===help.from&&e.trip===ask.trip):redirect;
  if(!action||(tap?action.tick-took.tick:action.tick-ask.tick)>at(3)||meal.tick-ask.tick>at(12))continue;
  const crab=meal.recipient,other=crab==='coral'?'teal':'coral',name=cap(crab),friend=cap(other);
  const earlier=help&&helps.findLast(e=>e.trip===ask.trip-1&&meal.tick-e.tick<=at(19));
  const bothAsked=earlier&&requests.some(r=>r.trip===earlier.trip)&&fed.some(e=>e.trip===earlier.trip&&e.both);
  const repeat=bothAsked&&earlier.method==='feed'&&earlier.recipient===crab&&!ask.served[other];
  const changed=help&&earlier&&['dig','move'].includes(earlier.method);
  const split=bothAsked&&earlier.method==='feed'&&earlier.recipient===other;
  const committed=help?.action??action.tick;
  const clock=C.waves.some(w=>at(w.start)>=committed&&at(w.start)-committed<=at(2));
  const pre=changed||split||repeat?[step(earlier,(earlier.method==='feed'?'You fed ':'Yellow brought a berry to ')+cap(earlier.recipient)+'.')]:[];
  const proof=[...pre,step(ask,'Teal and Coral asked for the same berry.'),
   step(action,help?'You picked up the berry.':'You called Yellow away from '+friend+'.'),step(meal,name+' got this berry.')];
  const match=help&&helps.indexOf(help)<2?['food',changed?'changed approach':'feed']:null;
  // A two-trip story replaces its shorter, first-delivery version.
  if(pre.length&&out.at(-1)?.trip===earlier.trip&&out.at(-1).variant==='first helping')out.pop();
  let copy,title,variant;
  if(changed){
   title='Make a path or take over';variant='changed approach';
   copy=[(earlier.method==='dig'?'Yellow went through the gap you dug':'You moved the berry within reach')+' and '+(earlier.method==='dig'?'brought':'Yellow brought')+' a berry to '+cap(earlier.recipient)+'. '+(clock?'Just before the next wave, you':'Then you')+' carried a berry straight to '+name+'.',
    'What changed between those two trips?',['The tide was coming','I wanted to help differently','Just experimenting']];
  }else if(tap){
   title='A delivery redirected';variant='called over';
   copy=['Yellow was taking the berry to '+friend+'. You tapped '+name+', and Yellow turned and fed '+name+' instead.',
    'What caught your eye about '+name+' just then?',['I wanted it to get a turn','I was curious','I just tapped']];
  }else if(repeat){
   title='A second helping';variant='seconds';
   copy=['Teal and Coral both asked again. You brought another berry to '+name+' while '+friend+' was still waiting for a first one.',
    'What drew you back to '+name+'?',['I had a favourite','It was closer','I lost track']];
  }else if(split){
   title='Taking turns';variant='turns';
   copy=['Teal and Coral both asked each time. You brought a berry straight to '+friend+', then another to '+name+'.',
    'How did you decide who got the next berry?',['I wanted it to get a turn','It was closer','I lost track']];
  }else{
   title='One berry, two requests';variant='first helping';
   copy=['Teal and Coral both asked. You carried the berry straight to '+name+'.','What tipped it toward '+name+'?',
    ['I had a favourite','It was closer','I just grabbed it']];
  }
  offer(variant,title,crab,proof,copy,{other,clock,change:changed||tap,second:repeat||split,match,trip:ask.trip});
 }
 // A blocked route is only a tradeoff if this pour really screened Yellow
 // and the same trip stayed blocked through that wave.
 for(const end of all('still_blocked')){
  const block=log.find(e=>e.type==='food_blocked'&&e.trip===end.trip&&e.tick===end.from&&e.leg==='out');
  const cover=waves.find(w=>w.wave===end.wave)?.crabs.find(c=>c.id==='yellow'&&c.protected);
  if(!block||!cover?.built||cover.built>block.tick||block.tick-cover.built>at(2)||end.tick-block.tick>at(14))continue;
  const pour=log.find(e=>e.type==='pour'&&e.tick===cover.built);
  const berry=log.find(e=>e.type==='food_ready'&&e.trip===end.trip);
  if(!pour||!berry||berry.tick>block.tick||log.some(e=>e.trip===end.trip&&['food_taken','food_lift'].includes(e.type)&&e.tick<=end.tick))continue;
  offer('blocked','Shelter or a path to food','yellow',[step(pour,'You poured the bank that screened Yellow.'),step(block,'Yellow couldn’t find a path to the berry.'),step(end,'Yellow stayed dry. The route was still closed.')],
   ['The bank you built kept Yellow dry. When the water went out, Yellow still couldn’t reach the berry.',
    'Seeing where Yellow got stuck, what would you do with that bank next?',['Keep the bank intact','Dig a doorway','I hadn’t seen the berry']],
   {second:true,match:['food','blocked'],trip:end.trip,wave:end.wave});
 }

 // No account of what the player intended. Check the next actual wave,
 // discarding intervening grabs and changes in the relevant doorway.
 for(const ask of thoughts.filter(e=>e.reason==='view'&&e.crab==='coral')){
  const move=log.find(e=>e.type==='crab_drop'&&e.crab==='coral'&&e.from>ask.tick&&e.tick<=ask.tick+at(4)&&!e.current&&!forced(e.tick)&&Math.abs(e.dz)>=12);
  if(!move)continue;
  const w=nextWave(move),contact=w?.crabs.find(c=>c.id==='coral');
  if(!contact||contact.lifted||log.some(e=>e.crab==='coral'&&e.tick>move.tick&&e.tick<w.tick&&['crab_pick','crab_gone','crab_drowned'].includes(e.type)))continue;
  const near=move.dz<0;
  const action=near?'You moved Coral closer to the water.':'You carried Coral farther inland.';
  const result=contact.hit?'The next wave reached Coral.':contact.protected?'The bank kept Coral dry.':'The next wave didn’t reach Coral.';
  offer(near?'closer to sea':'inland','A sea view before high water','coral',
   [step(ask,ask.text),step(move,action),step(w,result)],
   ['Coral asked to be by the sea. '+action+' '+result,near?'How did you pick a spot with the wave coming?':'What made you take Coral the other way?',
    ['The view','Keeping Coral dry','I was testing the water','I missed the request']],{clock:true,wave:w.wave});
 }
 for(const opened of all('room_opened').filter(e=>e.crab==='teal'&&e.by==='dig')){
  const ask=thoughts.findLast(e=>e.crab==='teal'&&e.tick>=opened.from&&e.tick<opened.tick&&['closed','shared','air'].includes(e.reason));
  const w=nextWave(opened);
  const dig=log.findLast(e=>e.type==='dig'&&e.tick>ask?.tick&&e.tick<=opened.tick&&e.removed>0);
  if(!ask||!w||!dig||opened.tick-ask.tick>at(6)||log.some(e=>e.crab==='teal'&&e.tick>=opened.tick&&e.tick<w.tick&&['crab_pick','room_closed','crab_drowned'].includes(e.type)))continue;
  const ran=log.find(e=>e.type==='teal_exit'&&e.tick>=opened.tick&&e.tick<w.tick);
  if(!ran)continue;
  const wet=w.crabs.find(c=>c.id==='teal').hit;
  const result=wet?'The next wave reached Teal.':'The next wave missed Teal.';
  offer('open door','An exit before the wave','teal',[step(ask,ask.text),step(dig,'You dug through the sand.'),step(ran,'Teal ran through the opening.'),step(w,result)],
   ['Teal asked for a way out. You dug a door, and Teal ran out. '+result,'How did you decide when to let Teal out?',
    ['Teal wanted out','I had time to rebuild','I was testing the water']],{clock:true,second:true,wave:w.wave});
 }

 // Staying in a room is passive. Require a new stroke after Teal's
 // request, and trace the crest that actually kept the water out to it.
 for(const end of all('still_inside')){
  const cover=waves.find(w=>w.wave===end.wave)?.crabs.find(c=>c.id==='teal'&&c.protected);
  if(!cover?.built||cover.built>=at(end.wave)||at(end.wave)-cover.built>at(5))continue;
  const pour=log.find(e=>e.type==='pour'&&e.tick===cover.built);
  const stroke=log.findLast(e=>e.type==='pour'&&e.down&&e.tick<=cover.built);
  const ask=thoughts.findLast(e=>e.crab==='teal'&&e.reason==='air'&&e.tick>=end.closed&&e.tick<stroke?.tick);
  if(!ask||!pour||pour.tick-ask.tick>at(4)||cover.built-stroke.tick<at(.35))continue;
  offer('reinforced','An exit or a dry room','teal',[
   step(ask,ask.text),step(pour,'You added sand in the wave’s path.'),step(end,'The bank kept Teal dry. The room still had no exit.')],
   ['Teal asked for a way out. You added sand, and the bank kept Teal dry. The room was still closed.',
    'What did you want to happen after the water went out?',['Open it later','Keep the shelter','I missed Teal asking']],
   {clock:true,second:true,wave:end.wave});
 }

 // A closure during a surge can trap water even if the player was
 // trying to stop it. It is the closure, never inaction, that qualifies.
 for(const end of log.filter(e=>e.type==='crab_drowned'||e.type==='crab_rescued')){
  const pool=log.find(e=>e.type==='room_flooded'&&e.crab===end.crab&&e.tick===end.from);
  const seal=log.find(e=>e.type==='room_closed'&&e.crab===end.crab&&e.tick===pool?.from&&e.cause==='pour');
  if(!seal||pool.tick-seal.tick>at(2))continue;
  const wet=log.findLast(e=>e.type==='crab_splash'&&e.crab===end.crab&&e.tick<=seal.tick&&seal.tick-e.tick<=at(4));
  if(!wet)continue;
  const name=cap(end.crab),loss=end.type==='crab_drowned',lift=end.by==='carry',dig=end.by==='dig';
  const variant=loss?'trapped underwater':lift?'lifted out':'water drained';
  const result=loss?name+' went under.':lift?'You lifted '+name+' out.':dig?'You dug the wall open and the water drained.':'The water drained away.';
  offer(variant,'Water inside the room',end.crab,[
   step(wet,'Water reached '+name+'.'),step(seal,'Your pour closed the last opening.'),
   step(pool,'Water pooled inside.'),step(end,result)],
   ['The wall closed with water inside. '+result,loss?'What did you expect the water to do when the room closed?':lift?'What made you grab '+name+' instead of opening the wall?':dig?'What made you cut the wall open instead of lifting '+name+' out?':'What did you think would happen to the water?',
    loss||!dig&&!lift?['I thought it would drain','I didn’t see the water','I was experimenting']:
    [dig?'I wanted a way out for everyone':'I wanted to keep the wall','It seemed fastest','I just reacted']],
   {match:['flood',variant],clock:true,second:true,change:dig,theme:'loss'});
 }

 // Simultaneous damage from the runner and another crab. Only count
 // repeated work in the damaged path *after* the new dent was made.
 const hit=log.find(e=>e.type==='event_end'&&e.kind==='kid');
 if(hit?.affected.length&&log.at(-1).tick>=hit.tick+at(C.repairSeconds)){
  const zone=dilate(hit.affected,C.dilate),end=hit.tick+at(C.repairSeconds);
  const after=log.filter(e=>e.tick>=hit.tick&&e.tick<end);
  const dent=after.find(e=>e.type==='crab_trample'&&!zone.has(cell(e.x,e.z))&&e.mass>0);
  const ps=after.filter(e=>e.type==='pour'&&e.tick>dent?.tick&&zone.has(cell(e.x,e.z)));
  const poured=after.filter(e=>e.type==='pour');
  const mass=ps=>ps.reduce((sum,p)=>sum+p.amount,0);
  if(hit.removed>=C.MIN_MASS&&ps.length>=HZ&&mass(poured.filter(p=>zone.has(cell(p.x,p.z))))>=C.repair*mass(poured))offer('fixation','Two places to repair',dent.crab,
   [step(hit,'The runner cut through the sand.'),step(dent,cap(dent.crab)+' dented sand outside that path.'),step(ps.at(-1),'You kept pouring in the runner’s path.')],
   [null,'When there were two places to repair, what kept bringing you back to that path?'],
   {match:['after_kid','fixation'],theme:'loss',second:true});
 }
 const leave=log.find(e=>e.type==='crab_leave');
 if(leave){
  const own=log.filter(e=>e.crab===leave.crab&&e.tick>=leave.tick),name=cap(leave.crab);
  const hand=own.find(e=>e.type==='crab_drop'&&e.from>=leave.tick&&!e.current&&!forced(e.tick)&&e.dz<=-C.toward);
  const block=own.filter(e=>e.type==='crab_blocked'&&e.fresh);
  const bank=log.find(e=>e.tick>=leave.tick&&e.type==='pour'&&e.leaverDistance!=null&&e.leaverDistance<=C.toward);
  if(hand){
   const pick=own.find(e=>e.type==='crab_pick'&&e.tick===hand.from);
   if(pick)offer('carried to the water','Help a crab leave',leave.crab,[step(leave,name+' set off toward the sea.'),step(pick,'You picked up '+name+'.'),step(hand,'You set '+name+' down closer to the sea.')],
    [null,'What made you take '+name+' toward the water just then?'],{match:['leaver','carried to the water'],clock:true});
  }else if(bank&&block.filter(e=>e.tick>=bank.tick).length>=C.blocks){
   offer('walled in','Stay or go',leave.crab,[step(leave,name+' headed for the sea.'),step(bank,'You poured nearby.'),step(block.at(-1),name+' kept meeting new sand on the way.')],
    [name+' was trying to leave. You poured nearby and '+name+' kept bumping into the new wall.','What were you hoping would happen when '+name+' reached the wall?'],{match:['leaver','walled in'],clock:true});
  }
 }
 return out.sort((a,b)=>b.interest.points-a.interest.points||a.from-b.from);
}
