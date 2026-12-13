import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 await page.goto((process.env.SITE||'http://127.0.0.1:4196/')+'?check')
 await page.waitForFunction(()=>window.drive&&window.job,null,{timeout:120000})
 const step=(n=0,r=false)=>page.evaluate(([n,r])=>({...drive.step(n,r),...job.state()}),[n,r])
 const shot=async (name,n=0)=>{
  const v=await step(n,true)
  console.log(name,v.phase,v.dirty,v.time.toFixed(1),v.mix.toFixed(1))
  await page.screenshot({path:name+'.jpg',scale:'css',quality:90,timeout:90000})
 }
 await page.locator('#park').tap()
 for(let i=0;i<120&&(await step(2)).phase==='drive';i++){}
 for(const [n,label] of [[29,'skrrt'],[44,'door'],[16,'leap'],[58,'sprint'],[38,'panels'],[75,'sweep']])await shot(label,n)
 const client=await page.context().newCDPSession(page)
 const finger=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y}]})
 await finger('touchStart',422,195)
 for(let n=0;n<35;n++){
  const v=await step(29)
  if(v.phase!=='clean')break
  const target=await page.evaluate(()=>job.debrisPoint())
  if(!target)break
  await finger('touchMove',...target)
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))

 }
 await finger('touchEnd')
 await shot('pour',1)
 assert.equal((await step()).phase,'pour')
 await finger('touchStart',422,195);await step(84);await finger('touchEnd');await shot('high',1)
 const high=await step()
 await page.locator('[data-key=KeyX]').tap()
 await shot('skim',1)
 const skim=await step()
 assert(high.high&&skim.mix>high.mix)
 await page.locator('[data-key=KeyQ]').tap()
 await step(74)
 await finger('touchStart',422,195);await finger('touchEnd');await shot('slam',10)
 await page.setViewportSize({width:390,height:844})
 await page.waitForFunction(()=>document.querySelector('canvas').width===390)
 await shot('phoneJob',2)
 assert.deepEqual(errors,[])
 console.log('PASS touch cleaning, overfill, skim, tamp and rotation')
}finally{await browser.close()}
