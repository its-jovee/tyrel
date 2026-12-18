export const CONFIG={
 hz:24, columns:105, rows:161, sea:18, seaEnd:22, kid:40, kidEnd:42, choose:58, leave:59, sunset:78,
 filmSpeed:8, clipSpeed:3, wash:2.5, kidLoss:.4, profiles:[17.9,39.9,77.9],
 waves:[
  {start:9,reach:92,head:.31,drift:-1},
  {start:18,reach:129,head:.54,drift:1},
  {start:32,reach:104,head:.41,drift:-1},
  {start:49,reach:122,head:.82,drift:1},
  {start:68,reach:139,head:.63,drift:-1}
 ],
 current:{crest:1.83,shallow:.17,deep:.26,surge:.5,slide:28,drag:80,bank:.35,rescue:5,land:7,scour:.31,width:14},
 poolDepth:78,breath:5,waveSeconds:4,friction:.0016,lateral:.032,wetDepth:.045,angle:.17,grain:.006,
 lines:[[0,'Draw a bank between the crabs and the sea.'],[7,'Here comes the first wave.'],[16,'Big wave! Watch for the pull as it goes out.'],[30,'Watch where the water finds a gap.'],[40,'Oh no—'],[47,'Strong current coming. Look for gaps.'],[60,'Looks like that one has other plans.'],[66,'One last wave.'],[74,'Sun’s almost down.'],[78,'That’s sunset.']],
 pick:5.8, tapSeconds:.32, wet:30, speed:3.6, turn:.5, sigma:.6, rest:.6, restSeconds:[6,12],
 restOdds:{coral:.8,teal:.4,yellow:.6}, H_TRAMPLE:.12, dent:.015, radius:1.5, H_CLIMB:.6,
 leaveSpeed:4.6, retry:4, attempts:3, H0:.08, R_HOME:16, rays:16, rayLength:9, H_SHELTER:.35, window:41,
 walls:.5, together:12, apart:20, tall:1.4, low:.7, wide:900, ornaments:6, tiny:25, elsewhere:.35, MIN_MASS:40,
 labels:{Walls:.35,Together:.25,Apart:.15,Tall:.15,'Low and wide':.15,Decorated:.10,Elsewhere:.08,Sketch:.10},
 tile:7, paceSeconds:10, pace:[.2,.7,1.3], same:.45, nearby:.15, retreat:8, sameKind:.6, newKind:.3,
 dilate:3, repairSeconds:15, repair:.6, builtOn:.2, episodeGap:12, episodeMass:.4, responseSeconds:6,
 patch:.5, patchRadius:3, ahead:5, minEpisodes:4, dominant:.55, toward:6, blocks:3, notice:10,
 wait:5, grace:3, stop:8, putDown:15, pushSeconds:10, push:2, pause:4, rhythm:1.5, contrast:2, minAction:3,
 eligible:.5, floor:.6, lossBonus:.1, weights:[.35,.35,.2,.1],
 rates:{
  trap:.05, current:.11, flood:.04, shelter:.22, layout:.14,join:.19,
  first_move:{berry:.14,outline:.14,'carried first':.21,'built by them':.48,'built elsewhere':.22,waited:.18,tapped:.13,dug:.1},
  after_sea:{paused:.18,'same again':.27,'moved back from the sea':.24,'made something new':.32,'didn’t rebuild':.13,continued:.47},
  after_kid:{fixation:.06,'repair-first':.26,'built on':.38,mixed:.49,paused:.3},
  leaver:{'brought back':.19,'walled in':.09,'carried to the water':.06,'let go':.42,'didn’t notice':.56,'no early response':.56,'swept away':.56,approached:.52,'empty shore':.05},
  crab_style:{'moved them':.12,'repaired after them':.23,'walled them':.12,'let them be':.68},
  stopped:{'mid-game':.35,'after an event':.39,'before sunset':.33},contrast:.38,elsewhere:.08,last_push:.12
 }
};
export const C=CONFIG,HZ=C.hz,N=C.columns,M=C.rows,SIZE=N*M,LENGTH=C.sunset*HZ,FINALE=C.wash*HZ;
export const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
export const smooth=u=>clamp(u)**2*(3-2*clamp(u));
// Runtime math libraries differ in the last bits of trig and logarithms.
export const fixed=x=>Math.round(x*1e8)/1e8||0;
export const distance=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.z-b.z)**2);
export const cell=(x,z)=>Math.round(x)+N*Math.round(z);
export const pos=i=>({x:i%N,z:Math.floor(i/N)});
export const at=seconds=>Math.round(seconds*HZ);
export function random(seed,id,t,channel=0){
 let x=Math.imul(seed+1,0x9e3779b1)^Math.imul(id+1,0x85ebca6b)^Math.imul(t+13,0xc2b2ae35)^Math.imul(channel+7,0x27d4eb2f);
 x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);
 return ((x^(x>>>16))>>>0)/4294967296;
}
