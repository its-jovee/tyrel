// The hero and guide both use the supplied CRT. Load only the expressions
// shown during play. The small guide has its own low-frequency render pass.
async function portrait(canvas,context) {
  const [T,{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]);
  const {scene:head, parser}=await new GLTFLoader().loadAsync(new URL('./assets/tynel-head.glb',import.meta.url).href);
  const moods={};
  await Promise.all(['happy','thinking','grin','surprised','wink'].map(async mood=>{
    const i=parser.json.materials.findIndex(m=>m.name==='screen-'+mood);
    moods[mood]=await parser.getDependency('material',i);
  }));
  const screen=head.getObjectByName('screen');
  const display=screen.isMesh?screen:screen.getObjectByProperty('isMesh',true);
  const tie=head.getObjectByName('bowtie'), tieZ=tie.rotation.z;
  const bounds=new T.Box3().setFromObject(head);
  head.position.sub(bounds.getCenter(new T.Vector3()));
  const width=bounds.getSize(new T.Vector3()).x;
  const pivot=new T.Group(), scene=new T.Scene();
  const camera=new T.PerspectiveCamera(26,1,.05,50);
  camera.position.set(0,0,width*2.68);
  const key=new T.DirectionalLight(0xfff6e4,2.35);
  key.position.set(3,5,4);
  pivot.add(head);
  scene.add(pivot,key,new T.HemisphereLight(0xfff8ed,0xb49b90,2));
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setSize(152,152,false);
  return (time,mood,speaking)=>{
    display.material=moods[mood];
    pivot.rotation.set(.06+.04*speaking*Math.sin(time*13),.34+.085*Math.sin(time*2),.055*Math.sin(time*3));
    pivot.position.y=.018*width*Math.cos(3*time);
    tie.rotation.z=tieZ+speaking*.18*Math.sin(time*17);
    renderer.render(scene,camera);
  };
}

export function guide(canvas){
 let render,prev=0,key='';
 canvas.style.background='center / contain no-repeat url(assets/happy.png)';
 canvas.dataset.renderer='portrait';
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
 if(context){
  portrait(canvas,context).then(draw=>{render=draw}).catch(()=>{render=null});
  canvas.addEventListener('webglcontextlost',()=>{render=null;key='';canvas.dataset.renderer='portrait'});
 }
 return (t,mood)=>{
  if(t-prev<.075||!canvas.offsetWidth)return;
  const next=mood||(t%5<.2?'wink':'happy');
  prev=t;
  if(render){
   render(t,next,.45+.4*Math.sin(t*3));
   if(canvas.dataset.renderer!=='3d'){
    canvas.style.background='none';canvas.dataset.renderer='3d';
   }
  }else if(key!==next){
   key=next;canvas.style.background='center / contain no-repeat url(assets/'+key+'.png)';
  }
 };
}
