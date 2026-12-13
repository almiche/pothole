import * as T from 'three'
import {fleet} from './bikes'

const pi=Math.PI,{smoothstep}=T.MathUtils
// Street-side parking strips, clear of the walking line and the repair bays.
export const stations=[
 [-63,11.82,0],[102,11.82,0],[183,11.82,0],[-49,-98.8,pi],
 [76,-98.8,pi],[165,-98.8,pi],[77,83.18,pi],[-64,96.82,0],[185,-173.1,0]
]

// Arc length around a clockwise block. Every cyclist samples their own distance
// on the circuit, so the back of the pack takes the same corner as the leader.
function circuit(left:number,top:number,right:number,bottom:number){
 const radius=4.25,arc=radius*pi/2
 const w=right-left-radius*2,h=bottom-top-radius*2
 const length=2*(w+h)+4*arc
 const starts=[[left+radius,top,w],[right,top+radius,h],[right-radius,bottom,w],[left,bottom-radius,h]]
 function sample(distance:number){
  let d=((distance%length)+length)%length
  for(let i=0;i<4;i++){
   const [x,z,edge]=starts[i]
   if(d>edge+arc&&i<3){d-=edge+arc;continue}
   const a=i*pi/2,bend=Math.max(0,d-edge)/radius
   const u=Math.min(edge,d)+Math.sin(bend)*radius,v=(1-Math.cos(bend))*radius
   return {x:x+u*Math.cos(a)-v*Math.sin(a),z:z+u*Math.sin(a)+v*Math.cos(a),angle:a+bend,bend}
  }
  throw Error('Invalid cycle distance')
 }
 return {length,sample}
}
const routes=[
 circuit(-113.55,9.52,111.9,85.3),
 circuit(-113.55,-82,109,-11.92),
 circuit(131.88,10.13,229,84.15),
 circuit(132,-82.11,229,-11.91),
 circuit(-113.55,-174,-5,-96.42),
 circuit(132,-175.48,228,-96.52)
]
function position(route:number,distance:number,file:number,passing:number){
 const path=routes[route].sample(distance)
 let x=path.x,z=path.z,angle=path.angle
 // Narrow to single file past the big ramp and turn in behind the kerb.
 const rise=smoothstep(x,3,17)*(1-smoothstep(x,43,57))
 const narrow=(route===0&&z<15)?rise:0
 const single=(route===1||route===3)&&z> -16
 const lateral=single?0:(file+passing)*(1-narrow)
 x-=Math.sin(angle)*lateral;z+=Math.cos(angle)*lateral+2.42*narrow
 if(narrow>0){
  const slope=(u:number)=>6*u*(1-u)/14
  angle+=Math.atan(2.42*(x<17?slope((x-3)/14):x>43?-slope((x-43)/14):0))
 }
 return {x,z,angle,corner:path.bend>0?Math.sin(path.bend*2):0}
}
export function cycling(scene:T.Scene){
 const root=new T.Group(),moving=new T.Group()
 scene.add(root);root.add(moving)
 const docks=stations.map(([x,z,yaw],i)=>{
  const base=new T.Group()
  base.position.set(x,0,z);base.rotation.y=yaw;root.add(base)
  const parts=fleet(base,8,false)
  function dress(cold:boolean){parts.clear();parts.docks(i,cold);parts.finish()}
  dress(false)
  return {base,dress}
 })
 const riders:{id:number,route:number,team:number,slot:number,speed:number,d:number,x:number,z:number,yaw:number,lean:number,travel:number}[]=[]
 const seed=Math.floor(Math.random()*700)
 function add(route:number,team:number,slot:number,speed:number,d:number){
  riders.push({id:seed+riders.length,route,team,slot,speed,d,x:0,z:0,yaw:0,lean:0,travel:0})
 }
 for(const [index,path] of routes.entries()){
  const count=index===0?7:5
  const spacing=path.length/count
  const start=index===0?12+Math.random()*8:Math.random()*spacing
  for(let i=0;i<count;i++){
   add(index,-1,0,4.1+Math.random()*1.45,start+spacing*i+Math.random()*spacing*.13)
  }
 }
 for(const [route,team,number,start] of [[0,2,8,50+Math.random()*10],[5,1,7,Math.random()*routes[5].length],[3,3,6,Math.random()*routes[3].length]]){
  const pace=8.8+Math.random()*1.6
  for(let i=0;i<number;i++)add(route,team,i,pace,start-i*2.38)
 }
 const batch=fleet(moving,riders.length,true)
 let winter=false,previous=0
 const states=()=>riders.map(r=>({id:r.id,x:r.x,z:r.z,team:r.team,slot:r.slot,travel:r.travel,yaw:r.yaw}))
 const view=new T.Frustum(),projection=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),1.55)
 function update(t:number,player:T.Vector3,cold:boolean,working:boolean,camera:T.PerspectiveCamera){
  view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  if(cold!==winter){winter=cold;docks.forEach(s=>s.dress(cold))}
  for(const s of docks)s.base.visible=s.base.position.distanceToSquared(player)<105**2
  const dt=Math.max(0,t-previous);previous=t
  batch.clear()
  // A single travel clock per team keeps drafting gaps constant. Independent
  // start positions and speeds vary the commuters without changing identity.
  // A blocked rider stops short. The whole team checks its pace together,
  // preserving the drafting gaps all the way through a bend.
  const teams=new Map<number,number>()
  for(const r of riders){
   let pace=r.speed*(cold?.76:1)
   const dx=player.x-r.x,dz=player.z-r.z
   if(player.y<1.6&&dx*dx+dz*dz<225){
    const ahead=dx*Math.cos(r.yaw)-dz*Math.sin(r.yaw)
    const side=dx*Math.sin(r.yaw)+dz*Math.cos(r.yaw)
    if(ahead>0&&Math.abs(side)<2.32)pace*=smoothstep(ahead,4.7,12)
   }
   if(r.team<0)r.travel+=dt*pace
   else teams.set(r.team,Math.min(teams.get(r.team)??Infinity,pace))
  }
  for(const r of riders)if(r.team>=0)r.travel+=dt*teams.get(r.team)!
  for(const r of riders){
   const road=r.team>=0
   const distance=r.d+r.travel
   const file=road?(r.slot%2===0?-.58:.42):0
   let passing=0
   const length=routes[r.route].length
   for(const other of riders){
    if(other.route!==r.route||other.team===r.team)continue
    const gap=Math.abs((other.d+other.travel-distance)%length)
    passing=Math.max(passing,1-smoothstep(Math.min(gap,length-gap),3,11))
   }
   const {x,z,angle,corner}=position(r.route,distance,file,passing*(road?-.42:.76))
   r.x=x;r.z=z;r.yaw=-angle;r.lean=(road?.29:.147)*corner
   const range=(x-player.x)**2+(z-player.z)**2
   if(range>78**2||working&&range<22**2)continue
   sphere.center.set(x,1,z)
   if(!view.intersectsSphere(sphere))continue
   batch.place(x,.028,z,r.yaw,r.lean)
   batch.bike(r.id,r.travel,road,range<30**2)
   batch.rider(r.id,r.travel,road,cold,range<38**2,r.team)
  }
  batch.finish()
 }
 return {root,update,states}
}
