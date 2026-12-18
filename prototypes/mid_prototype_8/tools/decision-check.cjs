const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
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
   const shot=(name,fullPage=false)=>p.screenshot({path:'output/playwright/'+name+width+'.png',scale:'css',fullPage});
   const offline=pathToFileURL(process.cwd()+'/latest.html').href;
   await p.context().setOffline(phone);
   await p.goto((phone?offline:base+'network.html')+'?moments=1&session=example-priority.json');
   await p.waitForSelector('.decisionQuote');await p.evaluate(()=>document.fonts.ready);
   assert.match(await p.innerText('.decisionQuote'),/Yellow first/);
   assert.match(await p.innerText('.rating'),/85/);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   await shot('choices',true);
   await p.click('.proof button:nth-child(2)');
   assert.match(await p.innerText('#time'),/53/);
   await p.click('.decisionActions button');
   await p.waitForSelector('#run:has-text("Pause")');
   await p.waitForSelector('#run:has-text("Play")');
   assert.match(await p.innerText('#time'),/57/);
   await p.click('.decisionActions a');
   await p.waitForSelector('.observation');await p.waitForTimeout(330);await shot('two-at-sea');
   assert.equal(await p.locator('.rowMoment').count(),2);
   assert.doesNotMatch(await p.innerText('body'),/Topic interest|85 \/ 100/);
   await p.click('[data-action=chip3]');
   assert.match(await p.innerText('#answers'),/wasn’t a choice/);
   assert.equal(await p.locator('[data-action=reply]').count(),0);
   await p.context().setOffline(false);
   await p.goto(base+'network.html?moments=1&session=example-exit.json');
   await p.waitForSelector('.decisionQuote:has-text("Teal ran out")');
   await p.selectOption('#source','example-switch.json');
   await p.waitForSelector('.decisionQuote:has-text("between those two trips")');
   await p.selectOption('#source','example-idle.json');
   await p.waitForSelector('.rating:has-text("Observation")');
   assert.equal(await p.locator('.tally').count(),0);
   await p.goto(base+'?session=example-priority.json');
   await p.click('[data-action=chip0]');
   assert.match(await p.innerText('#answers'),/who can wait/);
   await p.goto(base+'?lab=1&session=example-priority.json');
   await p.waitForSelector('#liveDecisions:has-text("Yellow first")');
   await p.locator('#seek').fill('1008');
   await p.waitForSelector('#liveDecisions:has-text("Waiting")');
   await p.goto(base+'study.html');
   // Check the pilot aggregation with in-memory fixtures only.
   const fixture=(file,response,source='manual')=>{
    const s=require('../sessions/example-'+file+'.json'),lead=s.chosen[0];
    return {name:file+'-'+source+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({
     ...s,source,transcript:[{action:'opened',id:lead.id}],answers:{[lead.id]:{id:lead.id,...response}}
    }))};
   };
   await p.setInputFiles('#files',[fixture('priority',{text:'Time',followUp:'My example'}),fixture('exit',{corrected:true,text:'Correction'}),fixture('idle',{skipped:true}),fixture('both',{text:'Test'},'bot')]);
   await p.waitForSelector('#replies');
   assert.match(await p.innerText('#decided'),/Opened 2 · Answered 1 · Follow-ups 1 · Corrections 1 · Skips 0/);
   assert.match(await p.innerText('#observed'),/Opened 1 · Answered 0 · Follow-ups 0 · Corrections 0 · Skips 1/);
   await p.click('#clear');assert.equal(await p.isVisible('#replies'),false);
   assert.deepEqual(errors,[]);
   console.log(width,'question picker, timestamps, replay, saved debrief, refusal, follow-up and rewind passed');
  }));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
