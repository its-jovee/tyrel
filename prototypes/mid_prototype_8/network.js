import {C,HZ,at,fixed} from './config.js';

// Three views of a discrete Bayesian network. Each view is a local model
// H → A, H → B, A → B, H → D. A = construction, B = occupancy or
// geometry affected by A, D = a second player action. No shared likelihoods
// across views. All tables are design assumptions, never training results.
const prior=[1/3,1/3,1/3];
export const models={
 rooms:{
  title:'Room use',question:'What sort of space did they build?',
  labels:['Shared space','Separate rooms','Open or mixed'],
  nodes:['Room use','Spacing','Last carry'],
  why:[
   'A room has no walkable route to the edge. Count the occupied spaces, even when a large wall is far from the crabs.',
   'A big shared room can leave everyone far apart. Compare all three pairs. Crabs also move on their own, so spacing gets less weight.',
   'Compare the carried crab’s mean distance to its two neighbours at pickup and release. Hold their positions fixed at pickup so their wandering cannot explain the change. A shift of six cells counts.'
  ],
  states:[['One room','Three rooms','Two plus one','Partial','All outside'],['Close','Spread','In between'],['Closer','Farther','Little change']],
  primary:[[.64,.03,.12,.14,.07],[.03,.62,.14,.15,.06],[.07,.06,.17,.27,.43]],
  secondary:[[.58,.10,.32],[.11,.58,.31],[.22,.29,.49]],
  context:[[.55,.10,.35],[.09,.66,.25],[.18,.26,.56],[.20,.30,.50],[.16,.34,.50]],
  action:[[.6,.12,.28],[.16,.52,.32],[.26,.25,.49]],
  questionForPlayer:'What did you want each crab to have for itself, and what could they share?'
 },
 walls:{
  title:'Wall connections',question:'How do the walls fit together?',
  labels:['One continuous bank','Separate banks','Low or loose sand'],
  nodes:['Wall span','Closed spaces','Joins'],
  why:[
   'A crest at least 0.6 high blocks a crab. Count touching crest cells, including diagonals. The largest connected share distinguishes a continuous wall from separate pieces.',
   'A connected bank can still be open. Count every pocket without an exit, including empty rooms. A divider can create two rooms inside one connected wall.',
   'A join needs two earlier wall pieces, each with at least six cells still present in one new component. Compare adjacent seconds that include a pour. A join shows a change in the build. It cannot establish intent.'
  ],
  states:[['Continuous','Split','Sparse'],['None','One','Several'],['Joined','Stayed apart']],
  primary:[[.78,.17,.05],[.14,.78,.08],[.08,.12,.8]],
  secondary:[[.35,.5,.15],[.28,.18,.54],[.84,.13,.03]],
  context:[[.36,.49,.15],[.3,.19,.51],[.93,.06,.01]],
  action:[[.75,.25],[.19,.81],[.28,.72]],
  questionForPlayer:'How did you decide which edges to bring together and where to leave a gap?'
 },
 coast:{
  title:'Shore distance',question:'Where did the build take shape?',
  labels:['By the water','Mid-beach','Inland'],
  nodes:['Sand centre','Crab centre','Last carry'],
  why:[
   'Measure the centre of the sand by mass, starting at the resting shoreline. The grid runs from 0 to 160 cells inland. A moving wave never changes the origin.',
   'Compare the mean shore distance of the three crabs with the sand. A crab can wander away from its home. This is a weak supporting observation.',
   'Did the last deliberate carry end at least six cells nearer the water or inland? Its direction gives context for the location of the build.'
  ],
  states:[['Shore','Middle','Back'],['Shore','Middle','Back'],['Seaward','Sideways','Inland']],
  primary:[[.74,.21,.05],[.13,.74,.13],[.05,.21,.74]],
  secondary:[[.48,.39,.13],[.16,.68,.16],[.1,.41,.49]],
  context:[[.47,.4,.13],[.18,.64,.18],[.11,.42,.47]],
  action:[[.52,.29,.19],[.24,.49,.27],[.17,.26,.57]],
  questionForPlayer:'What made that stretch of beach feel like the right place?'
 }
};
export const modelVersion='home-1';
export const conditional=(m,h,a,b)=>.35*m.secondary[h][b]+.65*m.context[a][b];

// Exact marginalisation. Turning off A while keeping B must sum over A,
// rather than treating B as an independent second copy of the same fact.
export function infer(key,evidence,enabled=[true,true,true]){
 const m=models[key];
 const [a,b,d]=evidence.map((value,i)=>enabled[i]?value:null);
 const likelihood=prior.map((_,h)=>{
  let sum=0;
  for(let i=0;i<m.primary[h].length;i++){
   if(a!=null&&i!==a)continue;
   sum+=m.primary[h][i]*(b==null?1:conditional(m,h,i,b));
  }
  return sum*(d==null?1:m.action[h][d]);
 });
 const total=likelihood.reduce((sum,v,i)=>sum+prior[i]*v,0);
 return {evidence:[a,b,d],prior:prior.map(fixed),likelihood:likelihood.map(fixed),
  posterior:likelihood.map((v,i)=>fixed(prior[i]*v/total)),observed:[a,b,d].filter(v=>v!=null).length};
}
const band=n=>n<54?0:n<107?1:2;
const avg=z=>Object.values(z).reduce((n,v)=>n+v,0)/3;
export function observations(snapshots,events){
 const drops=events.filter(e=>e.type==='crab_drop'&&e.displacement>=C.toward&&
  ![C.kid,C.leave,C.sunset].some(t=>e.tick===at(t)));
 const frames=[];
 let stroke=0,sustainedAt=Infinity;
 for(const e of events)if(e.type==='pour'){
  stroke=e.down?1:stroke+1;
  if(stroke>=at(.5)){sustainedAt=e.tick;break}
 }
 let joined=0,opportunities=0,last=null,run=null,layout=null;
 const spans=[];
 for(const snap of snapshots){
  const f=snap.home;if(!f)continue;
  const priorFrame=frames.at(-1);
  if(priorFrame&&priorFrame.substantial>1&&events.some(e=>e.tick>priorFrame.tick&&e.tick<=f.tick&&e.type==='pour')){
   opportunities++;joined+=f.joins;
  }
  while(drops.length&&drops[0].tick<=f.tick)last=drops.shift();
  const sustained=sustainedAt<=f.tick;
  const hasSand=sustained&&snap.mass>=C.MIN_MASS;
  const viable=!f.disturbance&&f.pattern!=null;
  const material=hasSand||(sustained&&f.inside>0);
  const usable=viable&&(material||last!=null);
  const gap=last?.gapChange;
  const rooms=[
   viable&&material?['shared','separate','mixed','partial','open'].indexOf(f.pattern):null,
   usable?(f.farthest<=20?0:f.closest>=20?1:2):null,
   gap==null?null:gap<=-6?0:gap>=6?1:2
  ];
  const walls=[
   hasSand?f.wallCells<20?2:f.share>=.85?0:1:null,
   hasSand?Math.min(2,f.empty+f.rooms.length):null,
   sustained&&opportunities?joined?0:1:null
  ];
  const coast=[
   hasSand&&f.shore!=null?band(f.shore):null,usable?band(avg(f.crabZ)):null,
   !last?null:last.dz<=-6?0:last.dz>=6?2:1
  ];
  const frame={...f,joined,opportunities,carry:last?{crab:last.crab,tick:last.tick,dz:last.dz,gapChange:gap}:null,
   crabMean:f.pattern==null?null:fixed(avg(f.crabZ)),evidence:{rooms,walls,coast}};
  frames.push(frame);
  if(viable&&f.inside===3){
   if(run?.pattern===f.pattern&&run.to===f.tick-HZ)run.to=f.tick;
   else{run={pattern:f.pattern,from:f.tick,to:f.tick};spans.push(run)}
  }else run=null;
 }
 if(!frames.length)return null;
 const stable=spans.filter(r=>r.to-r.from>=2*HZ);
 layout=stable[0]??null;
 // Show the first established layout. Otherwise inspect the final calm
 // snapshot before the departure. Never pool adjacent seconds as trials.
 const pick=frames.find(f=>f.tick===layout?.to)??frames.filter(f=>!f.disturbance&&f.pattern).at(-1)??frames.at(-1);
 const results=Object.fromEntries(Object.keys(models).map(k=>[k,infer(k,pick.evidence[k])]));
 return {model:modelVersion,calibrated:false,frames,layout,stable,focus:pick.tick,results};
}
