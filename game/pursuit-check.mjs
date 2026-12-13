import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.goto((process.env.SITE||'http://127.0.0.1:43161/')+'?check')
 await page.waitForFunction(()=>window.drive&&window.job,null,{timeout:120000})
 const step=(n,r=false)=>page.evaluate(([n,r])=>({...drive.step(n,r),...drive.pursuit.state(),...drive.duty.state(),duty:drive.duty.active(),rep:job.state().respect}),[n,r])
 const shot=name=>page.screenshot({path:name+'.jpg',scale:'css',quality:94,timeout:120000})
 const start=async()=>{await page.locator('#menu').tap();await page.locator('#chase').tap()}
 await page.addStyleTag({content:'body.photo>:not(canvas){display:none!important}'})
 await page.evaluate(()=>{drive.reset(-43,-87,-Math.PI/2);drive.step(78);document.body.classList.add('photo');drive.inspect([-24,4.1,97],[-36,5.3,75])})
 await shot('plaza')
 await page.evaluate(()=>drive.inspect([-36,1.36,92],[-43,1.22,87]));await shot('sport')
 await page.evaluate(()=>document.body.classList.remove('photo'))
 await start()
 const base=await step(105,true)
 console.log('gap',base.gap,base.speed,base.active)
 assert(base.active)
 await shot('pursuer')
 await page.locator('#tar').tap()
 const slick=await step(75,true)
 console.log('slick',slick.gap,slick.skid,slick.shots,slick.mix,base.mix)
 assert(slick.skid>0&&slick.shots===1&&slick.mix===base.mix-45)
 await shot('oil')
 await page.keyboard.down('w');await page.keyboard.down('b')
 const escaped=await step(435,true)
 await page.keyboard.up('w');await page.keyboard.up('b')
 console.log('after tar',escaped.gap,escaped.distance,escaped.notice,escaped.active,escaped.duty)
 assert(!escaped.active&&!escaped.duty)
 await start()
 const busted=await step(385,true)
 console.log('cruise',busted.gap,busted.duty,busted.rep)
 assert(busted.duty)
 await shot('municipal')
 await step(155,true);await shot('quota')
 for(let i=0;i<3;i++){
  for(let n=0;n<48;n++){
   const a=await step(5)
   if(Math.abs(a.point-a.goal)<.07)break
  }
  await step(0,true);await page.locator('#duty button').tap()
  const a=await step(57,true)
  assert.equal(a.cuts,i+1)
 }
 const done=await step(1,true);assert.equal(done.mercy,3)
 await shot('orders')
 await page.locator('#duty button').tap()
 const release=await step(300,true)
 assert.equal(await page.evaluate(()=>drive.tickets[0].lead),0)
 assert.match(await page.locator('#incident').innerText(),/Quota/i)
 assert(!release.duty&&release.rep===base.rep+2)
 for(let n=1;n<4;n++){
  await start()
  const result=await step(570,true)
  assert(result.duty&&result.chapter===n)
  for(let tap=0;tap<4;tap++){await page.keyboard.press('Space');await step(50)}
  await step(276,true)
  assert.equal(await page.evaluate(i=>drive.tickets[i].lead,n),n)
 }
 await page.reload()
 await page.waitForFunction(()=>window.drive&&window.job,null,{timeout:120000})
 await step(2,true)
 assert.deepEqual(await page.evaluate(()=>drive.tickets.map(t=>t.lead)),[0,1,2,3])
 assert.match(await page.locator('#incident').innerText(),/Signataire/i)
 assert.deepEqual(errors,[])
 console.log('PASS harder cruise, tar, escape, arrest, City Hall and release')
}finally{await browser.close()}
