import {C,N,M,SIZE,at,clamp,cell,fixed,random} from './config.js';

// A moving ocean boundary feeds the grid. Local pressure can pass a low
// ridge or spread around its ends. A column behind a tall ridge stays dry.
export function breaker(s,spec){
 const peaks=new Float32Array(N),reach=new Float32Array(N);
 let mass=0;
 for(let i=0;i<SIZE;i++)mass+=s.a[i];
 const offset=random(s.seed,spec.start,0)*6;
 for(let x=0;x<N;x++){
  const current=.5+.5*Math.sin(x*.068+offset);
  reach[x]=fixed(spec.reach+6*Math.sin(.075*x+offset)+3*Math.cos(x*.223)+spec.drift*(x-52)*.18);
  peaks[x]=fixed(spec.head*(.91+.18*current));
 }
 return {spec,peaks,reach,mass,affected:new Set(),removed:0,settled:0,marks:{},start:s.tick,end:s.tick+at(C.waveSeconds),
  pressure:new Float32Array(SIZE),next:new Float32Array(SIZE),deposit:new Float32Array(SIZE),
  crabs:s.crabs.map(c=>({id:c.id,hit:false,screened:false,lifted:false}))};
}
export function waterStep(s,b){
 const u=clamp((s.tick-b.start)/(b.end-b.start)),rise=clamp(u/.43),ebb=clamp((u-.51)/.49);
 const {a,water,wet}=s,{spec,peaks,reach,deposit}=b;
 const front=rise*(1-ebb),energy=1-ebb*.75;
 const rows=Math.min(M,Math.ceil((spec.reach+21)*front));
 const loss=C.friction,side=C.lateral;
 const limits=b.limits??=new Int16Array(N);
 for(let x=0;x<N;x++)limits[x]=Math.ceil(reach[x]*front);
 // Four propagation substeps per tick. Damped sideways flow admits water
 // through breaches while leaving a wake behind even an open-ended wall.
 for(let pass=0;pass<4;pass++){
  const p=b.pressure,q=b.next;
  for(let x=0;x<N;x++)q[x]=rows&&peaks[x]*energy>a[x]?peaks[x]*energy:0;
  for(let i=N,z=1;z<rows;z++)for(let x=0;x<N;x++,i++){
   if(z>limits[x]){q[i]=0;continue}
   let h=p[i-N]-loss;
   if(x>0&&p[i-1]-side>h)h=p[i-1]-side;
   if(x<N-1&&p[i+1]-side>h)h=p[i+1]-side;
   if(z+1<rows&&p[i+N]-side>h)h=p[i+N]-side;
   q[i]=h>a[i]?Math.max(0,h-.095*a[i]):0;
  }
  b.pressure=q;b.next=p;
 }
 const p=b.pressure;
 let changed=false;
 for(let i=0;i<SIZE;i++){
  const depth=i<rows*N?Math.max(0,p[i]-a[i]):0;
  const old=water[i];
  // Surface pressure can fall in a tick. Water already in a hollow takes
  // time to drain, and a newly closed bank can retain it.
  const incoming=depth>.008?Math.min(255,Math.round(35+depth*440)):0;
  const residue=old-(ebb>0?16:3);
  water[i]=u===1?0:Math.max(incoming,residue>35&&a[i]<C.H_CLIMB?residue:0);
  if(water[i])wet[i]=255;
  if(!a[i])continue;
  const lip=i>=N&&i<rows*N&&p[i-N]>.09;
  if(!water[i]&&!lip)continue;
  const amount=Math.min(a[i],depth>0?(old?.004:.035)+.009*depth:.0014*p[i-N]);
  if(!amount)continue;
  a[i]-=amount;b.affected.add(i);b.removed+=amount;changed=true;
  const j=i+(ebb>0?-N:N);
  if(j>=0&&j<SIZE&&a[j]<C.H_SHELTER)deposit[j]+=amount*.34;
 }
 if(changed){
  for(let i=0;i<SIZE;i++)if(deposit[i]){
   a[i]+=deposit[i];b.settled+=deposit[i];deposit[i]=0;
  }
  s.dirty++;
 }
 s.actor={kind:'sea',u,level:front,number:C.waves.indexOf(spec)+1};
 // Compare the actual cell to the unobstructed depth at the very same time.
 for(const c of s.crabs){
  if(c.state==='gone')continue;
  const contact=b.crabs[c.i];
  if(c.state==='carried'){contact.lifted=true;continue}
  const x=Math.round(c.x),z=Math.round(c.z),i=cell(c.x,c.z);
  if(water[i]>=35+C.wetDepth*440){
   if(!contact.hit){
    contact.hit=true;contact.tick=s.tick;contact.x=c.x;contact.z=c.z;
    s.log('crab_splash',{crab:c.id,state:c.state,x:c.x,z:c.z,wave:spec.start});
    c.splash=s.tick;c.mood='startled';c.moodUntil=s.tick+at(1.65);
    if(!c.attempt){c.state='scurry';c.heading=Math.PI/2;c.until=s.tick+at(1.2)}
   }
  }else if(u>.43&&u<.51&&z<=limits[x]&&peaks[x]-z*loss>C.wetDepth&&!contact.screened){
   Object.assign(contact,{screened:true,at:s.tick,x:c.x,z:c.z});
  }
 }
 if(s.tick===b.end){
  for(const result of b.crabs){
   result.protected=result.screened&&!result.hit&&!result.lifted;
   if(!result.protected)continue;
   const c=s.crabs.find(c=>c.id===result.id);
   c.mood='relief';c.moodUntil=s.tick+at(2);
   s.log('crab_sheltered',{crab:c.id,state:c.state,wave:spec.start,x:c.x,z:c.z});
  }
  s.log('event_end',{kind:'sea',wave:spec.start,mass:b.mass,removed:b.removed-b.settled,redeposited:b.settled,affected:[...b.affected],crabs:b.crabs});
  s.wave=null;s.actor=null;
 }
}
