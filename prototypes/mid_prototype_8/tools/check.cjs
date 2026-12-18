// Uses a local Playwright install. REALTIME=1 leaves the browser clock alone.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const base='http://localhost:5189/',realtime=process.env.REALTIME;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:[process.env.WEBGL?'--enable-unsafe-swiftshader':'--disable-webgl']});
 try{
  const checks=['demo=1','bot=fixer'].flatMap(query=>[390,1366].map(width=>({query,width})));
  await Promise.all(checks.map(async({query,width})=>{
   const phone=width===390,label=(phone?'phone':'desktop')+'-'+query.split('=')[0];
   const page=await browser.newPage({viewport:{width,height:phone?844:882},hasTouch:phone,isMobile:phone});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
   if(!realtime)await page.addInitScript(()=>{
    const real=window.requestAnimationFrame.bind(window);
    let stamp;
    window.requestAnimationFrame=cb=>real(now=>cb(stamp=(stamp??now)+350));
   });
   const shot=async name=>page.screenshot({path:'output/playwright/'+label+'-'+name+'.png',scale:'css'});
   await page.goto(base+'?'+query);
   if(query==='demo=1'){
    await page.waitForSelector('[data-action=beach]');await page.waitForTimeout(220);await shot('intro');
    await page.click('[data-action=beach]');await shot('ready');await page.click('#start');
    if(phone){await page.touchscreen.tap(215,355)}
   }
   await page.waitForSelector('body[data-mode=live]');await page.waitForTimeout(realtime?12000:600);await shot('game');
   if(process.env.WEBGL)await page.waitForSelector('#head[data-renderer="3d"]');
   await page.waitForSelector('body[data-mode=film]',{timeout:150000});
   await page.waitForSelector('body[data-mode=debrief]',{timeout:40000});
   await page.waitForTimeout(350);await shot('debrief');
   assert.doesNotMatch(await page.innerText('body'),/null|undefined/);
   assert.ok(await page.locator('.rowMoment').count()>=1);
   if(query==='bot=fixer')assert.match(await page.innerText('.observation'),/kid.*path/);
   await page.click('[data-action=moment]');
   await page.click('[data-action=chip0]');await page.click('[data-action=reply]');
   await page.fill('#thought','A real example');await page.click('button[type=submit]');
   await page.locator('.rowMoment').first().click();await page.getByText('Something else',{exact:true}).click();
   await page.fill('#thought','My explanation');await page.click('button[type=submit]');await page.click('[data-action=decline]');
   await page.click('[data-action=explore]');await page.click('[data-action=back]');
   assert.equal(await page.locator('body').evaluate(b=>b.scrollWidth),width);
   assert.deepEqual(errors,[]);console.log(label,'passed through film, debrief, replies, Explore. No console errors.');
   await page.close();
  }));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
