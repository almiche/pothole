import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.goto((process.env.SITE||'http://127.0.0.1:43161/')+'?check')
 await page.waitForFunction(()=>window.drive&&window.job,null,{timeout:120000})
 const step=(n,r=false)=>page.evaluate(([n,r])=>drive.step(n,r),[n,r])
 const shot=name=>page.screenshot({path:name+'.jpg',scale:'css',quality:93,timeout:120000})
 const reset=(...args)=>page.evaluate(a=>drive.reset(...a),args)
 const cdp=await page.context().newCDPSession(page)
 const point=async(selector)=>{const r=await page.locator(selector).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}}
 const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 await step(1,true)
 await shot('touchLayout')
 assert.equal(await page.locator('[data-pad=ShiftLeft],#steer i').count(),0)
 const gas=await point('[data-pad=KeyW]'),brake=await point('#brake')
 await page.locator('[data-pad=KeyW]').tap()
 assert((await step(2)).armed)
 await touch('touchStart',gas)
 const cruise=await step(93)
 assert(cruise.armed&&cruise.speed>8)
 await touch('touchMove',brake)
 const stop=await step(200)
 assert(!stop.armed&&stop.speed<.8)
 await touch('touchEnd');await step(2)
 await touch('touchStart',brake)
 const back=await step(90)
 await touch('touchEnd')
 assert(back.pos[0]<stop.pos[0]-.55)
 console.log('PASS gas, slide to brake, hold still, reverse')
 await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1.65})
 await page.waitForFunction(()=>document.body.style.transform.includes('scale'))
 await step(0,true)
 assert(await page.evaluate(()=>document.querySelector('#pedals').getBoundingClientRect().right<=visualViewport.width+visualViewport.offsetLeft+1))
 await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1})
 await page.waitForFunction(()=>!document.body.style.transform)
 for(const [width,height] of [[320,568],[390,844],[844,390]]){
  await page.setViewportSize({width,height})
  const a=await page.locator('#steer').boundingBox(),b=await page.locator('#pedals').boundingBox()
  assert(a.x+a.width<b.x&&b.x+b.width<=width&&b.height>=60)
 }
 console.log('PASS zoom and small phone layouts')
 for(const [x,z,yaw,len] of [[54,0,Math.PI,74],[176,0,0,78],[120,-24,-Math.PI/2,100]]){
  await reset(x,z,yaw,19)
  const a=await step(Math.ceil(len/22*90)+22)
  console.log('link',x,z,a.pos,a.hits)
  assert(Math.hypot(a.pos[0]-x,a.pos[2]+z)>len-8)
 }
 await reset();await step(1,true)
 if(!process.env.QUICK){
  await page.addStyleTag({content:'body>:not(canvas){display:none!important}'})
  for(const [name,eye,aim] of [
   ['metroA',[35,3,81],[32,2.36,69]],
   ['metroB',[127,3,-91],[138,3.8,-105]],
   ['hotel',[130,95,-89],[85,55,49]],
   ['stadium',[214,66,-91],[351,51,-105]],
   ['metroC',[-29,2,7],[-19,2.1,18]],
   ['hotelFront',[96,2.4,25],[95,3.6,39]]
  ]){
   await page.evaluate(([e,t])=>drive.inspect(e,t),[eye,aim]);await shot(name)
  }
  for(const kind of [0,1,2,3]){
   const veh=await page.evaluate(k=>drive.vehicles().find(c=>c.kind===k),kind)
   if(!veh)continue
   const {angle:a,x,z}=veh
   const eye=[x-4*Math.sin(a)+5*Math.cos(a),2.2,z-4*Math.cos(a)-5*Math.sin(a)]
   await page.evaluate(([e,t])=>drive.inspect(e,t),[eye,[x,1,z]])
   await shot('fleet'+kind)
  }
  await page.evaluate(()=>drive.season(true))
  await page.evaluate(()=>drive.inspect([127,3,-91],[138,3.8,-105]));await shot('metroWinter')
 }
 assert.deepEqual(errors,[])
 console.log('PASS crossings and scene checks')
}finally{await browser.close()}
