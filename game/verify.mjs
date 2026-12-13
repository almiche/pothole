import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
const page=await browser.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:2,viewport:{width:844,height:390}})
const errors=[]
page.on('pageerror',e=>{console.log('ERROR',e);errors.push(e)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text())}})
page.on('response',r=>{if(!r.ok())console.log(r.status(),r.url())})
await page.goto((process.env.SITE||'http://127.0.0.1:4196/')+'?check')
await page.waitForFunction(()=>window.drive!==undefined,null,{timeout:100000})
const step=(n,r=false)=>page.evaluate(([n,r])=>drive.step(n,r),[n,r])
const reset=(...args)=>page.evaluate(a=>drive.reset(...a),args)
const cdp=await page.context().newCDPSession(page)
const point=async(selector,x=.5)=>{const r=await page.locator(selector).boundingBox();return {x:r.x+r.width*x,y:r.y+r.height/2}}
const press=(...pts)=>cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pts})
const up=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
const shot=async name=>{await step(1,true);await page.screenshot({path:name+'.jpg',quality:92,scale:'css',timeout:60000})}
const start=await step(65);console.log('stats',start.people,start.cars)
assert(start.people>8&&start.cars>3)
await shot('drive')
const go=await point('[data-pad=KeyW]')
await press(go,await point('#steer',.24))
const steer=await step(65);await up()
console.log('steer',steer.speed,steer.nose);assert(steer.speed>6&&steer.nose[2]<-.08)
await press(await point('#brake'));const brake=await step(55);await up()
assert(brake.speed<steer.speed)
await reset();await step(30);await press(go)
let ramp=await step(530);await shot('flight')
const landing=await step(245);await up()
console.log('ramp',ramp.peak,ramp.maxAir,ramp.speed,'landing',landing.landed,landing.contact,landing.pos,landing.speed)
assert(ramp.peak>7&&landing.landed&&landing.contact===4&&landing.speed>23)
for(const args of [[225,-6,-Math.PI/2,41],[-110,0,Math.PI/2,41],[0,170,0,41],[0,-80,Math.PI,41]]){
 await reset(...args);const e=await step(132)
 console.log('barrier',e.pos,e.edgeDelay)
 assert(e.edgeDelay>0&&e.pos[0]<269&&e.pos[0]>-148&&e.pos[2]>-208&&e.pos[2]<118)
}
for(const args of [[221,-94,Math.PI/2,27],[-124,80,Math.PI,27],[236,-76,0,27],[20,176,-Math.PI/2,27]]){
 await reset(...args);const e=await step(300)
 console.log('stunt',args,e.peak,e.maxAir,e.contact)
 assert(e.peak>5&&e.maxAir>1)
}
await page.locator('#park').tap()
await step(350);await shot('job')
assert.equal(await page.evaluate(()=>job.state().phase),'clean')
await press(await point('[data-key=Space]'));await step(65);await up()
console.log('blower debris left',await page.evaluate(()=>job.state().dirty))
await step(7300);await step(400,true)
await page.locator('[data-key=Enter]').tap();await step(300,true)
await page.locator('#menu').tap()
await page.locator('#powder').tap()
await page.waitForFunction(()=>document.querySelector('#season').textContent==='Summer',null,{timeout:90000})
await step(45);await press(go);const cold=await step(165);await up()
await shot('snow')
assert(cold.winter&&cold.depth>.03&&cold.speed>3)
assert.equal(errors.length,0);console.log('PASS')
}finally{await browser.close()}
