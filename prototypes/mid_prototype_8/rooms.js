import {say} from './personality.js';
import {C,HZ,N,M,SIZE,cell,at,distance} from './config.js';

// Escape paths use the full grid. A wall well outside the nine shelter
// rays still counts. Inspect open space once per connected region.
const dirs=[1,-1,N,-N];
export function chambers(s){
 const {a,water,pool,tick}=s;
 const queue=s.queue??=new Int32Array(SIZE),seen=s.visited??=new Uint8Array(SIZE);
 seen.fill(0);
 const places=new Map();s.roomCount=0;
 function fill(i){
  if(a[i]>=C.H_CLIMB)return null;
  let size=1,open=false,deep=0,retained=0,volume=0;
  queue[0]=i;seen[i]=1;
  for(let head=0;head<size;head++){
   const j=queue[head],x=j%N;
   if(x===0||x===N-1||j<N||j>=SIZE-N)open=true;
   if(water[j]>=C.poolDepth)deep++;
   volume+=water[j];retained+=pool[j];
   for(const d of dirs){
    const k=j+d;
    if(k<0||k>=SIZE||seen[k]||a[k]>=C.H_CLIMB||d===1&&x===N-1||d===-1&&!x)continue;
    seen[k]=1;queue[size++]=k;
   }
  }
  const depth=open?0:Math.max(Math.floor(retained/size),deep>=size*.3?Math.floor(volume/size):0);
  const room=open?null:{size,depth,id:i};
  if(room)s.roomCount++;
  for(let j=0;j<size;j++)pool[queue[j]]=depth;
  for(const c of s.crabs)if(seen[cell(c.x,c.z)]===1)places.set(c.id,room);
  for(let j=0;j<size;j++)seen[queue[j]]=2;
  return room;
 }
 // The exterior occupies almost the entire grid. Exclude it in one fill.
 for(let i=0;i<SIZE;i++){
  if(a[i]>=C.H_CLIMB){pool[i]=0;continue}
  if(!seen[i])fill(i);
 }
 for(const c of s.crabs){
  if(c.state==='gone')continue;
  const room=c.state==='carried'?null:places.get(c.id);
  const previous=c.roommates;
  c.room=room?.id??null;
  c.roommates=room?s.crabs.filter(k=>k!==c&&k.state!=='gone'&&k.state!=='carried'&&places.get(k.id)===room).length:0;
  if(room&&c.closed&&!!previous!==!!c.roommates)say(s,c,c.roommates?'shared':'closed',2);
  const facts={crab:c.id,x:c.x,z:c.z,state:c.state};
  if(room&&!c.closed){
   const shy=c.shy,placed=tick-(c.dropTick??-999)<=6;
   const guided=!placed&&shy&&tick-shy.tick<at(9)&&distance(c,shy)>=3&&
    distance(c,shy.origin)>shy.gap+2&&shy.tick>(c.dropTick||0);
   c.closed=tick;say(s,c,c.roommates?'shared':'closed',3);
   const cause=placed?'drop':tick-s.lastPour<=8?'pour':'terrain';
   s.log('room_closed',{...facts,cause,area:room.size,guideTick:guided&&cause==='pour'?shy.tick:null});
   if(c.mood!=='heart'||tick>c.moodUntil){c.mood='blocked';c.moodUntil=tick+at(1.25)}
  }else if(!room&&c.closed){
   s.log('room_opened',{...facts,from:c.closed,by:c.state==='carried'?'carry':tick-s.lastDig<=8?'dig':'terrain'});
   if(s.pantry&&c.id==='teal'&&c.state==='wander'&&tick-s.lastDig<=8&&!c.submerged){
    const cut=s.events.findLast(e=>e.type==='dig'&&e.removed>0);
    if(cut&&tick-cut.tick<=8){
     c.escape={x:cut.x,z:cut.z,until:tick+at(4)};
     say(s,c,'free',3,'An open door!');
     c.dashUntil=tick+at(2);
    }
   }
   c.closed=0;
  }
  if(room?.depth>=C.poolDepth){
   if(!c.submerged){
    c.submerged=tick;say(s,c,'danger',4,'Help!');
    s.log('room_flooded',{...facts,from:c.closed,depth:room.depth});
   }
  }else if(c.submerged){
   s.log('crab_rescued',{...facts,from:c.submerged,by:tick-s.lastDig<=8?'dig':'drained'});
   c.submerged=0;
  }
 }
}
export function roomStep(s){
 // Only a change in the passable terrain, water or a carry can change a room.
 if(s.tick%4===0&&(s.tick%HZ===0||s.dirty!==s.roomDirty||s.wave||s.roomCarry||s.active)){
  chambers(s);s.roomDirty=s.dirty;s.roomCarry=false;
 }
 for(const c of s.crabs)if(c.submerged&&s.tick-c.submerged>=C.breath*HZ){
  c.state='gone';c.goneAt=s.tick;c.drowned=true;c.retryAt=0;
  s.log('crab_drowned',{crab:c.id,x:c.x,z:c.z,state:c.state,from:c.submerged});
  c.submerged=0;
 }
}
