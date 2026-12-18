import {random,clamp} from './config.js';

const white='#fffef9',pine='#103e30',deep='#175640',leaf='#368458',lime='#8dc857',sunny='#d2e985';
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
export const dither=(x,y)=>bayer[(x&3)+4*(y&3)]/16;
export function brush(c){
 function box(x,y,w,h,col){
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
 }
 function disk(x,y,rx,ry,col){
  for(let i=-ry;i<=ry;i++){
   const w=Math.round(rx*Math.sqrt(1-(i/(ry+.12))**2));box(x-w,y+i,2*w+1,1,col);
  }
 }
 function line(x,y,u,v,col,w=1){
  const len=Math.max(Math.abs(u-x),Math.abs(v-y),1);
  for(let i=0;i<=len;i++)box(x+(u-x)*i/len,y+(v-y)*i/len,w,w,col);
 }
 return {box,disk,line};
}
const rng=seed=>{let i=0;return ()=>random(seed,0,++i)};

// One overhead shoreline. Offshore pixels fade into the first wet cells
// of the simulation, so there is no second breaker under a moving wave.
export function cove(w,h,shore,field,card=false){
 const floor=document.createElement('canvas'),edges=document.createElement('canvas'),shelf=document.createElement('canvas');
 for(const target of [floor,edges,shelf]){target.width=w;target.height=h}
 const fc=floor.getContext('2d'),sc=shelf.getContext('2d'),c=edges.getContext('2d'),{box,disk,line}=brush(c),r=rng(719);
 const sand=['#fff6da','#f8edca','#f5e4b7','#ead4a3','#ddc496'];
 const sea=['#124f4d','#11655b','#137d6b','#218e74','#32a480','#4aba90','#6ace9e','#9ce1b2','#bcebc5'];
 const boundary=x=>Math.sin(x*.071)*2.6+Math.sin(x*.143)*1.9+Math.cos(x*.026)*3.1+Math.sin(x*.37)*.7;
 for(let x=0;x<w;x++)for(let y=0;y<h;y++){
  const n=r(),d=dither(x,y),z=y-shore,edge=boundary(x);
  if(z<=shore*.32){
   const bottom=.52*Math.sin(.078*x+y*.16)+.27*Math.cos(x*.26-y*.21)+.19*Math.cos(.5*y+.8*Math.sin(x*.4));
   const depth=7.9*y/shore+bottom-.15*edge;
   if(z<=0)fc.fillStyle=sea[clamp(Math.floor(depth+d),0,8)];
   if(!card){
    // Continue the seabed into the moving water instead of drawing a
    // horizontal join between the offshore shallows and the first row.
    const tide=6.35*y/shore+bottom-.12*edge;
    sc.fillStyle=sea[clamp(Math.floor(tide+d),0,7)];
    sc.fillRect(x,y,1,1);
   }
  }
  if(z>0){
   const drift=Math.sin(.04*x+.105*y)+.49*Math.sin(.11*x-.091*y);
   const q=clamp(1-(z-edge)/27);
   fc.fillStyle=sand[clamp(Math.floor(3.9*q+drift*.16+d),0,4)];
   if(n<.014)fc.fillStyle='#cfae71';
   if(n>.979)fc.fillStyle=white;
  }
  fc.fillRect(x,y,1,1);
 }
 const limit=(w-field)/2;
 function stone(x,y,size,wet){
  const shades=wet?['#144f45','#236b59','#38816a','#539976','#90bc89']:['#364838','#506550','#7f8c67','#a9ae7e','#d2cc98'];
  const b=Math.max(2,Math.floor(size*.77));
  disk(x+1,y+3,size+2,b+1,wet?'#0a4b484f':'#855f314a');
  for(let v=-b;v<=b;v++){
   const half=Math.round(size*Math.min(1,1.47-Math.abs(v/b)*1.07));
   for(let u=-half;u<=half;u++){
    const q=u/size+.65*v/b;
    let k=q<-.9?4:q<-.28?3:q<.55?2:1;
    if(Math.abs(u)===half||Math.abs(v)===b)k=0;
    if(v>0&&v>b*.6)k=Math.min(k,1);
    if(k>0&&r()<.12)k-=1;
    box(x+u,y+v,1,1,shades[k]);
   }
  }
  if(wet){box(x-size-1,y-1,1,4,'#cdfcda');box(x-2,y+b+1,size,1,'#d3ffe6')}
 }
 function rosette(x,y,sz){
  disk(x+1,y+1,sz,Math.ceil(sz*.68),'#183d31a6');
  for(let i=0;i<9;i++){
   const theta=i*2.4+x,reach=sz*(1-i*.06);
   const u=x+Math.cos(theta)*reach,v=y+Math.sin(theta)*reach*.82;
   line(x,y,u,v,pine,3);line(x,y,u-1,v-1,i%3===0?lime:i%3===1?leaf:'#5ba24f',2);
   line((x+u)/2,(y+v)/2,u-1,v-1,i%2?sunny:lime);
  }
 }
 for(const side of [0,1]){
  c.save();if(side){c.translate(w,0);c.scale(-1,1)}
  const coast=y=>limit-3+Math.sin(y*.068+side*2)*4+Math.cos(y*.13)*2;
  for(let y=0;y<h;y++){
   const end=Math.max(limit-8,coast(y));
   for(let x=0;x<end;x++){
    const d=end-x,k=.6*Math.sin(y*.11+x*.07)+.48*Math.cos(x*.18-y*.05);
    const colors=y<shore?['#78d4a8','#3e9671','#236f5e','#155548','#10493f']:['#cfba80','#a6b55d','#548c43','#296744','#194934'];
    box(x,y,1,1,colors[clamp(Math.floor(d/6+k+dither(x,y)),0,4)]);
   }
  }
  for(let y=-4;y<h+8;y+=7+Math.floor(r()*9)){
   const u=coast(y);
   for(let x=-4;x<u-4;x+=12+r()*12){
    const v=y+Math.round(r()*9);
    if(r()<.41)stone(x,v,Math.ceil(4+r()*8),v<shore);
    else if(v>shore-3)rosette(x,v,Math.ceil(5+r()*8));
    if(r()<.15&&v>shore){
     disk(x,v,2,2,white);box(x,v,1,1,'#ef9c42');
    }
   }
   if(u>0&&r()>.22)stone(Math.round(u-3),y,Math.round(3+r()*5),y<shore);
  }
  for(const [px,py,sz] of [[.07,.18,9],[.03,.3,5],[.135,.13,4],[.09,.8,4]]){
   const x=limit+Math.floor(field*px),y=Math.round(shore*(py+.14*side));
   stone(x,y,sz,true);stone(x+sz,y+Math.ceil(sz*.57),Math.ceil(sz*.5),true);
  }
  for(const [x,y] of [[limit,shore+14],[limit+3,h-6],[limit-2,h*.68]]){
   stone(x-2,Math.round(y),7,false);rosette(x-3,Math.round(y-3),9);
  }
  c.restore();
 }
 const fish=Array.from({length:6},(_,i)=>({x:r()*w,y:6+r()*(shore*.52),speed:(i%2?-1:1)*(5+6*r())}));
 function draw(ctx,t,wash){
  const {box}=brush(ctx);
  ctx.drawImage(floor,0,0);
  const surge=clamp(wash*12);
  if(surge&&!card){
   ctx.globalAlpha=surge;
   ctx.drawImage(shelf,0,0,w,shore,0,0,w,shore);
   ctx.globalAlpha=1;
  }
  for(const f of fish){
   const x=((f.x+t*f.speed)%w+w)%w,y=f.y+3*Math.sin(.88*t+f.x);
   box(x,y-1,6,2,'#084e49aa');box(x+2,y-2,3,4,'#084e496e');
   box(x+(f.speed<0?6:-2),y-2+Math.sin(t*8),2,3,'#084e4980');
  }
  for(let x=0;x<w;x++){
   const v=boundary(x)+Math.sin(.1*x+1.6*t)+Math.sin(.21*x-.8*t);
   for(let j=1;j<=3;j++){
    const q=(t*5+j*shore/3)%shore;
    const y=q+v*.76+Math.sin(x*.046+j+t)*2;
    if(y>0&&y<shore-4&&Math.sin(x*.22+q*.1)+Math.sin(x*.056-t)>.35)box(x,y,1,1,'#caffd66b');
   }
   const y=shore+Math.round((5+v+2*Math.sin(t*1.36+x*.059))*(1-surge));
   if(surge<1){
    box(x,shore-2,1,Math.max(1,y-shore+3),'#abe8bb');
    box(x,y,1,1,'#62b187');box(x,y-2,1,2,white);
    if(Math.sin(x*.83-t)>.03)box(x,y-4,1,1,white);
   }
  }
  for(let i=0;i<w*.4;i++){
   const x=random(73,i,0)*w,y=random(91,i,5)*(shore-5),v=Math.sin(t*2.6+i);
   if(v>.25)box(x,y,v*3,1,'#e0ffcfaa');
   if(v>.983)box(x+1,y-1,1,3,white);
  }
 }
 return {draw,edges,shelf};
}
