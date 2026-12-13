import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.goto((process.env.SITE||'http://127.0.0.1:4196/')+'?check&story&title')
 await page.waitForFunction(()=>window.drive&&window.job,null,{timeout:120000})
 const step=n=>page.evaluate(n=>drive.step(n,true),n)
 const shot=async name=>page.screenshot({path:name+'.jpg',scale:'css',quality:93,timeout:120000})
 if(process.env.PORTRAIT)await page.setViewportSize({width:390,height:844})
 await page.locator('.ph-play').tap()
 const before=await step(105)
 await shot('intro')
 assert(await page.locator('#cinema.opening').isVisible())
 await step(17);await shot('impact')
 const impact=await page.locator('#cinema .impact').boundingBox()
 assert(impact.x>=0&&impact.x+impact.width<=page.viewportSize().width)
 assert.equal(await page.locator('#cinema .impact').textContent(),'TBNK !\nCallisse !')
 await step(295);await shot('grille')
 const after=await step(268);await shot('climb')
 assert.deepEqual(before.pos,after.pos);assert.equal(before.fuel,after.fuel)
 assert.equal(await page.evaluate(()=>job.state().time),75)
 await step(127);await shot("skyline");await step(26)
 assert(!await page.evaluate(()=>drive.cinema.active()))
 await page.locator('#menu').tap();await page.locator('#replay').tap()
 await page.locator('#skipMovie').tap()
 await step(0);await shot('city')
 await page.setViewportSize({width:390,height:844})
 for(const [i,n,file] of [[3,412,'bill'],[11,430,'alien'],[14,694,'last']]){
  await page.evaluate(i=>drive.cinema.start(i,()=>{}),i)
  await step(n);await shot(file)
  await page.keyboard.press('Escape')
  assert(!await page.evaluate(()=>drive.cinema.active()))
 }
 assert.deepEqual(errors,[])
 console.log('PASS cinematic timing, pause, replay, touch skip, portrait, finale')
}finally{await browser.close()}
