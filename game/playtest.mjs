import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 await page.goto((process.env.SITE||'http://127.0.0.1:4196/')+'?check&story&title')
 await page.waitForFunction(()=>window.drive&&window.job,null,{timeout:120000})
 const step=(n=0,r=false)=>page.evaluate(([n,r])=>({...drive.step(n,r),...job.state(),...drive.pursuit.state()}),[n,r])
 const shot=async name=>page.screenshot({path:name+'.jpg',scale:'css',quality:91,timeout:90000})
 await page.locator('.ph-play').tap()
 await page.locator('#skipMovie').tap()
 await shot('call')
 const turns=await page.evaluate(()=>{
  const log=[]
  for(const sign of [-1,1])for(const speed of [12,20,31]){
   const key=sign===1?'KeyD':'KeyA'
   drive.reset(-11,sign===1?-6:6,-Math.PI/2,speed)
   window.dispatchEvent(new KeyboardEvent('keydown',{code:key}))
   const bend=drive.step(54,false)
   window.dispatchEvent(new KeyboardEvent('keyup',{code:key}))
   const release=drive.step(45,false)
   log.push({speed,sign,yaw:Math.round(Math.atan2(release.nose[2],release.nose[0])*57.3),slide:Math.round(bend.slip*57.3),release:Math.round(release.slip*57.3),exit:Math.round(release.speed),pos:release.pos.map(Math.round)})
  }
  return log
 })
 console.log('turns',JSON.stringify(turns))
 await page.locator('#menu').tap()
 await page.locator('#chase').tap()
 await step(44,true);await shot('chase')
 await step(61,true);await page.locator('#tar').tap();await step(75,true)
 await page.keyboard.down('w')
 let escape=await step(30)
 await page.keyboard.down('b');escape=await step(405,true)
 await page.keyboard.up('b');await page.keyboard.up('w')
 console.log('boost escape',escape.notice,escape.gap,escape.distance)
 assert(!escape.active&&escape.notice.includes('ESCAPED'))
 await page.locator('#menu').tap();await page.locator('#chase').tap()
 await page.keyboard.down('Space')
 const caught=await step(392,true)
 await page.keyboard.up('Space')
 console.log('caught',caught.notice,caught.service,caught.respect)
 assert(!caught.active&&await page.evaluate(()=>drive.duty.active()))
 await step(160,true)
 for(let n=0;n<4;n++){await page.locator('#duty button').tap();await step(54,true)}
 assert(!await page.evaluate(()=>drive.duty.active()))
 await step(300,true)
 await page.locator('#park').tap()
 await step(8200,true)
 await page.locator('[data-key=Enter]').tap()
 await step(168,true)
 await page.locator("#skipMovie").tap()
 assert(await page.evaluate(()=>drive.campaign.paused()))
 await shot('dispatch')
 await page.locator('#accept').tap()
 assert(!await page.evaluate(()=>drive.campaign.paused()))
 assert.equal((await step()).turn,1)
 assert.deepEqual(errors,[])
 console.log('PASS driving, patrol escape, capture, depot, job and mission progression')
}finally{await browser.close()}
