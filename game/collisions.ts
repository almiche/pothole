import {Vector3} from 'three'

type TrafficCar={id:number,p:Vector3,angle:number,speed:number}
type Impact={
 age:number,clear:number,dx:number,dz:number,twist:number,
 offset:Vector3,yaw:number,roll:number
}

// Half lengths and widths in metres. Test the four separating axes in the
// horizontal plane. The truck's suspension stays entirely with Rapier.
const truckLength=3.13,truckWidth=1.16,carLength=2.12,carWidth=.92

export function createImpacts(){
 const contacts=new Map<number,Impact>()
 function step(dt:number,player:Vector3,velocity:Vector3,cars:TrafficCar[],heading?:Vector3){
  const delta=new Vector3()
  let impact=0
  for(const [id,s] of contacts){
   s.age+=dt;s.clear+=dt
   if(s.age>2.6&&s.clear>.45){contacts.delete(id);continue}
   // Critically damped return to the lane. An impulse starts with zero
   // displacement and reaches its maximum after about a quarter second.
   const u=s.age*3.8,envelope=u*Math.exp(1-u)
   s.offset.set(s.dx*envelope,0,s.dz*envelope)
   s.yaw=s.twist*envelope*Math.cos(s.age*3)
   s.roll=-.39*s.twist*Math.sin(12*s.age)*Math.exp(-4*s.age)
  }
  const speed=Math.hypot(velocity.x,velocity.z)
  const h=heading??velocity,mag=Math.hypot(h.x,h.z)
  const fx=mag>.01?h.x/mag:0,fz=mag>.01?h.z/mag:-1
  for(const car of cars){
   const x=car.p.x-player.x,z=car.p.z-player.z
   if(x*x+z*z>38||Math.abs(car.p.y-player.y)>1.55)continue
   const cx=-Math.sin(car.angle),cz=-Math.cos(car.angle)
   let depth=Infinity,nx=0,nz=0
   for(let k=0;k<4;k++){
    const ax=k===0?fx:k===1?-fz:k===2?cx:-cz
    const az=k===0?fz:k===1?fx:k===2?cz:cx
    const reach=truckLength*Math.abs(ax*fx+az*fz)+truckWidth*Math.abs(az*fx-ax*fz)
     +carLength*Math.abs(ax*cx+az*cz)+carWidth*Math.abs(az*cx-ax*cz)
    const dist=ax*x+az*z,overlap=reach-Math.abs(dist)
    if(overlap<depth){
     const sign=dist<0?-1:1
     nx=sign*ax;nz=sign*az;depth=overlap
    }
   }
   if(depth<=0)continue
   // Latch on the underlying route, so the visual skid can't trigger a
   // second collision when the same car swings back towards the truck.
   const previous=contacts.get(car.id)
   if(previous&&(previous.clear<.45||previous.age<.85)){previous.clear=0;continue}
   const closing=(velocity.x-car.speed*cx)*nx+(velocity.z-car.speed*cz)*nz
   if(closing<.65)continue
   impact=Math.max(impact,closing)
   const impulse=Math.min(8.5,.31*closing)
   delta.x-=nx*impulse;delta.z-=nz*impulse

   // Glancing blows push outward. A centred bumper hit deflects toward a
   // stable side keyed by car ID, avoiding a random flip as centres cross.
   const side=-cz*x+cx*z
   const sign=Math.abs(side)>.08?Math.sign(side):(car.id%2?1:-1)
   const lateral=sign*Math.abs(cx*nx+cz*nz)
   const force=Math.min(1,closing/18)
   contacts.set(car.id,{age:0,clear:0,offset:new Vector3(),yaw:0,roll:0,
    dx:force*(1.68*nx-2.2*lateral*cz),dz:force*(1.68*nz+2.2*lateral*cx),
    twist:sign*.52*force})
  }
  // Even a multi-car pileup can't reverse the player's momentum.
  delta.clampLength(0,Math.min(9,.32*speed+1))
  return {delta,impact}
 }
 return {step,pose:(id:number)=>contacts.get(id),reset:()=>contacts.clear()}
}
