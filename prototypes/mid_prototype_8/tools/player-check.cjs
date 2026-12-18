const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const base='http://localhost:5189/';
const file=pathToFileURL(process.cwd()+'/latest.html').href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']});
 try{
  await Promise.all([390,1366].map(async width=>{
   const phone=width===390;
   const p=await browser.newPage({viewport:{width,height:phone?844:900},isMobile:phone,hasTouch:phone});
   const errors=[];
   p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   p.setDefaultTimeout(9000);
   const shot=(name,fullPage=true)=>p.screenshot({path:'output/playwright/'+name+width+'.png',scale:'css',fullPage});
   const work=()=>p.locator('.workRow strong').allTextContents();
   const strategy=()=>p.locator('.roundKey b').allTextContents();
   const graph=()=>p.waitForSelector('.workNode');
   const fits=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   if(phone)await p.context().setOffline(true);
   await p.goto(phone?file:base+'network.html');
   await graph();await p.evaluate(()=>document.fonts.ready);await shot('player');await fits();
   const baseline=['33.3%','33.3%','33.3%'];
   const end=await work(),play=await strategy();
   assert.deepEqual(end,['54.5%','15.3%','30.2%']);
   await p.click('[data-transfer]');assert.deepEqual(await work(),baseline);assert.deepEqual(await strategy(),play);
   await p.click('[data-transfer]');assert.deepEqual(await work(),end);
   await p.locator('[data-action-id]').first().click();assert.equal((await work())[0],'49.0%');
   await p.click('[data-restore]');assert.deepEqual(await work(),end);
   for(const [second,pct] of [[0,'33.3%'],[5,'41.8%'],[10,'49.0%'],[15,'54.5%']]){
    await p.fill('#second',String(second));assert.equal((await work())[0],pct);
   }
   await p.click('#playerMarks button:first-child');
   await p.waitForSelector('.workRow strong:has-text("41.8%")');await p.click('#run');
   assert.equal(await p.locator('#trajectory .path0 circle').count(),2);
   await p.click('[data-follow]');await p.selectOption('#source','example-carer.json');
   await p.waitForSelector('.latestChoice:has-text("tapped Coral")');await p.fill('#second','54');
   assert.equal((await work())[0],'56.2%');
   await p.selectOption('#source','example-idle.json');await p.waitForSelector('.latestChoice:has-text("Prior only")');
   assert.deepEqual(await work(),baseline);
   await p.context().setOffline(false);
   await p.goto(base+'?lab=1&observe=1&bot=burrows');
   await graph();await p.selectOption('#speed','4');await p.click('[data-lens=ownership]');
   await p.waitForSelector('.workRow strong:has-text("54.5%")');await p.click('#freeze');
   assert.equal(await p.isVisible('#voice #ask #head'),true);await shot('live-player',false);await fits();
   assert.deepEqual(await work(),end);
   await p.selectOption('#speed','16');await p.click('#freeze');
   await p.waitForSelector('body[data-mode=review]',{timeout:20000});
   await p.fill('#seek','0');assert.deepEqual(await work(),baseline);
   await p.fill('#seek','360');assert.deepEqual(await work(),end);
   await p.click('#finish');await p.waitForSelector('.observation');
   await p.selectOption('#bot','manual');await p.selectOption('#speed','1');await p.click('#restart');await p.waitForSelector('body[data-mode=live]');
   await p.click('[data-follow]');
   const rect=await p.locator('#beach').boundingBox();
   await p.mouse.move(rect.x+rect.width/2,rect.y+rect.height*.76);await p.mouse.down();
   await p.waitForSelector('.latestChoice:has-text("poured sand")');await p.mouse.up();
   assert.equal(await p.isVisible('#voice #ask #head'),true);
   assert.deepEqual(errors,[]);
   console.log(width,'offline or HTTP, leave-one-out, transfer, backward seek, idle, carer, live bot, review and manual input passed.');
   await p.close();
  }));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
