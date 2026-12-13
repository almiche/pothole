import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.addInitScript(()=>{
  window.asks=0;window.decision='denied'
  Object.defineProperty(window.DeviceOrientationEvent,'requestPermission',{value:async()=>{window.asks++;return window.decision}})
 })
 await page.goto((process.env.SITE||'http://127.0.0.1:4196/')+'?check')
 await page.waitForFunction(()=>window.drive&&window.job,null,{timeout:120000})
 const tap=selector=>page.locator(selector).tap({timeout:60000})
 const axis=()=>page.evaluate(()=>+document.querySelector('#steer').style.getPropertyValue('--turn'))
 const sample=x=>page.evaluate(gamma=>window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:0,gamma})),x)
 assert.equal(await page.evaluate(()=>window.asks),0)
 await tap('#menu');await tap('#tilt')
 assert.equal(await page.locator('#tilt').textContent(),'Tilt denied')
 await page.evaluate(()=>window.decision='granted')
 await tap('#tilt')
 for(let i=0;i<7;i++){await sample(0);await page.waitForTimeout(90)}
 assert.equal(await page.locator('#tilt').textContent(),'Tilt on')
 const hold=async x=>{for(let i=0;i<9;i++){await sample(x);await page.waitForTimeout(55)}}
 await hold(4)
 assert.equal(await axis(),0)
 await hold(12)
 assert(await axis()>.12&&await axis()<.18)
 await hold(25)
 assert(await axis()>.54&&await axis()<.62)
 await hold(-35)
 assert(await axis()<-.94)
 await tap('#neutral')
 assert.equal(await axis(),0)
 await tap('#menu')
 await tap('#steer')
 assert.equal(await axis(),0)
 assert.equal(await page.locator('#tilt').textContent(),'Enable tilt')
 assert.deepEqual(errors,[])
 console.log('PASS no startup prompt, denial fallback, opt-in calibration, steering, recenter and touch takeover')
}finally{await browser.close()}
