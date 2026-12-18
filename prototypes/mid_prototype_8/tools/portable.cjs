// Build one file for the demo, from the same modules as the local server.
// The allowlist keeps participant data out of the inline recordings.
const {readFileSync,writeFileSync}=require('node:fs');
const {resolve,extname}=require('node:path');
const {build}=require(process.env.ESBUILD_PATH||'esbuild');
const read=p=>readFileSync(p,'utf8');
const asset=p=>'data:'+({'.png':'image/png','.woff2':'font/woff2','.glb':'model/gltf-binary'}[extname(p)])+';base64,'+readFileSync(p).toString('base64');
function body(name){return read(name+'.html').split(/<body[^>]*>/)[1].split('<script type="module">')[0]}
const records={};
for(const id of ['burrows','fortress','join','elsewhere','outline','guide','dig','carry','stay','fixer','carer','idle','rescue','catch','doorway','delivery','switch','blocked','priority','both','seconds','shore','inland','exit','redirect','reinforce','crossroads']){
 const name='example-'+id+'.json';
 const {version,initial,changes,seed,inputs,source}=JSON.parse(read('sessions/'+name));
 if(source!==id)throw Error('Refusing to package unexpected source '+name);
 records[name]={version,initial,changes,seed,inputs,source};
}
const images=Object.fromEntries(['happy','thinking','wink','grin','surprised'].map(key=>[key,asset('assets/'+key+'.png')]));
const css=['style.css','conversation.css','network.css'].map(read).join('\n').replace(/url\((assets\/[\w-]+\.woff2)\)/g,(_,p)=>'url('+asset(p)+')');
const study=read('study.html');
const page=`
 const params=new URLSearchParams(location.search);
 const game=['game','demo','lab','bot'].some(key=>params.has(key));
 document.body.className=game?'':'analysis';
 document.body.innerHTML=game?${JSON.stringify(body('index'))}:${JSON.stringify(body('network'))};
 // Relative query links keep working if the HTML file is moved or renamed.
 document.addEventListener('click',e=>{
  const a=e.target.closest('a');if(!a)return;
  const path=a.getAttribute('href')||'';
  if(path.startsWith('./?')){e.preventDefault();location.search='?game=1&'+path.slice(3)}
  if(path==='study.html'){e.preventDefault();location.search='?review=1'}
  if(path.startsWith('network.html?')){e.preventDefault();location.search=path.slice(12)}
  if(path==='network.html'){e.preventDefault();location.search='?t=15'}
 });
 if(params.has('review')){
  document.body.className='';
  document.body.innerHTML=${JSON.stringify(body('study'))};
  const style=document.createElement('style');
  style.textContent=${JSON.stringify(study.split('<style>')[1].split('</style>')[0])};
  document.head.append(style);
  ${study.split('<script type="module">')[1].split('</script>')[0]}
 }else if(game)await import('./app.js');else await import('./network-page.js');
`;
(async()=>{
 const result=await build({
  stdin:{contents:page,resolveDir:process.cwd()},bundle:true,platform:'browser',format:'esm',target:'es2022',minify:true,write:false,
  alias:{'three/addons':resolve('vendor/addons'),three:resolve('vendor/three.module.js')},
  define:{EMBEDDED_RECORDINGS:JSON.stringify(records),INLINE_FACES:JSON.stringify(images),INLINE_MODEL:JSON.stringify(asset('assets/tynel-head.glb'))},
  plugins:[{name:'inline-local-assets',setup(build){
   build.onLoad({filter:/\/(guide|coach-view)\.js$/},args=>{
    const contents=read(args.path)
     .replace("new URL('./assets/tynel-head.glb',import.meta.url).href",'INLINE_MODEL')
     .replace("'center / contain no-repeat url(assets/happy.png)'","'center / contain no-repeat url('+INLINE_FACES.happy+')'")
     .replace("'center / contain no-repeat url(assets/'+key+'.png)'","'center / contain no-repeat url('+INLINE_FACES[key]+')'")
     .replace("'assets/thinking.png'",'INLINE_FACES.thinking');
    return {contents,loader:'js'};
   });
  }}]});
 const script=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
 const notices=['vendor/LICENSE','assets/geist-LICENSE.txt','assets/pixelify-sans-LICENSE.txt'].map(read).join('\n').replace(/--/g,'—');
 writeFileSync('latest.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1,viewport-fit=cover"><title>Thomas · A home for the crabs</title><link rel="icon" href="'+images.happy+'"><style>'+css+'</style></head><body><script type="module">'+script+'</script></body></html>\n<!-- '+notices+' -->\n');
})().catch(e=>{console.error(e);process.exitCode=1});
