import {C,HZ,at,cell} from './config.js';
import {dilate} from './metrics.js';

// The only input is the simulation event stream. This reader also runs on
// a growing log, so evidence is stamped when it becomes knowable.
export const lenses={
 ownership:{
  name:'Ownership',title:'How might they organise a team’s work?',
  work:['Give each person a distinct part','Share responsibility for one solution','No consistent preference'],
  play:['Spread the crabs out','Bring the crabs together'],
  other:'Separate rooms could limit flood damage. A shared wall could simply be quicker to draw.',
  use:['Find out how much of a project one person can own from start to finish.','Look at how often the team solves problems together and how it shares responsibility.'],
  rule:'A carry must change the average gap by at least six cells. The two neighbours stay fixed at pickup for this calculation. Count one move per crab per building phase. A room closed by pouring can count once after three calm snapshots if there was no pickup in this phase. Phases restart after the second wave and the runner.',
  predict:['the next qualifying carry increases spacing','the next qualifying carry reduces spacing'],cue:'carry'
 },
 priority:{
  name:'First move',title:'Who or what gets their attention first?',
  work:['Check in with people directly','Change the conditions around them','No consistent preference'],
  play:['Touch a crab first','Work on the sand first'],
  other:'A tap can be curiosity. Pouring first may reflect the tutorial or a wall already in progress.',
  use:['Explore how much direct contact with the people using their work they want.','Explore whether they like improving a process that helps many people at once.'],
  rule:'Count the opening gesture and the first fresh gesture within five seconds of each wave ending. A stroke needs half a second. A lift or a tap counts once. During a flood the choice is lifting the crab or cutting a drain.',
  predict:['the next fresh move after a wave is a crab touch','the next fresh move after a wave is a sand stroke'],cue:'wave'
 },
 recovery:{
  name:'Setbacks',title:'When work breaks, what takes priority?',
  work:['Restore what was working','Redirect effort to a new approach','No consistent preference'],
  play:['Return to the damage','Build away from it'],
  other:'The gap might already be where they were working. A new location might just be drier.',
  use:['Check whether a role leaves room to maintain and improve work after launch.','Explore whether the team can change direction when an approach breaks down.'],
  rule:'After meaningful damage, compare the first second of fresh pouring with the last three seconds of pours before the hit. Count returns at 60% or more in the damage zone and shifts at 20% or less. Require a change of at least 20 points after waves. A smaller shift after the runner carries less weight. Continuing the same stroke, small losses and mixed responses are skipped.',
  predict:['the next shift in focus targets damage','the next shift in focus goes elsewhere'],cue:'repair'
 },
 timing:{
  name:'Timing',title:'When might they step in to manage a risk?',
  work:['Put safeguards in place early','Intervene as a problem unfolds','No consistent preference'],
  play:['Block a wave in advance','Catch a moving crab'],
  other:'The player might have been learning the controls. The same bank can also serve as a room.',
  use:['Explore how much time a team can spend preventing incidents.','Explore roles where the team can act quickly when a live problem appears.'],
  rule:'Use the first verified intervention per wave. A newly drawn bank must stop water at a crab that was in range. Alternatively the player has to catch a crab in the rip with fresh sand or drag it to dry ground. Reused walls, splashes, unattended losses and forced drops add nothing.',
  predict:['the next intervention is a bank built before the wave','the next intervention happens after the pull starts'],cue:'tide'
 },
 food:{
  name:'Food',title:'How might they help a teammate finish a task?',
  work:['Remove obstacles so others can finish','Step in and do the work directly','No consistent preference'],
  play:['Clear the way for Yellow','Help with the delivery'],
  other:'A gap can let the tide in. Moving the berry may have felt faster or safer. The player may also have been testing the controls.',
  use:['Ask about a time they enjoyed making a task easier for someone else to do independently.','Ask how they decide when to take on part of a teammate’s task themselves.'],
  rule:'One choice per completed meal. Count a gap Yellow crossed after being blocked or a berry moved into reach. Count a direct handoff or a lift that put Yellow within reach of food or a friend. Ignore unattended trips, missed meals, forced releases and deliveries when Yellow was unavailable.',
  predict:['the next assisted meal starts with clearing the way','the next assisted meal involves direct help'],cue:'meal'
 },
 feedback:{
  name:'Feedback',title:'What if someone wants a different outcome?',
  work:['Revise the plan around a request','Keep the original plan in place','No consistent preference'],
  play:['Help the crab get out','Keep the crab inside or inland'],
  other:'The player might be protecting the crab from a wave or trying to see what happens next.',
  use:['Explore how directly the people affected by a project can change its direction.','Explore how much responsibility they want for holding a project to its original goal.'],
  rule:'Count a deliberate carry toward or away from the sea once per departure attempt. For Teal’s exit request, count opening the room or adding a fresh wall nearby. Waiting, unassisted escapes and automatic drops supply no evidence.',
  predict:['the next carry of the leaver goes seaward','the next carry of the leaver goes inland'],cue:'exit'
 }
};

// H (work preference) → S (round strategy) → Dᵢ (choice given opportunity i).
// S is shared across decisions. Evidence can sharpen S without making H certain.
export const prior=[1/3,1/3,1/3];
export const transfer=[
 [.68,.10,.22],
 [.10,.68,.22],
 [.22,.22,.56]
];
// P(first pole | strategy, cue). Second pole is its complement.
// The third strategy varies between choices with no directional bias.
export const likelihoods={
 carry:[.72,.28,.5],layout:[.65,.35,.5],
 opening:[.55,.45,.5],wave:[.70,.30,.5],rescue:[.73,.27,.5],
 repair:[.73,.27,.5],continuity:[.56,.44,.5],
 meal:[.68,.32,.5],tide:[.69,.31,.5],exit:[.73,.27,.5],door:[.63,.37,.5]
};
const total=xs=>xs.reduce((a,b)=>a+b,0);
const dot=(xs,ys)=>total(xs.map((v,i)=>v*ys[i]));
const norm=xs=>xs.map(v=>v/total(xs));
const rank=row=>row[0]>Math.max(row[1],row[2])+1e-9?0:row[1]>Math.max(row[0],row[2])+1e-9?1:null;

export function inferPlayer(key,choices,link=true){
 const table=link?transfer:transfer.map(()=>prior);
 const like=[1,1,1];
 const steps=[];
 let work=prior,play=prior;
 for(const e of choices){
  if(e.key!==key)continue;
  const row=likelihoods[e.cue].map(v=>e.side===0?v:1-v);
  const predicted=dot(play,row),before=work;
  for(let i=0;i<3;i++)like[i]*=row[i];
  work=norm(table.map((row,h)=>prior[h]*dot(row,like)));
  play=norm(like.map((v,s)=>v*total(table.map((row,h)=>row[s]*prior[h]))));
  steps.push({id:e.id,before,work,play,predicted});
 }
 const next=dot(play,likelihoods[lenses[key].cue]);
 return {work,play,steps,next,lead:rank(work),strategy:rank(play)};
}

const cap=s=>s[0].toUpperCase()+s.slice(1);
const forced=new Set([C.kid,C.leave,C.sunset].map(at));
const phase=t=>t<at(C.seaEnd)?0:t<at(C.kidEnd)?1:2;
const pct=n=>Math.round(100*n)+'%';
const isHand=e=>e.type==='crab_pick'||e.type==='crab_tap';

export function playReader(){
 const choices=[],moved=new Set(),placed=new Set(),closed=new Set(),layouts=new Set();
 let cursor=0,first={start:0,end:at(C.waves[0].start),cue:'opening'},stroke=0,run=null;
 let damage=null,depart=null,door=null,lastRescue=-Infinity;
 const meals=new Set(),pours=[],intervened=new Set(),tests=new Map();
 function add(e,key,cue,side,text){
  choices.push({id:key+'-'+e.tick+'-'+choices.length,tick:e.tick,key,cue,side,text});
 }
 function read(e){
  const t=e.tick,p=phase(t);
  if(e.type==='event_start'&&['kid','sea'].includes(e.kind)){
   first=damage=null;run=null;
   if(e.kind==='kid')door=null;
  }
  if(e.type==='event_end'&&['kid','sea'].includes(e.kind)){
   const sea=e.kind==='sea';
   if(sea)first={cue:'wave',start:t,end:t+at(5)};
   if(e.removed>=C.MIN_MASS&&e.affected?.length){
    const start=at(sea?e.wave:C.kid);
    const before=pours.filter(a=>a.tick<start&&a.tick>=start-at(20)).slice(-3*HZ);
    if(before.length>=HZ)damage={start:t,end:t+at(5),before,after:[],hit:e,ready:false};
   }
  }
  if(e.type==='food_lift')first=null;
  if(e.type==='food_help'&&!meals.has(e.trip)){
   const who=cap(e.recipient);
   const what={
    feed:'Handed a berry straight to '+who+'.',
    lift:'Carried Yellow part of the way. The berry reached '+who+'.',
    dig:'Yellow used the opening you dug and brought a berry to '+who+'.',
    move:'Moved a blocked berry into reach. Yellow took it to '+who+'.'
   }[e.method];
   if(what){
    meals.add(e.trip);
    add(e,'food','meal',['dig','move'].includes(e.method)?0:1,what);
   }
  }
  if(e.type==='wave_test')tests.set(e.wave,t);
  const lift=e.type==='current_drop'&&e.rip&&e.dry&&!e.forced;
  const bank=e.type==='current_stop'&&e.rip&&e.fresh;
  if((lift||bank)&&!intervened.has(e.wave)){
   add(e,'timing','tide',1,lift?'Carried '+cap(e.crab)+' out of the current onto dry sand.':'New sand caught '+cap(e.crab)+' as the water pulled it out.');
   intervened.add(e.wave);
  }
  if(e.type==='event_end'&&e.kind==='sea'&&!intervened.has(e.wave)){
   const previous=C.waves.findLast(w=>w.start<e.wave);
   const since=previous?at(previous.start+C.waveSeconds):0;
   const safe=e.crabs?.find(c=>c.protected&&c.built>since&&c.built<at(e.wave)&&
    pours.filter(a=>a.tick>since&&a.tick<at(e.wave)&&Math.abs(a.tick-c.built)<HZ/2).length>=HZ/2);
   if(safe){
    const tested=tests.get(e.wave)<safe.built;
    add(e,'timing','tide',0,tested?'After a test wave, a new bank kept '+cap(safe.id)+' dry.':'A bank poured before the wave kept '+cap(safe.id)+' dry.');
    intervened.add(e.wave);
   }
  }
  if(e.current)first=null;
  if(e.type==='crab_rescued'&&['dig','carry'].includes(e.by)&&t-lastRescue>HZ){
   add(e,'priority','rescue',e.by==='carry'?0:1,e.by==='carry'?'Lifted '+cap(e.crab)+' out of the flood.':'Cut a drain while '+cap(e.crab)+' was trapped.');
   lastRescue=t;first=null;door=null;
  }
  if(e.type==='pour'||e.type==='dig'){
   stroke=e.down?1:stroke+1;
   if(e.type==='pour'){
    pours.push(e);
    if(damage&&t>damage.start&&t<=damage.end){
     if(e.down)damage.ready=true;
     if(damage.ready&&damage.after.push(e)===HZ){
      const {before,after,hit}=damage;
      const zone=dilate(hit.affected,C.dilate);
      const share=arr=>total(arr.map(a=>zone.has(cell(a.x,a.z))?a.amount:0))/total(arr.map(a=>a.amount));
      const now=share(after),then=share(before);
      const side=now>=C.repair?0:now<=C.builtOn?1:null;
      const delta=side===0?now-then:then-now;
      if(side!=null&&(hit.kind==='kid'||delta>=.2)){
       const who=hit.kind==='kid'?'the runner':'the wave';
       add(e,'recovery',delta>=.2?'repair':'continuity',side,pct(now)+' of fresh sand landed in the gap after '+who+', versus '+pct(then)+' there before.');
      }
      damage=null;
     }
    }
   }
  }
  if(first&&t>first.start&&t<=first.end&&t>lastRescue+HZ){
   const hand=isHand(e),sand=e.type==='pour'||e.type==='dig';
   if(sand&&e.down)first.fresh=t;
   if(hand||sand&&first.fresh&&stroke===HZ/2){
    const when=first.cue==='opening'?'Opening move':'First new move after wave '+(C.waves.findIndex(w=>at(w.start+C.waveSeconds)===first.start)+1);
    const what=hand?(e.type==='crab_tap'?'tapped ':'picked up ')+cap(e.crab):e.type==='dig'?'dug into the sand':'poured sand';
    add(e,'priority',first.cue,hand?0:1,when+' · '+what+'.');
    first=null;
   }
  }

  if(e.type==='crab_pick')moved.add(p);
  if(e.type==='crab_leave'||e.type==='crab_retry')depart=e;
  if(e.type==='crab_drop'&&!e.current&&!forced.has(t)&&e.displacement>=C.toward&&e.from!==lastRescue){
   if(t>=at(C.leave)){
    if(depart&&depart.crab===e.crab&&e.from>=depart.tick&&Math.abs(e.dz)>=C.toward){
     const where=e.dz<0?'toward the sea':'inland';
     add(e,'feedback','exit',e.dz<0?0:1,'On attempt '+depart.attempt+', carried '+cap(e.crab)+' '+Math.round(Math.abs(e.dz))+' cells '+where+'.');
     depart=null;
    }
   }else{
    const id=p+'-'+e.crab;
    if(!placed.has(id)&&!layouts.has(p)&&Math.abs(e.gapChange)>=C.toward){
     const apart=e.gapChange>0;
     add(e,'ownership','carry',apart?0:1,'Moved '+cap(e.crab)+' '+Math.abs(e.gapChange).toFixed(1)+' cells '+(apart?'farther from':'closer to')+' the others on average.');
     placed.add(id);
    }
   }
  }
  if(e.type==='room_closed'&&e.cause==='pour'&&stroke>=HZ/2)closed.add(p);
  if(e.type==='snapshot'&&e.home){
   const f=e.home;
   if(f.disturbance||!['separate','shared'].includes(f.pattern)||!closed.has(p)||moved.has(p)||layouts.has(p))run=null;
   else{
    if(!run||run.pattern!==f.pattern||run.phase!==p)run={pattern:f.pattern,phase:p,start:t};
    if(t-run.start>=2*HZ){
     const split=f.pattern==='separate';
     add(e,'ownership','layout',split?0:1,split?'Built three occupied rooms without a carry.':'Enclosed all three together without a carry.');
     layouts.add(p);
    }
   }
  }
  if(e.type==='crab_thought'&&e.crab==='teal'&&e.reason==='closed'&&t<at(C.leave))door=e;
  if(e.type==='room_flooded'&&e.crab==='teal')door=null;
  if(door&&t>door.tick&&t<=door.tick+at(10)&&t<at(C.leave)){
   if(e.type==='room_opened'&&e.crab==='teal'){
    if(e.by==='dig')add(e,'feedback','door',0,'Dug an opening after Teal asked for a door.');
    door=e.by==='carry'?{tick:door.tick,lift:true}:null;
   }else if(door.lift){
    if(e.type==='crab_drop'&&e.crab==='teal'){
     if(e.displacement>=C.toward&&!forced.has(t))door.dropped=t;
     else door=null;
    }else if(door.dropped&&e.type==='snapshot'&&e.home){
     if(e.home.crabZ.teal!=null&&!e.home.rooms.some(g=>g.includes('teal')))
      add(e,'feedback','door',0,'Moved Teal outside after it asked for a door.');
     door=null;
    }
   }else if(e.type==='pour'&&e.down)door={...door,fresh:true,near:0};
   else if(e.type==='pour'&&door.fresh&&e.nearest==='teal'&&e.distance<=C.R_HOME&&e.walls?.length&&++door.near>=6){
    add(e,'feedback','door',1,'Added wall near Teal after it asked for a door.');
    door=null;
   }
  }
 }
 return {advance(events,until=Infinity){
  while(cursor<events.length&&events[cursor].tick<=until)read(events[cursor++]);
  return choices;
 }};
}
