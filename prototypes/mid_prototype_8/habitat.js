import {C,N,M,HZ,SIZE,distance,fixed} from './config.js';

// A diagonal chain of high cells blocks a four-way escape. Count that chain
// as one wall. The lower sand skirt never joins two walls by itself.
export function banks(a,previous){
 const ids=new Int32Array(SIZE),sizes=[],joined=[];
 const queue=new Int32Array(SIZE);
 let count=0,nearest=M;
 for(let i=0;i<SIZE;i++){
  if(a[i]<C.H_CLIMB||ids[i])continue;
  const id=sizes.length+1,older=new Map();
  let n=1;
  ids[i]=id;queue[0]=i;
  for(let k=0;k<n;k++){
   const j=queue[k],x=j%N;
   const old=previous?.[j];
   if(old)older.set(old,(older.get(old)||0)+1);
   nearest=Math.min(nearest,Math.floor(j/N));
   for(let v=-N;v<=N;v+=N)for(let u=-1;u<=1;u++){
    const q=j+v+u;
    if(x+u<0||x+u>=N||q<0||q>=SIZE||ids[q]||a[q]<C.H_CLIMB)continue;
    ids[q]=id;queue[n++]=q;
   }
  }
  const linked=[...older.values()].filter(n=>n>=6).length;
  if(linked>1)joined.push(id);
  count+=n;sizes.push(n);
 }
 return {ids,count,sizes,nearest:count?nearest:null,joined};
}
const tenth=x=>Math.round(x*10)/10;
const present=c=>c.state!=='carried'&&c.state!=='gone';
export function company(others,c){
 return others.length===2?fixed(others.reduce((d,k)=>d+distance(c,k),0)/2):null;
}
export function sampleHome(s,snap){
 const walls=banks(s.a,s.lastBank);
 s.lastBank=walls.ids;
 const poured=new Set();
 for(let i=s.events.length-1;i>=0&&s.events[i].tick>s.tick-HZ;i--){
  const e=s.events[i];
  if(e.type==='pour')for(const j of e.walls||[])poured.add(walls.ids[j]);
 }
 const joins=walls.joined.filter(id=>poured.has(id)).length;
 if(joins)s.log('wall_join',{joins,from:s.tick-HZ});
 const crabs=s.crabs.filter(present);
 const groups=new Map();
 for(const c of crabs)if(c.room!=null){
  if(!groups.has(c.room))groups.set(c.room,[]);
  groups.get(c.room).push(c.id);
 }
 const rooms=[...groups.values()],inside=rooms.flat().length;
 const pattern=crabs.length<3?null:!inside?'open':inside<3?'partial':rooms.length===1?'shared':rooms.length===3?'separate':'mixed';
 const gaps=crabs.flatMap((c,i)=>crabs.slice(i+1).map(b=>distance(c,b)));
 const largest=walls.sizes.reduce((max,n)=>Math.max(max,n),0);
 let z=0;
 for(const p of snap.structures)z+=p.centroid.z*p.mass;
 const mass=snap.structures.reduce((sum,p)=>sum+p.mass,0);
 const shore=mass?tenth(z/mass):null;
 const cells=walls.count;
 const info={tick:s.tick,pattern,rooms,inside,empty:Math.max(0,(s.roomCount||0)-groups.size),
  crabZ:Object.fromEntries(crabs.map(c=>[c.id,tenth(c.z)])),
  meanGap:gaps.length?tenth(gaps.reduce((a,b)=>a+b,0)/gaps.length):null,
  farthest:gaps.length?tenth(Math.max(...gaps)):null,closest:gaps.length?tenth(Math.min(...gaps)):null,
  shore,front:walls.nearest,wallCells:cells,parts:walls.sizes.length,substantial:walls.sizes.filter(n=>n>=6).length,share:cells?fixed(largest/cells):null,
  joins,disturbance:s.wave?'wave':s.active?'runner':s.tick>=C.leave*HZ?'departure':null};
 snap.home=info;
}
