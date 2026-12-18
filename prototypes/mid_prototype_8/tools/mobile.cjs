const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const base='http://localhost:5189/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const errors=[];
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3});
  page.on('pageerror',e=>errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const shot=name=>page.screenshot({path:'output/playwright/'+name+'.png',scale:'css'});
  await page.goto(base+'?demo=1');
  await page.waitForSelector('#head[data-renderer="3d"]',{timeout:10000});
  await shot('chat3d');
  await page.tap('[data-action=beach]');await page.tap('#start');
  const box=await page.locator('#beach').boundingBox(),footer=await page.locator('#voice').boundingBox();
  assert.ok(box.y+box.height>=footer.y+footer.height&&footer.y>box.height*.72);
  const {spawn}=await import('../crabs.js');
  const pos=c=>[box.x+box.width*(.03+.94*c.x/104),box.y+box.height*(.22+.755*c.z/160)];
  const [coral]=spawn(7);
  await page.touchscreen.tap(...pos(coral));await page.waitForTimeout(300);
  await shot('heart');
  await page.tap('#ask');await page.tap('#suggestions button:nth-child(2)');
  assert.match(await page.innerText('#say'),/behind/);
  await page.tap('#dig');await page.touchscreen.tap(...pos({x:20,z:52}));await page.tap('#pour');
  await shot('bottom');
  const client=await page.context().newCDPSession(page);
  const point=(x,z)=>{const [u,v]=pos({x,z});return {x:u,y:v}};
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point(12,37)]});
  for(let n=0;n<60;n++){
   await page.waitForTimeout(32);
   await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point(12+1.25*n,37+5*Math.sin(n*.1))]});
  }
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await shot('ridge');
  const frames=await page.evaluate(()=>new Promise(resolve=>{
   let last=performance.now(),start=last,d=[];
   function frame(time){
    if(time>last)d.push(time-last);last=time;
    if(time-start>6000)resolve({fps:Math.round(1000*d.length/(time-start)),p95:d.sort((a,b)=>a-b)[Math.floor(d.length*.95)].toFixed(1)});
    else requestAnimationFrame(frame);
   }
   requestAnimationFrame(frame);
  }));
  console.log('Phone layout with WebGL, real touch, dig and chat',frames);
  await shot('tide');
  await page.setViewportSize({width:320,height:640});
  await page.tap('#ask');await shot('compact');
  assert.equal(await page.locator('body').evaluate(b=>b.scrollWidth),320);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
