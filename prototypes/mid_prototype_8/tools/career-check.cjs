const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {pathToFileURL}=require('node:url');
const {readFile}=require('node:fs/promises');
const assert=require('node:assert/strict');
const base='http://localhost:5189/';
const file=name=>pathToFileURL(process.cwd()+'/'+name).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  await Promise.all([390,1366].map(async width=>{
   const p=await browser.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390,acceptDownloads:true});
   p.setDefaultTimeout(12000);
   const errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,150))}});
   const shot=name=>p.screenshot({path:'output/playwright/'+name+width+'.png',scale:'css',fullPage:true});
   const click=id=>p.locator('[data-action="'+id+'"]').first().click();
   const open=async url=>{
    await p.goto(url);
    await p.waitForSelector('.caseOutcome');
    await p.evaluate(()=>document.fonts.ready);
    assert.match(await p.innerText('.measured'),/3 carries increased/);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   };
   if(width===390)await p.context().setOffline(true);
   await open((width===390?file('network.html'):base+'network.html')+'?coach=1');
   await shot('coaching');
   await p.getByText('Their different needs',{exact:true}).click();
   assert.match(await p.innerText('.caseOutcome'),/in writing/);
   await p.getByText('Trying out walls',{exact:true}).click();
   assert.equal(await p.locator('.caseOutcome').count(),0);
   await p.click('#modelTab');await p.waitForSelector('.hypothesis');
   await p.click('#coachTab');await p.click('.openDebrief');
   await p.waitForSelector('.observation');
   assert.match(await p.innerText('.observation'),/room of its own/);
   await p.waitForSelector('#head[data-renderer="3d"]');
   await click('chip0');await click('reply');
   await p.fill('#thought','I need a quiet morning before I share a draft.');
   await p.click('button[type=submit]');await click('work-focus');
   assert.equal(await p.locator('[data-action=keep-work]').count(),1);
   await click('keep-work');await click('explore');
   await p.waitForTimeout(330);
   assert.match(await p.innerText('#checks'),/uninterrupted/);
   await shot('explore');
   await click('back');await click('remove-work');await click('explore');
   assert.equal(await p.innerText('#checks'),'');
   await p.goto(file('latest.html')+'?game=1&session=example-burrows.json&moment=layout');
   await click('chip2');
   assert.equal(await p.locator('[data-action=reply]').count(),0);
   assert.match(await p.innerText('#answers'),/leave it on the beach/);
   await p.goto(file('index.html')+'?demo=1');
   await p.click('[data-action=beach]');await p.click('#start');await p.waitForSelector('#voice');
   await p.waitForSelector('#head[data-renderer="3d"]');
   await p.context().setOffline(false);
   if(width===1366){
    await p.goto(base+'?lab=1&session=example-burrows.json&moment=layout');
    await click('chip1');await click('reply');await p.fill('#thought','I make time for people to write down ideas first.');await p.click('button[type=submit]');
    await click('work-flexibility');await click('keep-work');
    const download=p.waitForEvent('download');await p.click('#export');
    const path=await (await download).path(),data=JSON.parse(await readFile(path));
    assert.equal(data.transcript.at(-1).action,'confirmed_work_check');
    await p.goto(base+'network.html?coach=1');await p.waitForSelector('.caseOutcome');
    await p.setInputFiles('#file',path);await p.waitForSelector('text=Kept in Explore');
    assert.match(await p.innerText('#coach'),/I make time/);
    assert.equal(await p.locator('.demoFlag').count(),0);
   }
   assert.deepEqual(errors,[]);console.log(width,'career branches, file and HTTP, confirmation, Explore and removal passed.');
   await p.close();
  }));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
