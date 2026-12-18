import {C,HZ,N,M,LENGTH,clamp,random} from './config.js';
import {terrain} from './terrain.js';
import {crab,runner,thought,voice} from './actors.js';
import {brush,cove} from './ocean.js';

export function postcard(canvas){
 const c=canvas.getContext('2d');
 let w,h,coast;
 return t=>{
  const width=Math.max(190,Math.round(canvas.clientWidth/canvas.clientHeight*158));
  if(!Number.isFinite(width))return;
  if(width!==w){
   w=canvas.width=width;h=canvas.height=158;
   coast=cove(w,h,71,w*.81,true);
  }
  coast.draw(c,t,0);
  const scale=Math.min(1.56,w/193),span=Math.min(w*.218,86);
  for(let i=0;i<3;i++){
   const x=w/2+(i-1)*span+Math.round(Math.sin(t*.65+i*2)*3);
   const y=109+(i===1?23:0)+Math.round(Math.cos(t*.6+i*2)*2);
   crab(c,['coral','teal','yellow'][i],x,y,t+i*1.7,scale,{state:'wander'});
  }
  c.drawImage(coast.edges,0,0);
 };
}
export function createView(canvas){
 const c=canvas.getContext('2d',{alpha:false}),{box,disk}=brush(c);
 let w,h,field,left,top,dx,dz,coast,overlay,shallows;
 const sand=document.createElement('canvas');
 sand.width=N*2;sand.height=M*2;
 const paint=terrain(sand);
 const ghost=document.createElement('canvas');ghost.width=N;ghost.height=M;
 const ghostCtx=ghost.getContext('2d'),forecast=ghostCtx.createImageData(N,M);
 function testWave(s){
  const level=s.probe.water,data=forecast.data;
  for(let i=0;i<level.length;i++){
   const j=i*4;
   if(level[i]<36){data[j+3]=0;continue}
   const edge=!(level[i+N]>=36&&level[i-1]>=36&&level[i+1]>=36);
   const stripe=(Math.floor(i/N)+i%N)%6<2;
   data[j]=edge?255:10;data[j+1]=edge?255:125;data[j+2]=edge?255:117;
   data[j+3]=edge?254:stripe?174:85;
  }
  ghostCtx.putImageData(forecast,0,0);
  c.globalAlpha=clamp(4*(2.4-(s.tick-s.probe.from)/HZ));
  c.drawImage(ghost,left,top,field,M*dz);c.globalAlpha=1;
 }
 function resize(){
  const cw=canvas.clientWidth,ch=canvas.clientHeight;
  if(!cw||!ch)return;
  const px=Math.max(1,Math.min(cw/228,ch/383)),width=Math.round(cw/px),height=Math.round(ch/px);
  if(width===w&&height===h)return;
  w=canvas.width=width;h=canvas.height=height;
  c.imageSmoothingEnabled=false;top=Math.round(h*.22);
  field=Math.min(w-14,Math.round((h-top)*.97));left=Math.round((w-field)/2);
  dx=field/(N-1);dz=(h-top-10)/(M-1);
  coast=cove(w,h,top,field);
  const sample=sand.getContext('2d');
  sample.imageSmoothingEnabled=false;
  sample.drawImage(coast.shelf,left,top,field,10*dz,0,0,N*2,20);
  shallows=sample.getImageData(0,0,N*2,20).data;
 }
 function point(x,y){
  resize();return {x:clamp((x*w/canvas.clientWidth-left)/dx,0,N-1),z:clamp((y*h/canvas.clientHeight-top)/dz,0,M-1)};
 }
 // Map a floating shell to the same screen position for drawing and touch.
 const depth=a=>(a.offshore||0)*Math.min(dz,(top-22)/25);
 function driftingAt(s,x,y){
  resize();
  return s.crabs.find(a=>{
   if(!a.pull||a.state==='carried')return false;
   const u=(left+a.x*dx)*canvas.clientWidth/w,v=(top+a.z*dz-depth(a)-4)*canvas.clientHeight/h;
   return Math.hypot(u-x,v-y)<=Math.max(23,dx*canvas.clientWidth/w*6);
  });
 }
 // One bright strawberry, a leaf shadow and a dotted route. The route
 // stops at a blocked bank and follows the same waypoints Yellow walks.
 function berry(x,y,t,ground=false){
  if(ground){
   disk(x,y+2,10,3,'#9d692972');disk(x,y,9,3,'#fff9be');
   y+=Math.sin(t*4)*1.4;
   const u=Math.round(Math.sin(t*3)*1.8);
   for(const d of [1,-1]){
    const a=x+d*(11+u),b=y-7-d*3;
    box(a-2,b,5,1,'#fff');box(a,b-2,1,5,'#fff');
   }
  }
  y-=6;
  for(const [k,col] of [[1,'#54262a'],[0,'#d32b40']]){
   disk(x,y-1,6+k,4+k,col);disk(x,y+2,4+k,3+k,col);
   box(x-1-k,y+4,3+k*2,3+k,col);
  }
  disk(x-1,y-1,4,4,'#ff5653');box(x-4,y-3,3,2,'#ffb67b');
  for(const [u,v] of [[-3,0],[1,-2],[3,1],[-1,3]])box(x+u,y+v,1,2,'#ffe791');
  box(x-1,y-10,2,6,'#18452c');box(x-5,y-7,11,3,'#18452c');
  box(x-4,y-7,3,2,'#74cc45');box(x+1,y-8,4,2,'#44a953');
  box(x-1,y-6,3,3,'#0d7045');box(x-1,y-6,2,2,'#c1e54e');
 }
 function route(s,t){
  const f=s.food,y=s.crabs[2];
  if(!f||s.final)return;
  if(f.path&&!y.pull&&!y.submerged&&y.state==='wander'&&!s.wave&&!s.probe){
   let from=y,offset=9+(t*15)%6;
   for(const p of f.path){
    const x=left+from.x*dx,z=top+from.z*dz,u=(p.x-from.x)*dx,v=(p.z-from.z)*dz;
    const len=Math.hypot(u,v);
    for(;offset<len;offset+=6){
     const a=x+u*offset/len,b=z+v*offset/len;
     disk(a,b,1,1,'#fff8d9');box(a,b,2,2,f.picked?'#257951':'#b96023');
    }
    from=p;offset-=len;
   }
  }
  if(!f.picked&&!f.hold)berry(left+f.x*dx,top+f.z*dz,t,true);
  if(f.hold)for(const a of s.crabs.slice(0,2)){
   if(a.state==='gone'||a.attempt||a.pull||a.submerged)continue;
   const x=left+a.x*dx,z=top+a.z*dz;
   for(let i=0;i<16;i++){
    const r=i*Math.PI/8+t;
    disk(x+Math.cos(r)*17,z+Math.sin(r)*10,1,1,'#087245');
   }
  }
 }
 function draw(s,mark,fraction=0){
  resize();if(!coast)return;
  const t=(s.tick+fraction)/HZ,front=s.actor?.front??-10,day=clamp(s.tick/(s.length||LENGTH));
  coast.draw(c,t,s.actor?.level??clamp(front/20));
  paint(s,shallows);
  const z=s.actor?.cleared??-1;
  c.drawImage(sand,left,top,field,M*dz);
  // Extend the outermost cells behind the irregular rock margin.
  c.drawImage(sand,0,0,1,M*2,left-9,top,9,M*dz);
  c.drawImage(sand,N*2-1,0,1,M*2,left+field,top,9,M*dz);
  for(let i=0;i<16;i++){
   const x=Math.floor(random(11,i,0)*N),z=Math.floor(random(11,i,1)*148)+7;
   if(s.a[x+z*N]>.03||s.final||(s.water||s.liquid)?.[x+z*N]>32)continue;
   const u=left+x*dx,v=top+z*dz;
   if(i%4===0){
    disk(u,v,3,2,'#c38a5c');disk(u,v-1,3,2,'#ffbe88');box(u,v-3,1,4,'#fffae2');box(u-2,v-2,1,2,'#fffae2');
   }else{
    box(u,v,3,1,'#cbc28e');box(u+1,v-1,2,1,'#a2a877');box(u+4,v+2,1,1,'#a6aa73');
   }
  }
  if(s.probe)testWave(s);
  c.drawImage(coast.edges,0,0);
  if(s.actor?.kind==='kid'){
   for(let i=4;i<s.actor.x-6;i+=7){
    const u=left+i*dx,v=top+(s.actor.z+4*Math.sin(i*.08)-4*Math.sin(s.actor.x*.08))*dz+(i%2?2:-2);
    box(u,v,4,2,'#beac78');box(u+1,v+2,2,1,'#ffffeb');
   }
  }
  if(mark?.cells){
   if(overlay!==mark){
    overlay=mark;
    const layer=mark.layer=document.createElement('canvas');layer.width=N;layer.height=M;
    const m=layer.getContext('2d');m.fillStyle='#0b8359';
    for(const i of mark.cells)m.fillRect(i%N,Math.floor(i/N),1,1);
   }
   c.globalAlpha=.21+.1*Math.sin(t*3);c.drawImage(mark.layer,left,top,field,M*dz);c.globalAlpha=1;
  }
  if(mark?.path)for(const p of mark.path)if(p.tick<=s.tick)box(left+p.x*dx,top+p.z*dz,2,2,'#107556');
  // The foam line gathers offshore before the wave crosses the sand.
  const next=C.waves.find(k=>k.start>t);
  if(next&&next.start-t<3.2&&!s.final&&!s.actor){
   const u=1-(next.start-t)/3.2;
   for(let k=0;k<(next.head>=C.current.surge?3:1);k++){
    for(let x=0;x<field;x+=2){
     const y=top*(.15+u*.84)-k*7+3*Math.sin(x*.07+t*2)+2*Math.cos(x*.17-k);
     if(y<0)continue;
     const fleck=random(81,x,Math.floor(t*7),k);
     if(fleck<.76)box(left+x,y,2+Math.floor(3*fleck),1+Math.floor(u*2),'#e1ffed');
     if(fleck>.5)box(left+x,y-3,2,1,'#91e9c2');
    }
   }
  }
  route(s,t);
  const ideas=[];
  for(const a of s.crabs){
   if(s.final&&a.z<z)continue;
   const gone=(s.tick-a.goneAt)/HZ;
   if(a.drowned){
    const u=left+a.x*dx,v=top+a.z*dz;
    if(gone<2)for(let i=0;i<5;i++)disk(u+5*Math.sin(gone*3+i),v-12*gone-i*3,1,1,'#fffff1');
    continue;
   }
   if(a.state==='gone'&&gone>1.5)continue;
   const x=Math.round(left+a.x*dx),y=Math.round(top+a.z*dz+5-depth(a)-(a.state==='gone'?gone*20:0));
   const floating=a.state==='swept'||a.state==='drifting';
   if(floating){
    for(let j=0;j<28;j++){
     const u=(j/28+t*1.35)%1,sign=j%2?1:-1;
     const v=y+u*(a.offshore?16:34),side=x+sign*(9+u*8)-a.pull.drift*u*3;
     box(side+Math.sin(j*8+t*5)*3,v,1+j%3,1+j%4,u<.5?'#faffef':'#97f0d5');
    }
   }
   if(mark?.crab===a.id||mark?.other===a.id){
    disk(x,y-6,19,15,'#0a805b50');box(x-3,y-26,7,2,'#115c40');box(x-1,y-24,3,2,'#115c40');
   }
   if(a.state==='gone'){
    for(let i=0;i<3;i++){
     const r=4+gone*10+i*3;
     box(x-r,top+i*3,5,1,'#ffffed');box(x+r-5,top+i*3,5,1,'#ffffed');
    }
   }
   c.globalAlpha=a.state==='gone'?clamp(1-gone/1.5):1;
   const sinking=a.submerged?clamp((s.tick-a.submerged)/HZ/C.breath):0;
   crab(c,a.id,x,y+Math.round(6*sinking),t,Math.min(1.12,dx*.45)*(1-.35*sinking),a);c.globalAlpha=1;
   if(!s.final&&a.state!=='gone'){
    const eating=(s.tick-a.ate)/HZ;
    if(s.food?.picked&&a.id==='yellow'&&!floating&&!a.submerged){
     berry(x+(a.x>91?-11:11),y-13-(a.state==='carried'?9:0)+Math.sin(t*10),t);
    }
    if(eating<.8){
     if(eating<.38)berry(x+5,y-2,t);
     for(let i=0;i<8;i++){
      const k=(i+1)*1.8,rad=8+eating*12;
      box(x+Math.sin(k)*rad,y-7+Math.cos(k)*rad-10*eating,2,2,i%2?'#ce2746':'#fffcde');
     }
    }
   }
   if(floating||a.submerged||s.tick-a.splash<30){
    for(let k=0;k<5;k++)box(x-11+k*5,y-3+Math.sin(k+t*6)*2,3,1,'#e3ffec');
   }
   if(a.state==='drifting'){
    // The last few bubbles pop just before the shell goes out of reach.
    const life=clamp(1-(s.tick-a.pull.finish)/(HZ*(a.pull.seconds??C.current.rescue)));
    for(let j=0;j<Math.ceil(life*(a.pull.seconds??5));j++){
     const u=x+(j-2)*8,v=y+10+Math.sin(t*6+j)*1.5;
     disk(u,v,3,3,'#124538');disk(u,v,2,2,life<.4?'#ff9e62':'#e4fff4');box(u-1,v-1,2,2,'white');
    }
   }
   if(!s.final&&a.state!=='gone'&&a.state!=='carried')ideas.push({a,x,y});
  }
  if(s.food?.hold&&!s.final)berry(left+s.food.x*dx,top+s.food.z*dz-7,t,true);
  const speaker=voice(c,ideas,t);
  for(const {a,x,y} of ideas)if(a!==speaker||t*HZ-a.heartAt<1.25*HZ)thought(c,a,x,y,t);
  if(s.actor?.kind==='kid')runner(c,left+s.actor.x*dx,top+s.actor.z*dz,t);
  if(s.finger?.dig){
   const x=left+s.finger.x*dx,y=top+s.finger.z*dz;
   for(let k=0;k<16;k++)box(x+5*dx*Math.cos(k*.393),y+5*dz*Math.sin(k*.393),2,1,'#13684c');
  }else if(s.finger&&!s.final){
   const f=s.finger,x=left+f.x*dx,y=top+f.z*dz;
   // A tight stream hits the pointer, then the grains bounce outwards.
   const grains=['#925331','#e69a4a','#ffd076','#fff1b3','#fffcde'];
   for(let j=0;j<69;j++){
    const u=(t*4.2+j*.618)%1,seed=random(19,j,3),side=seed-.5;
    if(j<45){
     const mix=1-u*u;
     box(x+side*(3+mix*3)+mix*6,y-mix*25,1+j%2,1+Math.round(u*2),grains[(j+Math.floor(t*8))%5]);
    }else{
     const d=(4+seed*9)*u,angle=j*2.4;
     box(x+Math.cos(angle)*d-(f.vx||0)*u,y+Math.sin(angle)*d*.75-19*u*(1-u)-(f.vz||0)*u,1+(j%4===0),1,grains[j%5]);
    }
   }
   for(const side of [-1,1]){
    box(x+side*9,y-2,1,5,'#99582e');box(x+side*8,y-2,1,5,'#fffee4');
   }
  }
  if(day>.6)box(0,0,w,h,'rgba(255,133,39,'+((day-.6)*.49)+')');
 }
 function berryAt(f,x,y){
  const u=(left+f.x*dx)*canvas.clientWidth/w,v=(top+f.z*dz-6)*canvas.clientHeight/h;
  return Math.hypot(u-x,v-y)<=Math.max(22,dx*canvas.clientWidth/w*6);
 }
 return {draw,point,resize,driftingAt,berryAt};
}
