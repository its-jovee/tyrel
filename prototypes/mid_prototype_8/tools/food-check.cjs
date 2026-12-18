const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const base='http://localhost:5189/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  await Promise.all([390,1366].map(async width=>{
   const phone=width===390;
   const p=await browser.newPage({viewport:{width,height:phone?844:882},hasTouch:phone,isMobile:phone});
   p.setDefaultTimeout(9000);
   const errors=[];
   p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   const shot=name=>p.screenshot({path:'output/playwright/'+name+width+'.png',scale:'css'});
   await p.context().setOffline(phone);
   await p.goto((phone?pathToFileURL(process.cwd()+'/latest.html').href:base+'network.html')+'?session=example-switch.json&lens=food&t=18');
   await p.waitForSelector('.workNode');await p.evaluate(()=>document.fonts.ready);
   await shot('switch');
   const weights=()=>p.locator('.workRow strong').allTextContents();
   assert.deepEqual(await weights(),['32.8%','32.8%','34.4%']);
   await p.fill('#second','5');assert.equal((await weights())[0],'40.3%');
   await p.fill('#second','3');assert.deepEqual(await weights(),Array(3).fill('33.3%'));
   await p.selectOption('#source','example-delivery.json');
   await p.waitForSelector('.latestChoice:has-text("straight to Coral")');
   await p.click('#coachTab');await p.waitForSelector('#coach h2:has-text("another to Coral")');
   await p.context().setOffline(false);
   await p.goto(base+'?session=example-doorway.json');
   await p.waitForSelector('.observation');assert.match(await p.innerText('.observation'),/gap you dug/);
   await p.click('[data-action=chip0]');assert.match(await p.innerText('#answers'),/teammate/);
   await p.addInitScript(()=>{
    const frames=[];let time;
    window.requestAnimationFrame=cb=>frames.push(cb);
    window.ticks=n=>{
     if(!time)time=performance.now();
     while(n-->0)frames.splice(0).forEach(cb=>cb(time+=1000/24));
    };
   });
   const ticks=n=>p.evaluate(n=>window.ticks(n),n);
   await p.goto(base+'?lab=1&observe=1&lens=food');
   await p.waitForSelector('#voice #head',{state:'attached'});
   await p.evaluate(()=>document.fonts.ready);await ticks(28);
   await p.waitForFunction(()=>{window.ticks(2);return document.querySelector('#head')?.dataset.renderer==='3d'},null,{polling:70});
   assert.equal(await p.getAttribute('[data-lens="food"]','aria-pressed'),'true');
   await shot('forage-lab');
   assert.equal(await p.isVisible('#voice #head'),true);
   assert.equal(await p.locator('#head').getAttribute('data-renderer'),'3d');
   await p.goto(base+'?demo=1');
   await p.click('[data-action=beach]');await p.click('#start');
   await p.evaluate(()=>document.fonts.ready);
   await ticks(30);await shot('forage');
   const b=await p.locator('#beach').boundingBox();
   const field=Math.min(b.width*.94,b.height*.755);
   const pt=(x,z)=>({x:b.x+b.width/2+field*(x-52)/104,y:b.y+b.height*(.22+.755*z/160)});
   const device=await p.context().newCDPSession(p);
   const touch=(type,pt)=>device.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[pt]:[]});
   const a=pt(78,45),dest=pt(60,79);
   if(phone)await touch('touchStart',a);
   else{await p.mouse.move(a.x,a.y);await p.mouse.down()}
   await ticks(1);
   for(let i=1;i<=12;i++){
    const q={x:a.x+(dest.x-a.x)*i/12,y:a.y+(dest.y-a.y)*i/12};
    if(phone)await touch('touchMove',q);else await p.mouse.move(q.x,q.y);
    await ticks(1);
   }
   if(phone)await touch('touchEnd');else await p.mouse.up();
   await ticks(3);await shot('handoff');
   await ticks(1850);await p.click('#finish');await p.waitForSelector('.observation');
   assert.match(await p.innerText('#thread'),/berry straight to Teal/);
   assert.deepEqual(errors,[]);
   console.log(width,'3D Thomas, berry handoff, food choices, timeline, career question and saved replay passed');
  }));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
