import {C,N,M,SIZE,cell,pos,distance} from './config.js';

const rays=Array.from({length:C.rays},(_,i)=>{
 const angle=i*2*Math.PI/C.rays;
 return Array.from({length:C.rayLength},(_,r)=>[(r+1)*Math.cos(angle),(r+1)*Math.sin(angle)]);
});
export function shelter(a,p){
 let hits=0;
 for(const ray of rays)for(const [dx,dz] of ray){
  const x=Math.round(p.x+dx),z=Math.round(p.z+dz);
  if(x<0||z<0||x>=N||z>=M)break;
  if(a[x+N*z]>=C.H_SHELTER){hits++;break}
 }
 return hits/C.rays;
}
const neighbours=[1,-1,N,-N];
function adjacent(i,j){
 return j>=0&&j<SIZE&&Math.abs(i%N-j%N)<=1;
}
// A closed fill has the same smallest cell from any start inside the same wall.
export function enclosure(a,p){
 const start=cell(p.x,p.z),r=C.window>>1,x=start%N,z=Math.floor(start/N);
 if(a[start]>=C.H_CLIMB)return null;
 const seen=new Set([start]);
 let min=start;
 for(const i of seen){
  const u=i%N,v=Math.floor(i/N);
  if(Math.abs(u-x)>=r||Math.abs(v-z)>=r||!u||!v||u===N-1||v===M-1)return null;
  min=Math.min(i,min);
  for(const d of neighbours)if(a[i+d]<C.H_CLIMB)seen.add(i+d);
 }
 return min;
}
export function structures(a,points){
 const seen=new Uint8Array(SIZE),parts=[];
 for(const start of points){
  if(seen[start])continue;
  let mass=0,x=0,z=0,max=0,left=N,right=0,top=M,bottom=0;
  const queue=[start];seen[start]=1;
  for(const i of queue){
   const u=i%N,v=Math.floor(i/N);
   mass+=a[i];max=Math.max(max,a[i]);x+=u*a[i];z+=v*a[i];
   left=Math.min(left,u);right=Math.max(right,u);top=Math.min(top,v);bottom=Math.max(bottom,v);
   for(const d of neighbours){
    const j=i+d;
    if(!seen[j]&&a[j]>C.H0&&adjacent(i,j)){seen[j]=1;queue.push(j)}
   }
  }
  parts.push({mass,area:queue.length,centroid:{x:x/mass,z:z/mass},max,bounds:{left,right,top,bottom}});
 }
 return parts;
}
export function footprint(a){
 const list=[];
 for(let i=0;i<SIZE;i++)if(a[i]>C.H0)list.push(i);
 return list;
}
export function profile(s,full=true){
 const {a,tick}=s,points=footprint(a),parts=structures(a,points);
 const crabs=s.crabs.map(({id,x,z,state,heading})=>{
  const region=state==='gone'?null:enclosure(a,{x,z});
  return {id,x,z,state,heading,region,enclosed:region!==null,shelter:state==='gone'?0:shelter(a,{x,z})};
 });
 const here=crabs.filter(c=>c.state!=='gone');
 const home=p=>here.some(c=>(c.x-p.x)**2+(c.z-p.z)**2<=C.R_HOME**2);
 const back=Math.max(...here.map(c=>c.z));
 let mass=0,inside=0,max=0,x=0,z=0,behind=0;
 for(let i=0;i<SIZE;i++)if(a[i]){
  const p=pos(i);
  mass+=a[i];x+=p.x*a[i];z+=p.z*a[i];max=Math.max(max,a[i]);
  if(home(p))inside+=a[i];
  if(p.z>back)behind+=a[i];
 }
 const snapshot={tick,mass,area:points.length,structures:parts,crabs};
 if(!full)return snapshot;
 const pairs=here.flatMap((c,i)=>here.slice(i+1).map(b=>distance(c,b)));
 const mean=a=>a.reduce((sum,n)=>sum+n,0)/(a.length||1);
 const meanShelter=mean(here.map(c=>c.shelter)),meanDistance=pairs.length?mean(pairs):null,minDistance=pairs.length?Math.min(...pairs):null;
 const regions=here.filter(c=>c.enclosed).map(c=>c.region),unique=new Set(regions).size;
 const decorations=parts.filter(p=>p.area<C.tiny&&home(p.centroid)).length;
 const share=mass?inside/mass:null;
 const tests={
  Walls:meanShelter>=C.walls||regions.length>=2,
  Together:here.length>1&&((regions.length===here.length&&unique===1)||meanDistance<=C.together),
  Apart:regions.length>=2&&unique===regions.length&&minDistance>=C.apart,
  Tall:max>=C.tall,'Low and wide':max<C.low&&points.length>=C.wide,Decorated:decorations>=C.ornaments,
  Elsewhere:mass>0&&share<C.elsewhere,Sketch:mass<C.MIN_MASS
 };
 return {...snapshot,behind:mass?behind/mass:0,footprint:points,max,centroid:mass?{x:x/mass,z:z/mass}:null,share,inside,decorations,
  meanShelter,meanDistance,minDistance,enclosed:regions.length,labels:Object.keys(tests).filter(k=>tests[k])};
}

// A large outline can be well outside both the shelter rays and the home
// radius. For language about location, check the entire footprint instead.
export function outline(p){
 const mask=new Uint8Array(SIZE);
 for(const i of p.footprint)mask[i]=1;
 const around=[],inside=[];
 for(const crab of p.crabs){
  if(crab.state==='gone'||crab.state==='carried')continue;
  const x=Math.round(crab.x),z=Math.round(crab.z),i=cell(x,z);
  if(mask[i])continue;
  const hits=(d,count)=>{
   for(let j=1;j<=count;j++)if(mask[i+j*d])return true;
   return false;
  };
  if(!hits(1,N-1-x)||!hits(-1,x)||!hits(-N,z)||!hits(N,M-1-z))continue;
  around.push(crab.id);
  const queue=[i],visited=new Uint8Array(SIZE);visited[i]=1;
  let open=false;
  for(const k of queue){
   if(k<N||k>=SIZE-N||k%N===0||k%N===N-1){open=true;break}
   for(const d of neighbours)if(!mask[k+d]&&!visited[k+d]){visited[k+d]=1;queue.push(k+d)}
  }
  if(!open)inside.push(crab.id);
 }
 return {inside,around};
}
