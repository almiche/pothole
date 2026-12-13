import {Vector3} from 'three'
import truck from './dually-meters.json'

export type TrafficCar={id:number,p:Vector3,angle:number,speed:number,halfLength:number,halfWidth:number}
type Impact={age:number,clear:number,offset:Vector3,velocity:Vector3,twist:number,yaw:number,roll:number}
const length=truck.length*.5+.06,width=truck.widthIncludingFlares*.5+.03

// Horizontal oriented boxes. Use the rendered pose, including the skid and yaw.
// p is the lane anchor. Recover the offset over time, never across the pickup.
export function createImpacts(){
 const contacts=new Map<number,Impact>()
 function step(dt:number,player:Vector3,velocity:Vector3,cars:TrafficCar[],heading:Vector3){
  const delta=new Vector3()
  let impact=0
  for(const [id,s] of contacts){
   s.age+=dt;s.clear+=dt
   s.velocity.multiplyScalar(Math.exp(-dt*5))
   s.offset.addScaledVector(s.velocity,dt)
   if(s.age>.3){
    const distance=s.offset.length()
    if(distance>0)s.offset.multiplyScalar(1-Math.min(1,dt*2.8,dt*4/distance))
   }
   s.yaw=s.twist*Math.sin(6*s.age)*Math.exp(-3*s.age)
   s.roll=-.27*s.twist*Math.sin(12*s.age)*Math.exp(-4*s.age)
   if(s.clear>2.6&&s.offset.lengthSq()<.00001)contacts.delete(id)
  }
  const mag=Math.hypot(heading.x,heading.z)||1,fx=heading.x/mag,fz=heading.z/mag
  for(const car of cars){
   if(Math.abs(car.p.y-player.y)>1.55)continue
   let state=contacts.get(car.id)
   const x=car.p.x+(state?.offset.x??0)-player.x,z=car.p.z+(state?.offset.z??0)-player.z
   const angle=car.angle+(state?.yaw??0),cx=-Math.sin(angle),cz=-Math.cos(angle)
   let depth=Infinity,nx=0,nz=0
   for(let k=0;k<4;k++){
    const ax=k===0?fx:k===1?-fz:k===2?cx:-cz,az=k===0?fz:k===1?fx:k===2?cz:cx
    const reach=length*Math.abs(ax*fx+az*fz)+width*Math.abs(az*fx-ax*fz)
     +car.halfLength*Math.abs(ax*cx+az*cz)+car.halfWidth*Math.abs(az*cx-ax*cz)
    const dist=ax*x+az*z,overlap=reach-Math.abs(dist)
    if(overlap<depth){const sign=dist<0?-1:1;nx=sign*ax;nz=sign*az;depth=overlap}
   }
   if(depth<=0)continue
   if(!state){
    state={age:5,clear:5,offset:new Vector3(),velocity:new Vector3(),twist:0,yaw:0,roll:0}
    contacts.set(car.id,state)
   }
   // Separation runs on every physics step, even while an impact is latched.
   state.offset.x+=nx*(depth+.002);state.offset.z+=nz*(depth+.002)
   const closing=(velocity.x-car.speed*cx)*nx+(velocity.z-car.speed*cz)*nz
   if(state.clear>.45&&closing>.65){
    impact=Math.max(impact,closing)
    const impulse=Math.min(9,.36*closing)
    delta.x-=nx*impulse;delta.z-=nz*impulse
    const side=-cz*x+cx*z
    const sign=Math.abs(side)>.08?Math.sign(side):(car.id%2?1:-1)
    const lateral=sign*Math.abs(cx*nx+cz*nz),force=Math.min(1,closing/18)
    state.velocity.set(7*nx-15*lateral*cz,0,7*nz+15*lateral*cx).multiplyScalar(force)
    state.twist=sign*.48*force;state.age=0
   }
   state.clear=0
   // A slow push must also clear a lane instead of dragging the car indefinitely.
   if(closing>.4&&state.age>.35){
    const side=Math.sign(-nz*x+nx*z)||(car.id%2?1:-1)
    state.velocity.x-=side*nz*dt*20;state.velocity.z+=side*nx*dt*20
   }
  }
  delta.clampLength(0,Math.min(9,.34*Math.hypot(velocity.x,velocity.z)+1))
  return {delta,impact}
 }
 return {step,pose:(id:number)=>contacts.get(id),reset:()=>contacts.clear()}
}
