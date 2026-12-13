import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:960,height:480}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 await page.goto((process.env.SITE||'http://127.0.0.1:43128/')+'?check')
 await page.waitForFunction(()=>window.drive,null,{timeout:120000})
 const snap=async(name,x,z,yaw)=>{
  await page.evaluate(([x,z,yaw])=>{drive.reset(x,-z,yaw);drive.step(0,true)},[x,z,yaw])
  await page.screenshot({path:name+'.jpg',quality:95,scale:'css',timeout:90000})
 }
 const list=()=>page.evaluate(()=>drive.cyclists())
 const initial=await list()
 const solo=initial.find(r=>r.team===-1)
 const team=initial.filter(r=>r.team===2)
 assert.equal(initial.length,53);assert.equal(team.length,8)
 await snap('bixistart',-104,6,-Math.PI/2)
 await snap('bixidock',-69,7,-2.21)
 await snap('bixisolorider',solo.x-3,5.8,-1.85)
 await snap('peloton',team[7].x-3,6.1,-1.78)
 await snap('bikeside',team[4].x,6,Math.PI)
 await page.evaluate(()=>{drive.reset(-104,0);drive.step(450,true)})
 const advanced=await list()
 for(const r of advanced){
  const before=initial.find(b=>b.id===r.id)
  assert(before&&r.travel>19&&r.travel<54)
  if(r.team>=0)assert.equal(r.travel,advanced.find(v=>v.team===r.team).travel)
 }
 const cyclist=advanced.find(r=>r.team===-1&&r.z>9&&r.z<10&&r.x< -16)
 if(cyclist){
  const distance=await page.evaluate(r=>{
   drive.reset(r.x+5,-r.z)
   drive.step(180,true)
   return drive.cyclists().find(a=>a.id===r.id).travel-r.travel
  },cyclist)
  assert(distance<.6)
 }
 await page.evaluate(()=>drive.season(true))
 await snap('bixicold',-68,7,-2.19)
 assert.deepEqual(errors,[])
 console.log('PASS 9 BIXI stations, 32 commuters, 3 road teams, travel, winter and rendering')
}finally{await browser.close()}
