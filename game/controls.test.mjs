import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const nodes={},events={},orientation={angle:0,addEventListener(){}}
let time=0,timeout,requests=0
const window={isSecureContext:true,DeviceOrientationEvent:{requestPermission(){requests++;return 'granted'}},
 addEventListener(k,f){events[k]=f}, removeEventListener(k){delete events[k]}}
const document={getElementById:id=>nodes[id]??={style:{},setPointerCapture(){}},addEventListener(){}}
const ctx=vm.createContext({window,document,screen:{orientation},performance:{now:()=>time},
 setTimeout:(f,ms)=>timeout={f,ms},clearTimeout:()=>timeout=null})
vm.runInContext(readFileSync(new URL('public/controls/index.html',import.meta.url),'utf8').split('<script>')[1].split('</script>')[0],ctx)
const {curve,lateral,filter}=ctx
for(const [a,b,g] of [[0,0,20],[90,20,0],[180,0,-20],[270,-20,0],[-90,-20,0]]){
 for(const sign of [1,-1])assert.ok(Math.abs(lateral(b*sign,g*sign,a)-20*sign)<1e-6)
}
assert.ok(Math.abs(lateral(60,30,0)-14.4775)<.001)
assert.equal(curve(3),0)
assert.equal(curve(-40),-1)
assert.equal(curve(24),1)
assert.ok(Math.abs(filter(filter(0,1,20),1,20)-filter(0,1,40))<1e-9)
const enable=nodes.enable.onclick
assert.equal(requests,0)
window.isSecureContext=false
await enable()
assert.equal(requests,0)
window.isSecureContext=true
await enable()
assert.equal(requests,1)
const send=gamma=>{time+=100;events.deviceorientation({beta:0,gamma})}
send(null)
assert.equal(timeout.ms,2000)
for(const x of [20,8,9,8,7,8,10])send(x)
assert.equal(nodes.value.textContent,'0%')
send(34)
assert.equal(nodes.value.textContent,'79%')
assert.equal(timeout.ms,750)
timeout.f()
assert.equal(nodes.value.textContent,'0%')
assert.ok(!events.deviceorientation)
delete window.DeviceOrientationEvent.requestPermission
await enable()
assert.ok(events.deviceorientation)
orientation.angle=90
send(0)
assert.ok(!events.deviceorientation)
for(const result of [()=> 'denied',()=>{throw Error()}]){
 window.DeviceOrientationEvent.requestPermission=result
 await enable()
 assert.ok(!events.deviceorientation)
}
window.DeviceOrientationEvent.requestPermission=async()=> 'granted'
const pending=enable()
nodes.off.onclick()
await pending
assert.ok(!events.deviceorientation)
await enable()
nodes.pad.onpointerdown({pointerId:1,clientX:30})
assert.ok(!events.deviceorientation)
nodes.pad.onpointermove({pointerId:1,clientX:94})
assert.equal(nodes.value.textContent,'100%')
nodes.pad.onpointercancel({pointerId:1})
assert.equal(nodes.value.textContent,'0%')
console.log('PASS simulated axes, filter, calibration, permissions, stale input, rotation and touch takeover')
