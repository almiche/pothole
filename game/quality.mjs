import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
const page=await browser.newPage({viewport:{width:960,height:540}})
const errors=[]
page.on('pageerror',e=>{console.log('ERROR',e);errors.push(e)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text())}})
page.on('response',r=>{if(!r.ok())console.log(r.status(),r.url())})
await page.goto((process.env.SITE||'http://127.0.0.1:4196/')+'?check')
await page.waitForFunction(()=>window.drive!==undefined,null,{timeout:60000})
const step=n=>page.evaluate(n=>{const {pos,speed,contact}=drive.step(n);return {pos,speed,contact,...job.state()}},n)
const shot=name=>page.screenshot({path:name+'.jpg',quality:85})
const press=k=>page.keyboard.press(k),hold=k=>page.keyboard.down(k),up=k=>page.keyboard.up(k)
const result=await page.evaluate(()=>{
 const tick=n=>drive.step(n,false)
 function input(code,pressed){window.dispatchEvent(new KeyboardEvent(pressed?'keydown':'keyup',{code}))}
 function hold(code,n){input(code,true);tick(n);input(code,false)}
 function go(x,z){
  const [u,,v]=job.state().aim
  hold(x>u?'ArrowRight':'ArrowLeft',Math.round(Math.abs(x-u)*90/1.18))
  hold(z>v?'ArrowDown':'ArrowUp',Math.round(Math.abs(z-v)*90/1.18))
 }
 drive.reset(-85,-6);tick(120);hold('KeyE',280)
 input('Space',true)
 for(const z of [-.55,0,.55]){go(-1,z);go(1,z)}
 input('Space',false)
 for(let i=0;i<8&&job.state().phase==='pour';i++){
  hold('Space',Math.round(job.state().target*.94*90))
 }
 for(let i=0;i<8&&job.state().pending;i++){
  while(job.state().beat<.85)tick(1)
  hold('Space',38)
 }
 drive.step(2)
 return [job.state(),job.field.score(job.state().time)]
})
console.log(result);await shot('quality')
await press('Enter');const report=await step(385)
console.log(report);await shot('success')
assert.ok(report.delta>0&&report.score.coverage>=78&&report.score.compaction>90)
assert.deepEqual(errors,[]);console.log('QUALITY PASS')
}finally{await browser.close()}
