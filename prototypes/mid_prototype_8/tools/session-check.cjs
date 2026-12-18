const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {readFile,unlink}=require('node:fs/promises');
const assert=require('node:assert/strict');
const base='http://localhost:5189/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']});
 const filename='check-'+process.pid+'-'+Date.now()+'.json',path='sessions/'+filename;
 let saved=false;
 try{
  const errors=[];
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
  page.on('pageerror',e=>errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const open=async url=>{
   await page.goto(base+url);
   await page.waitForSelector('body[data-mode=debrief]');await page.waitForTimeout(450);
  };
  await open('?lab=1&session=sessions/example-fixer.json');
  const line=await page.innerText('.observation');
  assert.match(line,/kid/);
  assert.equal(await page.locator('.rowMoment').count(),2);
  await page.screenshot({path:'output/playwright/lab.png'});
  await page.locator('#tracks .beat').nth(1).click();
  await page.waitForSelector('body[data-mode=review]');
  await page.click('#finish');await page.click('[data-action=chip1]');
  await page.click('[data-action=reply]');await page.fill('#thought','A saved follow-up.');await page.click('button[type=submit]');
  await page.locator('.rowMoment').first().click();
  await page.click('[data-action=correct]');await page.click('[data-action=cancel]');
  await page.click('[data-action=correct]');await page.fill('#thought','I was testing the water.');
  await page.click('button[type=submit]');
  assert.equal(await page.locator('[data-action=reply]').count(),0);
  const downloading=page.waitForEvent('download');await page.click('#export');
  await (await downloading).saveAs(path);saved=true;
  const file=JSON.parse(await readFile(path));
  assert.equal(file.source,'fixer');
  const original=JSON.parse(await readFile('sessions/example-fixer.json'));
  for(const key of ['events','metrics','candidates','chosen'])assert.deepEqual(file[key],original[key]);
  assert.equal(file.answers[file.chosen[0].id].followUp,'A saved follow-up.');
  assert.equal(file.answers[file.chosen[1].id].corrected,true);
  assert.equal(file.transcript.at(-1).action,'corrected');
  for(const prefix of ['','sessions/']){
   await open('?session='+prefix+filename);
   assert.equal(await page.innerText('.observation'),line);
   assert.match(await page.innerText('#answers'),/A saved follow-up/);
  }
  // Fail one clip draw, preserving the separate frame cache and all the questions.
  await page.evaluate(()=>{
   const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
   proto.drawImage=function(...args){
    if(this.canvas.id==='clip'){proto.drawImage=draw;throw Error('Simulated clip failure')}
    return draw.apply(this,args);
   };
   document.querySelector('[data-action=moment]').click();
  });
  assert.equal(await page.locator('#clip').getAttribute('width'),'216');
  assert.equal(await page.innerText('.observation'),line);
  for(const name of ['outline','guide','dig','carry','stay']){
   const sample=JSON.parse(await readFile('sessions/example-'+name+'.json'));
   await open('?session=example-'+name+'.json');
   assert.equal(await page.innerText('.observation'),sample.chosen[0].line);
   console.log(name,sample.chosen[0].line);
  }
  await page.goto(base+'study.html');
  await page.setInputFiles('#files',[path,'sessions/example-fixer.json']);
  await page.waitForSelector('tbody tr');assert.equal(await page.locator('tbody tr').count(),2);
  assert.match(await page.innerText('tbody'),/A saved follow-up/);
  assert.match(await page.innerText('tbody'),/Correction · I was testing the water/);
  await page.click('#clear');assert.equal(await page.locator('tbody tr').count(),0);
  console.log('Full export, both session URLs, timeline seek, saved reply and pilot import passed.');
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>{
   let cb,now;
   window.requestAnimationFrame=f=>{cb=f};
   window.advance=(n=1,dt=50)=>{for(let i=0;i<n;i++)cb(now=(now??performance.now())+dt)};
  });
  await page.goto(base+'?pilot=cold&lab=1');await page.waitForSelector('[data-action=beach]');
  const advance=(n,dt)=>page.evaluate(([n,dt])=>window.advance(n,dt),[n,dt]);
  await page.click('[data-action=beach]');await page.click('#start');await advance(1,42);
  const box=await page.locator('#beach').boundingBox();
  const {spawn}=await import('../crabs.js');
  const pos=c=>[box.x+box.width*(.03+.94*c.x/104),box.y+box.height*(.22+.755*c.z/160)];
  const [coral,teal]=spawn(7);
  await page.mouse.click(...pos(coral));await advance(1,42);
  await page.mouse.move(...pos(teal));await page.mouse.down();
  await page.mouse.move(220,340);await advance(6,50);await page.mouse.up();await advance(2);
  await page.mouse.move(104,320);await page.mouse.down();await advance(12);await page.mouse.up();
  await page.locator('#tuning input').first().evaluate(e=>{e.value=1.3;e.dispatchEvent(new Event('input'))});
  await advance(370,400);
  await page.waitForSelector('#pass');await page.fill('#thought','I pause.');await page.click('button[type=submit]');
  await page.waitForSelector('#clip');await page.getByText('Leave it aside',{exact:true}).click();
  const data=page.waitForEvent('download');await page.click('#export');
  const manual=JSON.parse(await readFile(await (await data).path()));
  for(const e of ['crab_pick','crab_tap','crab_drop','pour','tune'])assert.ok(manual.events.some(row=>row.type===e),e);
  assert.ok(manual.inputs.some(e=>e.phase==='move'));
  assert.equal(manual.cold.text,'I pause.');assert.equal(manual.transcript.at(-1).action,'skipped');
  const {restore}=await import('../session.js');
  const checked=restore(manual);
  assert.deepEqual(checked.record.chosen,manual.chosen);
  assert.deepEqual(checked.record.metrics,manual.metrics);
  assert.deepEqual(checked.record.events,manual.events);
  assert.deepEqual(checked.record.candidates,manual.candidates);
  assert.deepEqual(errors,[]);console.log('Hand-driven browser gestures, cold arm, tuning, skip and replay passed.');
 }finally{
  if(saved)await unlink(path);
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
