import * as T from 'three'
const {clamp,smoothstep}=T.MathUtils
const up=new T.Vector3(0,1,0)

// The steering target and road velocity are independent: the body can lead the
// actual path through a corner without the driver needing to countersteer.
export function slideDemand(steer:number,forward:number,hand:boolean){
 const bend=smoothstep(Math.abs(steer),.27,.87)
 return hand?1:bend*smoothstep(forward,7,15)*.72
}
export function guide(v:T.Vector3,omega:T.Vector3,front:T.Vector3,right:T.Vector3,
 steer:number,slide:number,traction:number,hand:boolean,dt:number){
 const forward=v.dot(front),side=v.dot(right),speed=Math.hypot(forward,side)
 const grip=smoothstep(traction,.16,.92),turn=Math.abs(steer)
 const yaw=-steer*Math.sign(forward)*Math.min(Math.abs(forward)*.26,2.53+.33*smoothstep(speed,17,29),109/(speed+.1))*(.51+.49*grip)
 const returning=turn<.16
 const blend=1-Math.exp(-dt*(returning?20:13)*(.5+grip*.5))
 omega.y=clamp(omega.y+(yaw-omega.y)*blend,-2.9,2.9)
 if(forward<1.2||speed<2)return
 const angle=Math.atan2(-side,forward)
 const target=steer*slide*(hand?.49:.23)
 const rate=(returning?13.5:hand?8.2:11.5)*(.055+.945*grip)
 const step=clamp((angle-target)*(1-Math.exp(-dt*rate)),-3.8*dt,3.8*dt)
 v.applyAxisAngle(up,-step)
 // Bleed speed in a tight turn to fit the Montréal intersections.
 const tight=smoothstep(turn,.18,.79)
 const limit=T.MathUtils.lerp(47,hand?15.2:17.6,tight)
 // Trim extreme boost speeds on committed turns before crossing the far curb.
 const excess=clamp(speed-26,0,22)*smoothstep(turn,.16,.64)*grip
 if(excess>0){
  const slow=1-Math.min(excess,excess*15*dt)/speed
  v.x*=slow;v.z*=slow
 }
 const reduction=clamp((speed-limit)*8.3,0,68)*dt*grip
 if(reduction>0){v.x*=1-reduction/speed;v.z*=1-reduction/speed}
}
