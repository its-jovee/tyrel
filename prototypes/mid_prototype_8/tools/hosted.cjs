// Package the standalone game with the public URL defaults. The offline
// artifact keeps opening in the presenter view when launched directly.
const {readFileSync,writeFileSync,mkdirSync}=require('node:fs');
const {join}=require('node:path');
const base=join(__dirname,'..');
const html=readFileSync(join(base,'latest.html'),'utf8');
const entry='<script type="module">';
if(!html.includes(entry))throw Error('Missing standalone game entry point');
const routing=`<script>
{
 const q=new URLSearchParams(location.search);
 if(!['game','demo','lab','bot','review','moments','lens','coach','view','model','network','t'].some(key=>q.has(key))){
   q.set(q.has('session')||q.has('pilot')||q.has('seed')?'game':'demo','1');
   history.replaceState(null,'',location.pathname+'?'+q+location.hash);
 }
}
</script>`;
const page=html.replace(entry,routing+entry).replace('<title>','<meta name="description" content="Make a home for three crabs before the tide comes in. A short game with Thomas from Tynel."><title>');
const dir=join(base,'output','hosted');
mkdirSync(dir,{recursive:true});
writeFileSync(join(dir,'index.html'),page);
