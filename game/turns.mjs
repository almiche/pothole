import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:640,height:360}})
 await page.goto((process.env.SITE||'http://127.0.0.1:4196/')+'?check')
 await page.waitForFunction(()=>window.drive!==undefined,null,{timeout:120000})
 const samples=await page.evaluate(()=>{
  const output=[]
  for(const sign of [-1,1])for(const speed of [12,20,31,40]){
   const key=sign===1?'KeyD':'KeyA'
   drive.reset(-11,sign===1?-6:6,-Math.PI/2,speed)
   window.dispatchEvent(new KeyboardEvent('keydown',{code:key}))
   const turn=drive.step(54,false)
   window.dispatchEvent(new KeyboardEvent('keyup',{code:key}))
   const release=drive.step(45,false)
   const exit=drive.step(40,false)
   output.push({speed,sign,yaw:Math.round(Math.atan2(release.nose[2],release.nose[0])*57.3),slide:Math.round(turn.slip*57.3),release:Math.round(release.slip*57.3),exit:Math.round(release.speed),x:release.pos[0].toFixed(1),later:Math.round(exit.speed)})
  }
  return output
 })
 console.table(samples)
 for(const s of samples){
  assert.ok(s.sign*s.yaw>70&&s.sign*s.yaw<100)
  assert.ok(Math.abs(s.release)<5&&s.exit>=12&&s.later>12)
 }
 console.log('PASS turn recovery')
}finally{await browser.close()}
