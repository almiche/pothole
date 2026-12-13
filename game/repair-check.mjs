import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(String(e));console.log(e)})
 await page.goto((process.env.SITE||'http://127.0.0.1:4196/')+'?check')
 await page.waitForFunction(()=>window.drive&&window.job,null,{timeout:120000})
 const step=(n,r=false)=>page.evaluate(([n,r])=>({...drive.step(n,r),...job.state()}),[n,r])
 const shot=name=>page.screenshot({path:name+'.jpg',scale:'css',quality:94,timeout:120000})
 const lead=process.argv.includes('--lead')
 if(lead){
  await page.evaluate(()=>localStorage.setItem('pothole.leads.v1','[3]'))
  await page.reload()
  await page.waitForFunction(()=>window.drive&&window.job,null,{timeout:120000})
  await page.evaluate(()=>{const t=drive.tickets[3];drive.reset(t.x-9,-t.z,-Math.PI/2,17)})
  await step(27,true)
  assert.match(await page.locator('#offerGoal').innerText(),/Signataire/i)
  await page.locator('#fixHere').tap()
 }else await page.locator('#park').tap()
 let a=await step(345,true)
 console.log('start',a.phase,a.count,a.dirty)
 assert.equal(a.phase,'clean')
 for(let i=0;i<24&&a.phase==='clean';i++){
  const p=await page.evaluate(()=>job.debrisPoint())
  await page.mouse.move(...p)
  await page.keyboard.down('Space')
  a=await step(24,true)
  await page.keyboard.up('Space')
 }
 console.log('clean',a.phase,a.dirty,a.time)
 assert.equal(a.phase,'pour')
 const cdp=await page.context().newCDPSession(page)
 const b=await page.locator('#touchJob [data-key=Space]').boundingBox()
 const press=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]})
 const release=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 const oldStock=a.mix
 await press()
 a=await step(84,true);assert.equal(a.mix,oldStock)
 await release();a=await step(1,true)
 console.log('over',a.high,a.mix,oldStock)
 assert(a.high&&a.mix<oldStock)
 await shot('overfill')
 await page.locator('[data-key=KeyX]').tap();a=await step(3,true)
 assert(!a.high&&a.selected>0)
 for(let n=1;n<a.count;n++){
  await press()
  a=await step(Math.round(a.target*.94*90),true)
  if(n===2)await shot('scoop')
  await release()
  a=await step(12,true)
  console.log('scoop',n,a.selected,a.phase,a.chain)
 }
 assert.equal(a.phase,'tamp')
 for(let i=0;i<a.count;i++){
  for(let j=0;j<21&&a.beat<.88;j++)a=await step(4)
  await step(0,true)
  await page.locator('[data-key=Space]').tap()
  a=await step(38,true)
  if(i===1)await shot('thump')
 }
 console.log('packed',a.pending,a.best,a.time)
 assert.equal(a.pending,0)
 await page.locator('[data-key=Enter]').tap()
 a=await step(830,true)
 console.log('result',a.phase,a.medal,a.score,a.wheelPeak)
 assert.equal(a.medal,'GOLD');assert.equal(a.phase,'report')
 assert.deepEqual(errors,[])
 await shot('medal')
 if(lead){
  assert.match(await page.locator('#job').innerText(),/froze the emergency contract/i)
  await page.locator('[data-key=Enter]').tap()
  await step(187,true)
  assert.equal(await page.evaluate(()=>localStorage.getItem('pothole.leads.v1')),'[]')
  console.log('PASS persisted lead, witness offer, contract frozen and case closed')
 }
 console.log('PASS metering, overfill, skim, rhythm and road test')
}finally{await browser.close()}
