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
 let last=result.car.x,side=result.car.z
 for(const [id,x,z] of result.frames){
  assert.equal(id,result.car.id);assert(Math.hypot(last-x,side-z)<3.6);last=x;side=z
 }
 assert(result.frames.at(-1)[4]>=1)
 // Long idle and crossing runs, measured against the same centres as the renderer.
 const contacts=await page.evaluate(()=>{
  let checked=0,stopped=false
  for(const [x,z,yaw,speed] of [[-88,-6,-Math.PI/2,0],[-87,-6,-Math.PI/2,25],[-3,-48,-Math.PI/2,0],[-7,-6,-Math.PI/2,14]]){
   drive.reset(x,-z,yaw,speed)
   for(let i=0;i<930;i++){
    const self=drive.step(1,false)
    for(const car of drive.vehicles()){
     const dx=car.x-self.pos[0],dz=car.z-self.pos[2]
     if(dx*dx+dz*dz>80||self.pos[1]>1.5)continue
     const cx=-Math.sin(car.angle),cz=-Math.cos(car.angle)
     const [fx,,fz]=self.nose
     if(car.speed<.1)stopped=true
     let separated=false
     for(const [u,v] of [[cx,cz],[-cz,cx],[fx,fz],[-fz,fx]]){
      const reach=3.3*Math.abs(u*fx+v*fz)+1.58*Math.abs(u*fz-v*fx)+car.halfLength*Math.abs(u*cx+v*cz)+car.halfWidth*Math.abs(u*cz-v*cx)
      if(Math.abs(u*dx+v*dz)>=reach-.015)separated=true
     }
     if(!separated)throw Error(JSON.stringify({i,car,pos:self.pos,fx,fz}))
     checked++
    }
   }
  }
  return {checked,stopped}
 })
 console.log(contacts)
 assert(contacts.checked>50&&contacts.stopped)
 assert.deepEqual(errors,[])
 console.log('PASS stable lanes, continuous car identity and impact')
}finally{await browser.close()}
