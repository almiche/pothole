import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:960,height:480}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
 await page.goto((process.env.SITE||'http://127.0.0.1:43128/')+'?check')
 await page.waitForFunction(()=>window.drive,null,{timeout:120000})
 const shot=name=>page.screenshot({path:name+'.jpg',quality:92,scale:'css',timeout:90000})
 const at=async(x,z,yaw,name)=>{
  await page.evaluate(([x,z,yaw])=>{drive.reset(x,-z,yaw);drive.step(1)},[x,z,yaw])
  await shot(name)
 }
 await at(9,92,-1.02,'viger')
 await at(-2,-22,0,'bleury')
 await at(-79,-86,-Math.PI/2,'ste')
 await at(-9,-4,-1.23,'rene')
 await at(-98,-6,-Math.PI/2,'traffic')
 const result=await page.evaluate(()=>{
  const car=drive.vehicles().find(c=>c.z===-6&&c.x> -93&&c.x< -30)
  if(!car)throw Error('Missing oncoming test car')
  drive.reset(car.x-9,6,-Math.PI/2,21)
  const frames=[]
  for(let i=0;i<4;i++){
   const tick=drive.step(9,true)
   const actor=drive.vehicles().find(v=>v.id===car.id)
   frames.push([actor?.id,actor?.x,actor?.z,tick.speed,tick.hits])
  }
  return {frames,car}
 })
 console.log(result)
 await shot('collision')
 let last=result.car.x
 for(const [id,x,z] of result.frames){
  assert.equal(id,result.car.id);assert.equal(z,-6);assert(Math.abs(last-x)<2);last=x
 }
 assert(result.frames.at(-1)[4]>=1)
 assert.deepEqual(errors,[])
 console.log('PASS stable lanes, continuous car identity and impact')
}finally{await browser.close()}
