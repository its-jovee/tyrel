const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const base='http://localhost:5189/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']});
 try{
  await Promise.all([390,1366].map(async width=>{
   const phone=width===390;
   const p=await browser.newPage({viewport:{width,height:phone?844:882},isMobile:phone,hasTouch:phone});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   const shot=name=>p.screenshot({path:'output/playwright/'+name+width+'.png',scale:'css',fullPage:true});
   const screen=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   await p.goto(base+'network.html?model=1&session=example-fortress.json');await p.waitForSelector('.hypothesis');
   await p.evaluate(()=>document.fonts.ready);
   await screen();await shot('network');
   assert.match(await p.innerText('.readout'),/share a room/);
   for(const cb of await p.locator('.netNodes input').all())if(await cb.isChecked())await cb.click();
   assert.match(await p.innerText('.netFooter'),/Prior only/);
   await p.click('[data-reset]');await p.locator('.formula summary').first().click();
   await p.click('[data-model=walls]');await screen();await p.click('[data-model=coast]');
   await p.selectOption('#source','example-burrows.json');
   await p.waitForSelector('.readout:has-text("own room")');
   await shot('apart');
   await p.selectOption('#source','example-join.json');await p.waitForSelector('.readout:has-text("1 join observed")');
   await p.click('.markers button:has-text("Before join")');
   assert.match(await p.innerText('.readout'),/0 joins/);
   await p.click('.markers button:has-text("Joined")');await shot('joined');
   await p.click('#run');await p.waitForTimeout(1200);await p.click('#run');
   await p.setInputFiles('#file','sessions/example-idle.json');await p.waitForSelector('.netFooter:has-text("Prior only")');await screen();
   await p.goto(base+'?lab=1&session=example-fortress.json');
   await p.click('#focus');await p.waitForSelector('body[data-mode=review]');
   assert.match(await p.innerText('#speedLabel'),/17.0s/);
   await p.locator('#seek').fill('1296');assert.match(await p.innerText('.readout'),/54s/);await screen();
   await p.goto(base+'?demo=1');
   await p.click('[data-action=beach]');await p.waitForTimeout(1200);await shot('tutorial');
   await p.click('#start');await p.waitForTimeout(1350);await shot('personality');
   assert.deepEqual(errors,[]);
   console.log(width,'graph, toggles, examples, local import, lab playback, tutorial and thoughts passed.');
   await p.close();
  }));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
