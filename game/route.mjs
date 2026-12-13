import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
 await page.goto((process.env.SITE||'http://127.0.0.1:4196/')+'?check')
 const ready=()=>page.waitForFunction(()=>window.drive&&window.job,null,{timeout:120000})
 await ready()
 const shot=name=>page.screenshot({path:name+'.jpg',quality:91,scale:'css',timeout:60000})
 const step=(n=0,r=false)=>page.evaluate(([n,r])=>({...drive.step(n,r),...job.state()}),[n,r])
 const tap=id=>page.locator(id).tap({timeout:60000})
 const details=()=>page.evaluate(()=>job.fields.map(f=>[f.seed,f.inside.length,Math.round(f.maxDepth*100),Math.ceil(f.required)]))
 const initial=await details()
 console.log('sites',initial)
 assert.equal(new Set(initial.map(f=>f[0])).size,4)
 assert.ok(Math.max(...initial.map(f=>f[2]))-Math.min(...initial.map(f=>f[2]))>=6)
 assert.ok(initial.every(f=>f[3]>40&&f[3]<1700))
 const energy=await page.evaluate(()=>{
  const fuel=drive.supplies.fuel
  drive.step(50,false)
  const idle=drive.supplies.fuel
  drive.supplies.drive(1,20,1,false)
  const cruise=drive.supplies.fuel
  drive.supplies.drive(1,20,1,true)
  const boost=drive.supplies.fuel
  drive.supplies.fuel=.02
  return {fuel,idle,cruise,boost}
 })
 assert.equal(energy.fuel,energy.idle)
 assert(energy.cruise<energy.idle&&energy.cruise-energy.boost>energy.idle-energy.cruise)
 await page.keyboard.down('w')
 await step(120)
 await page.keyboard.down('b')
 const empty=await step(180,true)
 await page.keyboard.up('b');await page.keyboard.up('w')
 assert.equal(empty.fuel,0);assert(!empty.boosted&&empty.speed<.3)
 await tap('#reset');assert.equal((await step(1)).fuel,0)
 await tap('#depot')
 const loading=await step(90,true);assert(loading.service>0&&loading.fuel===0)
 await shot('loading')
 assert.equal((await step(220,true)).fuel,60)
 for(let i=0;i<4;i++){
  if(i===2)await page.evaluate(()=>drive.season(true))
  await tap('#park')
  const current=await step(380,true)
  assert.equal(current.phase,'clean');assert.equal(current.index,i)
  assert.equal(current.winter,i>=2)
  await shot('basin'+i)
  if(i===0){
   const result=await page.evaluate(()=>{
    const f=job.field,s=drive.supplies
    s.asphalt=1.25
    const used=s.pour(f,0,0,1)
    const first=f.save()
    s.pour(f,0,0,1)
    const exhausted=JSON.stringify(first)===JSON.stringify(f.save())&&s.asphalt===0
    const litres=first.reduce((sum,p)=>sum+p[0]*6.4,0)
    f.apply(0,0,false,1)
    const packed=f.save().reduce((sum,p)=>sum+(p[1]+p[0]*.82)*6.4,0)
    const tick=n=>drive.step(n,false)
    function key(code,on){window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))}
    function move(code,n){key(code,true);tick(n);key(code,false)}
    key('Space',true)
    for(const z of [-.83,-.4,0,.4,.83]){
     const a=job.state().aim
     move(z>a[2]?'ArrowDown':'ArrowUp',Math.round(Math.abs(z-a[2])*90/1.18))
     move('ArrowLeft',Math.round((job.state().aim[0]+1.27)*90/1.18));move('ArrowRight',194)
    }
    key('Space',false);drive.step(1)
    return {used,exhausted,litres,packed,phase:job.state().phase,time:job.state().time}
   })
   assert(result.exhausted&&result.used===1.25&&Math.abs(result.litres-result.used)<1e-7)
   assert(Math.abs(result.packed-result.used*.82)<1e-7)
   assert.equal(result.phase,'pour')
   await shot('runout');await tap('#delivery')
   const delivered=await step(1,true)
   assert.equal(delivered.mix,1700);assert(Math.abs(result.time-delivered.time-10)<.1)
   await page.keyboard.down('ArrowLeft');await step(97);await page.keyboard.up('ArrowLeft')
   await page.keyboard.down('ArrowUp');await step(63);await page.keyboard.up('ArrowUp')
   await step(40)
   await page.keyboard.down('Space');const held=await step(35,true);await page.keyboard.up('Space')
   assert.equal(held.mix,1700)
   const pouring=await step(1,true)
   assert(pouring.mix<1700&&pouring.mix>0)
  }
  const report=await step(7200,true)
  assert.equal(report.phase,'report')
  if(i===1){
   await tap('[data-key=KeyR]');await step(300,true)
   assert.deepEqual(await details(),initial)
   await tap('#park');assert.equal((await step(380,true)).index,1)
   await step(7200,true)
  }
  await tap('[data-key=Enter]')
  const returned=await step(300,true)
  assert.equal(returned.turn,i+1)
  if(i===0){
   await page.reload();await ready()
   const saved=await step()
   assert.equal(saved.turn,1);assert.equal(saved.mix,returned.mix)
   assert.equal(saved.respect,returned.respect);assert.deepEqual(await details(),initial)
  }
 }
 const next=await details()
 assert.notEqual(next[0][0],initial[0][0])
 assert.deepEqual(next.slice(1),initial.slice(1))
 assert.deepEqual(errors,[])
 console.log('PASS fuel, refill, last scoop, compaction, delivery, retry, reload, winter and rollover')
}finally{await browser.close()}
