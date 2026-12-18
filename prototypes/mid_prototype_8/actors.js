import {HZ} from './config.js';
// The spiral, claws and face stay on an integer grid, even at postcard size.
const shells={
 coral:['#6f332b','#ae4036','#e65639','#ff8458','#ffb984','#ffe6ac'],
 teal:['#153e39','#126858','#159785','#42c5a0','#86e8be','#d0ffcd'],
 yellow:['#764421','#b56b22','#ed9a26','#ffc846','#ffe582','#fff4ba']
};
export function crab(c,id,x,y,t,scale=1,pose={}){
 if(scale!==1){
  const tile=crab.tile??=document.createElement('canvas');
  if(tile.width!==42)tile.width=tile.height=42;
  const ctx=tile.getContext('2d');ctx.clearRect(0,0,42,42);
  crab(ctx,id,21,34,t,1,pose);
  c.imageSmoothingEnabled=false;
  c.drawImage(tile,Math.round(x-21*scale),Math.round(y-34*scale),Math.round(42*scale),Math.round(42*scale));
  return;
 }
 const p=shells[id],ink='#392d25',brick='#a83b20',red='#ef562a',orange='#ff8950',cream='#ffe8a5';
 const floating=pose.state==='swept'||pose.state==='drifting';
 const hiding=pose.hideUntil>t*HZ;
 const rest=pose.state==='rest'||hiding,held=pose.state==='carried',walking=!hiding&&['wander','leave','scurry'].includes(pose.state);
 const phase=t*(pose.state==='scurry'?17:9)+p[1].charCodeAt(2);
 const foot=walking?Math.round(Math.sin(phase)):0;
 const tap=floating||pose.tapUntil>t*HZ||pose.look>t*HZ,blink=(t+phase*.011)%5>.14;
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
 const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const oval=(x,y,rx,ry,col)=>{
  for(let i=-ry;i<=ry;i++){
   const w=Math.round(rx*Math.sqrt(1-(i/(ry+.2))**2));box(x-w,y+i,2*w+1,1,col);
  }
 };
 if(floating){
  oval(0,0,15,3,'#106559');oval(0,0,13,2,'#baf3d5');
  c.translate(0,Math.round(Math.sin(t*10)*1.5));c.rotate(.16*Math.sin(t*9));
 }else{oval(1,1,15,2,'#a3955dc0');oval(0,0,11,1,'#66593990')}
 if(held)c.translate(0,-9);
 if(pose.state==='scurry')c.translate(0,-Math.round(2*Math.abs(Math.sin(phase*.65))));
 if(pose.spin){c.translate(0,-8);c.rotate(pose.spin);c.translate(0,8)}
 if(rest)c.translate(0,2);
 const bob=Math.round(Math.sin(t*2.4+phase*.04)*.65)-Math.abs(foot);
 c.translate(0,bob);
 // At departure the shell turns toward us and the claws reach up the beach.
 const away=(pose.state==='leave'||pose.state==='gone')&&!tap;
 if(away)for(const d of [-1,1]){
  oval(d*9,-15+d*foot,3,3,ink);oval(d*9,-16+d*foot,2,2,red);
  box(d*9-1,-19+d*foot,1,3,orange);box(d*9+1,-19+d*foot,1,3,orange);
 }
 // Shell ridge, concentric whorl, bounced light along the foot.
 oval(2,-11,11,10,ink);oval(2,-11,10,9,p[0]);oval(2,-12,10,8,p[1]);
 oval(1,-13,9,7,p[2]);oval(0,-14,8,6,p[3]);oval(0,-15,7,4,p[4]);
 oval(3,-12,6,6,p[1]);oval(3,-12,5,5,p[3]);oval(4,-12,4,4,p[2]);
 oval(4,-12,3,3,p[1]);oval(4,-12,2,2,p[3]);box(3,-13,2,2,p[1]);box(5,-14,2,1,p[5]);
 box(-4,-19,5,1,p[5]);box(-6,-18,3,2,p[5]);box(-7,-16,2,1,p[4]);
 for(let i=0;i<9;i++)box(7+i%3,-18+(i/3|0)*2+(i%3)%2,1,1,i%2?p[3]:p[2]);
 if(!rest)for(const d of [-1,1]){
  for(let i=0;i<3;i++){
   const fx=d*(6+3*i),fy=-3-i+(i%2?1:-1)*d*foot;
   box(fx-2,fy,5,3,ink);box(fx+d*2-1,fy+1,3,3,ink);box(fx-1,fy,3,2,red);box(fx+d*2,fy+1,1,2,orange);
  }
 }
 if(away||hiding){c.restore();return}
 oval(-1,-6,9,5,ink);oval(-1,-6,8,4,brick);oval(-1,-7,8,3,red);oval(-1,-6,6,3,orange);
 oval(-1,-5,4,2,cream);
 for(const d of [-1,1]){
  const ex=d*4-1,ey=(tap?-15:rest?-8:-11)+Math.round(Math.sin(t*2+d)*.45);
  box(ex-1,ey,3,-6-ey,ink);box(ex,ey,1,-6-ey,orange);
  if(blink&&!rest){
   oval(ex,ey,2,3,ink);box(ex-1,ey-2,2,2,'#ffffe7');
  }else box(ex-2,ey,4,1,ink);
  box(ex-1,-6,2,1,red);
  if(rest)continue;
  const wave=floating?Math.round(5+4*Math.sin(t*21+d*2)):pose.waveUntil>t*HZ&&d>0?Math.round(4+Math.sin(t*17)*3):0;
  c.save();c.translate(d*12-1,-7+(tap?-3:d*foot)-wave);c.scale(d,1);
  oval(0,0,4,4,ink);oval(0,0,3,3,brick);oval(0,-1,3,2,red);
  box(-3,-5,3,4,ink);box(1,-6,3,5,ink);
  box(-2,-4,2,3,orange);box(1,-5,2,4,orange);box(-2,-2,1,1,cream);box(1,-4,1,1,cream);
  c.restore();
 }
 box(-3,-6,1,1,ink);box(1,-6,1,1,ink);box(-2,-5,3,1,ink);
 c.restore();
}
export function runner(c,x,y,t){
 c.save();c.translate(Math.round(x),Math.round(y));
 const stride=Math.round(Math.sin(17*t)*5);
 const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 box(-9,1,19,2,'#736f4460');
 for(const d of [-1,1]){
  box(d*stride-2,-7,4,7,'#bf7147');box(d*stride-2,-1,6,2,'#743d28');
  box(-d*stride-2,-14,4,5,'#df9560');
 }
 c.translate(0,-Math.abs(stride>>1));
 box(-5,-8,10,4,'#173e36');box(-5,-16,11,9,'#e44830');box(-5,-12,11,2,'#fffadc');
 box(-5,-25,12,10,'#553323');box(-2,-22,10,7,'#e79860');box(5,-21,2,3,'#37241c');
 box(-6,-27,13,5,'#ffaf2e');box(-4,-29,9,3,'#ffda53');box(-7,-24,19,2,'#ffe06c');
 const bounce=Math.round(7*Math.abs(Math.sin(t*6)));
 box(20,-5-bounce,8,8,'#fffcdf');box(22,-5-bounce,4,8,'#f06435');
 box(4,-17,3,1,'#773329');box(-4,-13,4,5,'#bf7147');
 box(-3,-13,3,3,'#f1a063');
 c.restore();
}

const glyphs={
 berry:['01000100','00111000','01111110','11101111','10111101','01101110','00111100','00011000'],
 heart:['01100110','11111111','11111111','01111110','00111100','00011000'],
 home:['00011000','00111100','01111110','11111111','01100110','01100110','01100110'],
 sea:['00100010','01010101','10001000','00000000','00100010','01010101','10001000'],
 friend:['01000100','11101110','01000100','00000000','11101110','11101110','10101010'],
 curious:['011110','100011','000011','000110','001100','000000','001100'],
 startled:['0110','1111','1111','0110','0110','0000','0110'],
 blocked:['0111110','0100010','0100010','1111111','1110111','1111111','1111111'],
 sleep:['0011111','0000010','1000100','0101111','1110000','0100000','1110000'],
 danger:['0011100','0011100','0011100','0001000','0000000','0001000','0011100']
};
export function thought(c,a,x,y,t){
 const heart=!a.pull&&t*HZ-a.heartAt<1.25*HZ;
 const mood=heart?'heart':a.submerged||a.pull?.rip?'danger':a.berryWish>t*HZ?'berry':a.moodUntil>=t*HZ?a.mood:null;
 if(!mood)return;
 const love=['heart','cosy','relief'].includes(mood);
 const rows=glyphs[love?'heart':mood];if(!rows)return;
 const ink=mood==='berry'?'#dc3540':love?'#db3c37':mood==='danger'?'#b82d21':mood==='sea'?'#15849a':'#144d39';
 const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const base=Math.round(y-26+Math.sin(t*5)*1.5-(heart?(t-a.heartAt/HZ)*8:0));
 const u=Math.min(c.canvas.width-13,Math.max(13,Math.round(x+6)));
 c.save();c.translate(u,base);
 if(!heart){
  box(-7,-13,15,13,'#1a4839');box(-9,-11,19,9,'#1a4839');
  box(-7,-12,15,11,'#fffef6');box(-8,-10,17,7,'#fffef6');
  box(-4,1,3,2,'#fffef6');box(-6,4,2,1,'#fffef6');
 }else{
  box(-12,-8,3,1,'#fffef6');box(-11,-9,1,3,'#fffef6');
  box(9,-15,3,1,'#fffef6');box(10,-16,1,3,'#fffef6');
 }
 const scale=heart?2:1;
 for(const halo of heart?[1,0]:[0])rows.forEach((row,j)=>{
  for(let i=0;i<row.length;i++)if(row[i]==='1')box(Math.round((i-row.length/2)*scale)-halo,
   Math.round((j-rows.length/2)*scale)-7-halo,scale+halo*2,scale+halo*2,halo?'#fffef6':ink);
 });
 c.restore();
}

// Let one crab speak at a time. A tap or a rescue takes priority over idle chatter.
export function voice(c,ideas,t){
 const speaker=ideas.filter(k=>k.a.speech?.until>t*HZ).sort((a,b)=>
  b.a.speech.priority-a.a.speech.priority||b.a.speech.tick-a.a.speech.tick)[0];
 if(!speaker)return;
 const {x,y,a}=speaker,{text,tick}=a.speech;
 const ink='#173e31',paper='#fffef7',accent=shells[a.id][2];
 c.save();c.font='600 10px Pixel, monospace';c.textBaseline='middle';
 const width=Math.ceil(c.measureText(text).width)+14;
 const left=Math.round(Math.max(4,Math.min(c.canvas.width-width-4,x-width/2)));
 const bottom=Math.round(Math.max(22,y-(t*HZ-a.heartAt<1.25*HZ?54:31)+3*Math.max(0,1-(t*HZ-tick)/4)));
 const arrow=Math.max(left+5,Math.min(left+width-5,x));
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 for(const v of [1,0]){
  const col=v?ink:paper;
  rect(left+2-v,bottom-17-v,width-4+v*2,17+v*2,col);
  rect(left-v,bottom-15-v,width+v*2,13+v*2,col);
  for(let j=0;j<4;j++)rect(arrow-3+j-v,bottom+j-1+v,7-2*j+2*v,1,col);
 }
 rect(left+4,bottom-11,3,5,accent);rect(left+3,bottom-10,5,3,accent);
 c.fillStyle=ink;c.fillText(text,left+10,bottom-8);
 c.restore();return a;
}
