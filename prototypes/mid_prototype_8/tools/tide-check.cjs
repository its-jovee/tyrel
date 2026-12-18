const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const base='http://localhost:5189/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']});
 try{
  await Promise.all([390,1366].map(async width=>{
   const phone=width===390;
   const p=await browser.newPage({viewport:{width,height:phone?844:882},hasTouch:phone,isMobile:phone});
   p.setDefaultTimeout(11000);
   const errors=[];
   p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   const shot=name=>p.screenshot({path:'output/playwright/'+name+width+'.png',scale:'css'});
   const offline=pathToFileURL(process.cwd()+'/latest.html').href;
   await p.context().setOffline(phone);
   await p.goto((phone?offline:base+'network.html')+'?session=example-rescue.json&lens=timing&t=23');
   await p.waitForSelector('.workNode');await p.evaluate(()=>document.fonts.ready);
   assert.match(await p.innerText('.latestChoice'),/Prior only/);
   await p.fill('#second','25');assert.match(await p.innerText('.latestChoice'),/Carried Yellow/);
   await p.fill('#second','75');await shot('rescues');
   assert.match(await p.innerText('.roundNode'),/3 choices/);
   await p.selectOption('#source','example-catch.json');
   await p.waitForSelector('.latestChoice:has-text("New sand caught Yellow")');
   await p.click('#coachTab');await p.waitForSelector('#coach h2:has-text("it caught on the bank")',{state:'visible'});
   await p.context().setOffline(false);
   await p.addInitScript(()=>{
    let frame,time;
    window.requestAnimationFrame=cb=>{frame=cb};
    window.runTicks=(n)=>{
     if(time==null)frame(time=performance.now());
     while(n>0){const span=Math.min(8,n);frame(time+=span*1000/24);n-=span}
    };
   });
   await p.goto(base+'?demo=1');
   await p.click('[data-action=beach]');await p.click('#start');
   const ticks=n=>p.evaluate(t=>window.runTicks(t),n);
   await ticks(484);await shot('rip');
   await ticks(67);await shot('drift');
   assert.match(await p.innerText('#say'),/yellow shell/);
   const box=await p.locator('#beach').boundingBox();
   const x=box.x+box.width/2+Math.min(box.width*.94,box.height*.755)*.153,y=box.y+box.height*.17;
   const device=await p.context().newCDPSession(p);
   const touch=(type,x,y)=>device.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y}]});
   if(phone)await touch('touchStart',x,y);
   else{await p.mouse.move(x,y);await p.mouse.down()}
   for(let i=1;i<=12;i++){
    const u=x-box.width*.14*i/12,v=y+box.height*.51*i/12;
    if(phone)await touch('touchMove',u,v);else await p.mouse.move(u,v);
    await ticks(1);
   }
   if(phone)await touch('touchEnd');else await p.mouse.up();
   await ticks(4);await shot('saved');
   assert.match(await p.innerText('#say'),/back on dry sand/);
   await ticks(1360);await p.click('#finish');
   await p.waitForSelector('.observation');
   assert.match(await p.innerText('.observation'),/carried it back to dry sand/);
   await p.goto(base+'?demo=1');
   await p.click('[data-action=beach]');await p.click('#start');
   const u=box.x+box.width*.4,v=box.y+box.height*.39;
   await p.mouse.move(u,v);await p.mouse.down();
   for(let i=1;i<=32;i++){await p.mouse.move(u+4*i,v);await ticks(1)}
   await p.mouse.up();await ticks(15);await p.click('#probe');await ticks(18);
   assert.match(await p.innerText('#say'),/stripes/);await shot('test-wave');
   assert.equal(await p.isDisabled('#probe'),true);
   await ticks(44);assert.equal(await p.isEnabled('#probe'),true);
   assert.deepEqual(errors,[]);
   console.log(width,'rip, offshore drag, live rescue, current debrief and both example graphs passed');
   await p.close();
  }));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
