import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:844,height:390}})
 await page.goto((process.env.SITE||'http://127.0.0.1:43128/')+'?check')
 await page.waitForFunction(()=>window.drive,null,{timeout:120000})
 const samples=await page.evaluate(()=>{
  const out=[]
  for(const sign of [-1,1])for(const speed of [20,31,40])for(const hand of [false,true]){
   drive.reset(-11,sign===1?-6:6,-Math.PI/2,speed)
   const keys=[sign===1?'KeyD':'KeyA',...(hand?['ShiftLeft']:[])]
   const press=type=>keys.forEach(code=>window.dispatchEvent(new KeyboardEvent(type,{code})))
   press('keydown')
   let high=0,air=0,slip=0,pitch=0,minContact=4,roll=0
   for(let i=0;i<95;i++){
    if(i===54)press('keyup')
    const s=drive.step(1,false)
    if(i<18)continue
    high=Math.max(high,Math.abs(s.pos[1]))
    pitch=Math.max(pitch,Math.abs(s.nose[1]))
    roll=Math.max(roll,Math.abs(s.roll||0))
    air=Math.max(air,s.air);minContact=Math.min(minContact,s.contact)
    slip=Math.max(slip,Math.abs(s.slip))
   }
   out.push({sign,speed,hand,heightCm:Math.round(high*100),air,minContact,slide:Math.round(slip*57.3),roll:Math.round(roll*57.3)})
  }
  return out
 })
 console.table(samples)
 for(const row of samples)assert(row.air===0&&row.minContact>=3&&row.heightCm<10&&row.slide>=7&&row.roll<=5)
}finally{await browser.close()}
