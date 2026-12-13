import type {Patch} from './repair/surface'

export const tank=60,capacity=1700
const storage='pothole.supplies.v1'
function restored(value:number,limit:number){
 return Number.isFinite(value)?Math.min(limit,Math.max(0,value)):limit
}
export class Supplies {
 fuel=tank
 asphalt=capacity
 private elapsed=0
 constructor(){
  try{
   const saved=JSON.parse(localStorage.getItem(storage)||'{}')
   this.fuel=restored(saved.fuel,tank)
   this.asphalt=restored(saved.asphalt,capacity)
  }catch{/* In private browsing the current run can still use supplies. */}
 }
 save(){
  this.elapsed=0
  try{localStorage.setItem(storage,JSON.stringify({fuel:this.fuel,asphalt:this.asphalt}))}catch{}
 }
 refill(){
  this.fuel=tank;this.asphalt=capacity;this.save()
 }
 drive(dt:number,speed:number,throttle:number,boost:boolean,eco=false){
  if(!this.fuel)return
  // Arcade scale: about three kilometres of cruise per tank.
  const powered=Math.abs(throttle)
  const burn=(speed>.25?speed*.016:0)+.13*powered+(boost?.62:0)
  this.fuel=Math.max(0,this.fuel-burn*dt*(eco?.75:1))
  this.elapsed+=dt
  if(!this.fuel||this.elapsed>=3&&burn>0)this.save()
 }
 pour(field:Patch,x:number,z:number,dt:number){
  const used=field.apply(x,z,true,dt,this.asphalt)
  this.asphalt-=used
  this.elapsed+=dt
  if(used&&(!this.asphalt||this.elapsed>=1))this.save()
  return used
 }
}
