// Run with Node 24 and --experimental-transform-types.
import assert from 'node:assert/strict'
import {Patch,Ride,roadCutouts} from './repair/surface.ts'
import {pockets} from './repair/loads.ts'
import {Supplies,capacity} from './supplies.ts'
const patches=Array.from({length:4},(_,index)=>new Patch(1,index))
const mask=roadCutouts(patches)
const mix=new Supplies()
const shapes=new Set()
const stats=patches.map(()=>({min:Infinity,max:0,shallow:Infinity,deep:0}))
for(let i=0;i<256;i++){
 const kind=i%4,field=patches[kind],s=stats[kind]
 const seed=(Math.imul(0x9e3779b9,i)+151)>>>0
 field.reshape(seed,kind)
 assert(field.inside.length>100&&field.required>80&&field.required<capacity)
 assert(field.inside.every(p=>p.depth>0&&Math.abs(p.x)<1.5&&Math.abs(p.z)<1.26))
 shapes.add(field.nodes.map(p=>+(p.depth>0)).join(''))
 s.min=Math.min(s.min,Math.round(field.required));s.max=Math.max(s.max,Math.round(field.required))
 s.shallow=Math.min(s.shallow,Math.round(field.maxDepth*100));s.deep=Math.max(s.deep,Math.round(field.maxDepth*100))
 const dry=field.nodes.map(p=>p.depth)
 mix.refill()
 const full=mix.asphalt
 mix.pour(field,0,0,3)
 const extra=field.skim(0,0)
 assert(extra>0&&extra<full-mix.asphalt)
 const total=field.inside.reduce((n,p)=>n+p.loose*6.4,0)
 assert(Math.abs(total+extra+mix.asphalt-full)<1e-6)
 field.reshape(seed,kind)
 assert.deepEqual(field.nodes.map(p=>p.depth),dry)
 const zones=pockets(field)
 assert(zones.length>=4&&zones.length<=8)
 assert(Math.abs(zones.reduce((n,z)=>n+z.need(),0)-field.required)<1e-6)
 for(const z of zones){
  const want=z.need()
  assert(z.target()>.25&&z.target()<.8)
  assert.equal(z.deposit(1,1),1)
  const topUp=z.deposit(1.55,capacity)
  assert(z.high())
  assert(Math.abs(z.skim()-(1+topUp-want))<1e-6)
 }
 assert.equal(field.level,100)
 for(const z of zones){z.pack(.42);assert(z.loose());z.pack(1);assert(!z.loose())}
 assert.deepEqual(field.score(10),{coverage:100,flatness:100,compaction:100,time:10})
 field.restore(field.inside.map(p=>[p.depth/.82,0]))
 assert(field.level===100)
 field.restore(field.inside.map(p=>[0,p.depth]))
 assert.deepEqual(field.score(10),{coverage:100,flatness:100,compaction:100,time:10})
 if(i%4===3)mask.refresh()
}
assert.equal(shapes.size,256)
const rideHeight=height=>{
 const ride=new Ride()
 let max=0
 for(let i=0;i<220;i++){
  ride.step(1/90,(x,z)=>Math.abs(x)<.74&&Math.abs(z)<.5?height:0)
  max=Math.max(max,Math.abs(ride.y))
 }
 return max
}
assert(rideHeight(0)===0&&rideHeight(.18)>.025&&rideHeight(-.18)>.01)
console.table(stats)
console.log('PASS 256 distinct shapes, deterministic restoration, volume conservation and wheel response')
