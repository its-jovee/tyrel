import {C,N,M,SIZE,random,clamp} from './config.js';
import {dither} from './ocean.js';

// Four subpixels per cell. Use a light lip, stepped face and a cast shadow
// so a ridge stays readable when the slope on either side is identical.
const palette=[
 [94,63,39],[122,80,42],[153,101,50],[180,120,58],[204,144,68],
 [224,164,81],[239,185,103],[249,203,127],[255,219,150],[255,233,179],[255,245,209]
];
const grains=Float32Array.from({length:SIZE*4},(_,i)=>random(73,i,0));
export function terrain(surface){
 const c=surface.getContext('2d'),img=c.createImageData(N*2,M*2),data=img.data;
 let seen,lastStep,stamp,bed;
 const wash=new Uint8Array(SIZE);
 return (s,shallows)=>{
  if(seen===s&&lastStep===s.tick&&stamp===s.dirty&&bed===shallows)return;
  lastStep=s.tick;stamp=s.dirty;seen=s;bed=shallows;
  const a=s.a,liquid=s.liquid,water=s.water,wet=s.wet,pool=s.pool;
  // The film's last wash and the original 8.1 tapes carry a moving
  // waterline instead of a grid. Shade them with the same water palette.
  const cleared=s.actor?.cleared??-1,front=s.actor?.front??-10;
  const tide=front>0?wash:liquid||water;
  if(front>0)for(let x=0;x<N;x++){
   const edge=front+Math.min(1,front/12)*(Math.sin(x*.18)*2.8+Math.cos(x*.47)*1.3);
   for(let i=x,z=0;z<M;z++,i+=N)wash[i]=z<=edge?Math.min(225,62+(edge-z)*4):0;
  }
  for(let i=0;i<SIZE;i++){
   const x=i%N,z=i/N|0,h=z<=cleared?0:a[i],j=(4*N*z+2*x)*4;
   const depth=front>0&&wash[i]?wash[i]:z<=cleared?0:liquid?liquid[i]:water?Math.max(water[i],pool[i],wet[i]>>3):0;
   const west=x?a[i-1]:0,north=z?a[i-N]:0;
   const shadow=z<=cleared?0:Math.max(0,west-h,north-h,(a[i-N-1]||0)-h-.04,(a[i-2*N-2]||0)-h-.16);
   if(h<.012&&depth===0&&shadow<.02){
    data[j+3]=data[j+7]=data[j+8*N+3]=data[j+8*N+7]=0;continue;
   }
   const east=x<N-1?a[i+1]:0,south=z<M-1?a[i+N]:0;
   const slope=east-west,rise=south-north;
   const light=6.2+Math.min(1.3,h)+6*slope+7*rise-shadow*4;
   const top=h>.035&&north<.025,foot=south<.025&&h>.035;
   const crest=h>=C.H_CLIMB,lip=crest&&(north<C.H_CLIMB||west<C.H_CLIMB);
   const lowEdge=crest&&(south<C.H_CLIMB||east<C.H_CLIMB);
   const border=depth>=32&&(tide[i+N]<32||x<N-1&&tide[i+1]<32||x>0&&tide[i-1]<32);
   const ripples=depth>=32?Math.sin(z*.51+.21*x-s.tick*.15)+Math.cos(x*.34+z*.33+s.tick*.084):0;
   for(let v=0;v<2;v++)for(let u=0;u<2;u++){
    const k=j+v*8*N+4*u,n=grains[k>>2];
    if(depth>=32){
     const stipple=dither(x*2+u,z*2+v);
     const flow=Math.floor(ripples*.7+stipple+n*.24)*1.3;
     const foam=border&&(!v||n>.2)||n>.94&&flow>1;
     const d=depth/255;
     const mix=bed&&z<10?clamp((z+v*.5+stipple*2-1)/10):1;
     data[k]=foam?248:(mix<1?bed[k]*(1-mix):0)+(118-108*d+flow*12)*mix;
     data[k+1]=foam?255:(mix<1?bed[k+1]*(1-mix):0)+(224-88*d+flow*9)*mix;
     data[k+2]=foam?233:(mix<1?bed[k+2]*(1-mix):0)+(177-50*d+flow*9)*mix;
     data[k+3]=foam?252:255-mix*12;
    }else if(h<.012){
     data[k]=113;data[k+1]=shadow>0?86:126;data[k+2]=62;
     data[k+3]=Math.min(94,depth*1.5+shadow*330);
    }else{
     const grain=(dither(x*2+u,z*2+v)-.5)*.9+(n-.5)*.82;
     const edge=lip&&(!v||!u)?10:lowEdge&&(v||u)?4.3:null;
     const shade=(edge??(crest?8.1+(slope+rise)*3+Math.min(.9,h-.6):light-1))+
      grain+(top&&!v?1.4:0)-(foot&&v?1.6:0)-(n<.045?1.1:0);
     const rgb=palette[clamp(Math.round(shade),0,10)];
     data[k]=rgb[0]-depth*1.35;data[k+1]=rgb[1]-depth*.86;data[k+2]=rgb[2]-depth*.37;
     data[k+3]=Math.min(255,95+h*2300);
    }
   }
  }
  c.putImageData(img,0,0);
 };
}
