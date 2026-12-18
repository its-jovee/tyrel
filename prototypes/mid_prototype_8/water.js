import {say} from './personality.js';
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
 const scouring=new Float32Array(N);
 if(s.crestAt&&spec.start>=C.sea){
  const centre=16+Math.round(random(s.seed,spec.start,2)*(N-33));
  for(let x=0;x<N;x++)scouring[x]=C.current.scour*clamp(1-((x-centre)/C.current.width)**2);
 }
 return {scouring,spec,peaks,reach,mass,affected:new Set(),removed:0,settled:0,marks:{},start:s.tick,end:s.tick+at(C.waveSeconds),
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
 // In the roughest part of the breaker the exposed face crumbles. Only
 // the first obstruction in a column takes that impact each tick.
 const scouring=s.crestAt&&u>.17&&u<.66;
 const hit=b.cut??=new Uint8Array(N);
 hit.fill(0);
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
  const x=i%N;
  let wear=depth>0?(old?.004:.035)+.009*depth:.0014*p[i-N];
  if(scouring&&lip&&!hit[x]&&b.scouring[x]&&a[i]>.14){
   hit[x]=1;
   wear+=b.scouring[x]*p[i-N];
  }
  const amount=Math.min(a[i],wear);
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
    say(s,c,'wet');c.splash=s.tick;c.mood='startled';c.moodUntil=s.tick+at(1.65);
    if(!c.attempt){c.state='scurry';c.heading=Math.PI/2;c.until=s.tick+at(1.2)}
   }
  }else if(u>.43&&u<.51&&z<=limits[x]&&peaks[x]-z*loss>C.wetDepth&&!contact.screened&&a[i]<C.H_CLIMB&&!water[i]){
   // A crab standing on a heap is not evidence that a bank turned water.
   // Require an actual upstream obstruction in this column.
   for(let j=i-N;j>=0;j-=N)if(a[j]>=C.H_TRAMPLE&&a[j]>=peaks[x]-loss*Math.floor(j/N)){
    Object.assign(contact,{screened:true,at:s.tick,x:c.x,z:c.z,bank:j});
    if(s.crestAt){
     // The wet lip may sit a few cells below the crest. Follow connected
     // sand upstream to its recorded pour, stopping at the first gap.
     contact.built=0;
     for(let k=j;k>=0&&k>=j-4*N&&a[k]>=C.H_TRAMPLE;k-=N){
      if(s.crestAt[k]&&a[k]>=C.current.bank){contact.built=s.crestAt[k];break}
     }
    }
    break;
   }
  }
 }
 if(s.tick===b.end){
  for(const result of b.crabs){
   result.protected=result.screened&&!result.hit&&!result.lifted;
   if(!result.protected)continue;
   const c=s.crabs.find(c=>c.id===result.id);
   say(s,c,'dry');c.mood='relief';c.moodUntil=s.tick+at(2);
   s.log('crab_sheltered',{crab:c.id,state:c.state,wave:spec.start,x:c.x,z:c.z});
  }
  s.log('event_end',{kind:'sea',wave:spec.start,mass:b.mass,removed:b.removed-b.settled,redeposited:b.settled,affected:[...b.affected],crabs:b.crabs});
  s.wave=null;s.actor=null;
 }
}

// Forecast the next crest on a copy. No crab or sand from the preview
// enters the live simulation. Spread the pressure steps over frames.
export function testableWave(s){
 if(!s.crestAt||s.active||s.wave||s.probe||s.held||s.food?.hold||s.finger||s.lastPour<0||s.tick-s.lastPour<10||
    s.crabs.some(c=>c.pull||c.submerged)||s.crabs.every(c=>c.state==='gone'))return null;
 const next=C.waves.find(w=>at(w.start)>s.tick);
 if(!next||at(next.start)-s.tick<at(3)||s.tick<at(C.kid)&&next.start>C.kid)return null;
 return next;
}
export function startProbe(s,spec){
 const probe={seed:s.seed,tick:0,from:s.tick,dirty:0,a:s.a.slice(),water:new Uint8Array(SIZE),wet:new Uint8Array(SIZE),
  crestAt:s.crestAt,crabs:[],log:()=>{}};
 probe.wave=breaker(probe,spec);
 s.probe=probe;
 s.log('wave_test',{wave:spec.start});
 s.inputs.push({tick:s.tick,phase:'test'});
}
export function advanceProbe(s){
 const p=s.probe;
 if(s.tick-p.from>=at(2.4)||s.wave||s.held||s.food?.hold||s.finger){s.probe=null;return}
 for(let i=0;i<3&&p.tick<at(C.current.crest);i++){
  p.tick++;
  waterStep(p,p.wave);
 }
}
