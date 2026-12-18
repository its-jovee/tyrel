import {C,at,cell,clamp,distance,fixed,N,M} from './config.js';
import {shelter} from './home.js';

const voices={
 coral:{
  want:'A quiet nook, please.',tap:['Shh… nap time.','Five more minutes!'],
  sand:'A little space?',closed:'My own little nook!',shared:'Bit crowded in here.',
  wet:'Brrr!',dry:'Dry and cosy.',dig:'What’s that noise?',placed:'Can I nap here?'
 },
 teal:{
  want:'I like open doors!',tap:['Race you!','Catch me if you can!'],
  sand:'Whoa!',closed:'Where’s the door?',shared:'Can we get out?',
  wet:'What a ride!',dry:'Is it over?',dig:'A shortcut!',placed:'What’s over here?'
 },
 yellow:{
  want:'Where’s everyone?',tap:['Hi, friend!','Stay for a bit?'],
  sand:'Wait for me!',closed:'All by myself?',shared:'Roommates!',
  wet:'Everyone okay?',dry:'Phew!',dig:'Can I come too?',placed:'Anyone home?'
 }
};
export function say(s,c,reason,priority=1,line){
 const voice=voices[c.id],t=s.tick;
 if(c.state==='gone'||c.submerged&&reason!=='danger')return;
 if(priority<3&&c.speech?.until>t&&c.speech.priority>=priority)return;
 if(priority<2&&t-(s.lastSpeech??-100)<at(3.4))return;
 if(s.pantry&&!line){
  if(c.id==='coral'&&reason==='want')line='A sea view, just for me?';
  if(c.id==='coral'&&reason==='closed')line=c.z<=54?'My seaside nook!':'Can I see the sea?';
  if(c.id==='coral'&&reason==='tap')line=c.z<=54?'Shh… listen to the waves.':'I miss the waves.';
  if(c.id==='teal'&&reason==='tap')line=c.closed?'Can you dig a door?':'Room to run!';
  if(c.id==='yellow'&&reason==='tap')line=s.food?.picked?'Special delivery!':'I’ll find us a snack!';
  if(c.id==='yellow'&&reason==='closed')line='How do I get food?';
 }
 const text=line??(reason==='tap'?voice.tap[(c.taps-1)%2]:voice[reason]);
 if(!text)return;
 s.lastSpeech=t;
 c.speech={text,reason,priority,tick:t,until:t+at(priority>1?2.15:2.55)};
 s.log('crab_thought',{crab:c.id,reason,text,x:c.x,z:c.z});
}
const towards=(c,p)=>Math.atan2(p.z-c.z,p.x-c.x);
function turn(c,p,weight){
 const a=towards(c,p)-c.heading;
 c.heading+=weight*Math.atan2(Math.sin(a),Math.cos(a));
}
export function onTap(s,c){
 c.taps=(c.taps||0)+1;
 say(s,c,'tap',3);
 if(c.attempt||c.submerged)return;
 const f=s.food;
 if(f?.picked&&c.id!=='yellow'&&f.to!==c.id&&!s.crabs[2].pull){
  f.to=c.id;f.path=null;f.planAt=0;f.blocked=0;
  s.log('food_target',{trip:f.trip,recipient:c.id,by:'tap'});
  say(s,c,'hungry',3,'Over here, Yellow!');
 }
 if(c.id==='coral')c.hideUntil=s.tick+at(.88);
 if(c.id==='teal'){
  c.heading=fixed(c.x>N/2?Math.PI-.25:.25);
  c.state='scurry';c.until=s.tick+at(.65);
 }
 if(c.id==='yellow')c.waveUntil=s.tick+at(1.65);
 // Yellow is interested even when someone else gets attention.
 const y=s.crabs[2];
 if(y!==c&&y.state==='wander')y.visit={id:c.id,until:s.tick+at(5)};
}
export function reactToDig(s,c){
 const p=s.finger,t=s.tick;
 if(!p?.dig||c.submerged||c.attempt||t<c.digUntil||distance(c,p)>23)return;
 if(s.lastCut!==t)return;
 c.digUntil=t+at(2);c.look=t+at(.8);
 if(c.id==='teal'){
  c.exit={x:p.x,z:p.z,until:t+at(4)};
  c.state='wander';c.heading=fixed(towards(c,p));c.awake=t+at(4);
 }else if(c.id==='coral'&&c.state==='rest'){
  c.state='wander';c.awake=t+at(2);
 }
 say(s,c,'dig',2);
}
export function chooseDirection(s,c,score){
 const t=s.tick;
 const others=s.crabs.filter(b=>b!==c&&b.state!=='gone'&&b.state!=='carried').sort((a,b)=>distance(a,c)-distance(b,c));
 const near=others[0],gap=near?distance(c,near):Infinity;
 if(c.id==='yellow'){
  const buddy=(c.visit?.until>t&&others.find(b=>b.id===c.visit.id))||near;
  if(buddy&&distance(c,buddy)>12)turn(c,buddy,c.visit?.until>t?.85:.48);
  if(gap<=13&&!c.company){
   c.company=true;c.waveUntil=t+at(1.2);
   say(s,c,'friend',1,'Found you!');
  }else if(gap>20)c.company=false;
  if(gap<9)c.heading=towards(c,near)+Math.PI;
 }else if(c.id==='coral'){
  // Remember an actual sheltered spot. Forget it if its walls wash away.
  if(score>=.44)c.nook={x:c.x,z:c.z};
  if(c.nook&&shelter(s.a,c.nook)<.31)c.nook=null;
  if(s.pantry&&gap>=14&&!c.room&&score<.31&&!c.nook&&c.z>48&&t>at(2)){
   turn(c,{x:21,z:42},.55);
   return;
  }
  if(c.nook&&distance(c,c.nook)>4)turn(c,c.nook,.72);
  if(gap<12){
   c.heading=towards(c,near)+Math.PI;
   if(t>(c.askedSpace||0)){say(s,c,'space',1,'A corner to myself?');c.askedSpace=t+at(12)}
  }else if(score<C.rest){
   let best=score,heading=c.heading;
   for(let i=0;i<8;i++){
    const a=Math.PI*i/4,p={x:c.x+5*Math.cos(a),z:c.z+5*Math.sin(a)};
    if(p.x<0||p.x>=N-1||p.z<C.wet||p.z>=M-1||s.a[cell(p.x,p.z)]>=C.H_CLIMB)continue;
    const value=shelter(s.a,p);
    if(value>best){best=value;heading=a}
   }
   c.heading=heading;
  }
 }else{
  // Teal looks for a recently cut opening and then explores beyond it.
  if(c.exit?.until>t){
   if(distance(c,c.exit)>1.5)c.heading=towards(c,c.exit);
   else{c.exit=null;c.dashUntil=t+at(.8)}
  }else if(c.room!=null&&t%at(2)===0){
   c.heading+=Math.PI*.5;
  }else if(c.z>52&&t%at(4)===0)turn(c,{x:clamp(c.x+14*Math.sin(t*.03),4,N-5),z:32},.52);
  if(gap<8)c.heading=towards(c,near)+Math.PI;
 }
}
export function stride(c,t){
 if(c.state==='scurry')return c.id==='teal'?10:8;
 if(c.id==='yellow'&&c.visit?.until>t||c.id==='teal'&&(c.exit?.until>t||c.dashUntil>t))return 7.5;
 return c.id==='coral'&&c.nook?2.6:c.id==='teal'?4.55:C.speed;
}
