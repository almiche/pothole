import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {sfx} from '../music'
const {smoothstep,clamp}=T.MathUtils
const V=T.Vector3
// One short visual skid. The physics body remains asleep at the actual bay.
export function arrival(site:T.Group,truck:T.Group){
 const smoke=new T.Group(),door=new T.Group(),dust=new T.Group()
 site.add(smoke,dust,door)
 const cloud=new T.SphereGeometry(1,10,7)
 const puff=new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xe7e4dd})
 const haze=new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xeab890})
 const ring=new T.Mesh(new T.RingGeometry(.9,1,48),new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xffea69,side:T.DoubleSide}))
 ring.rotation.x=-Math.PI/2;site.add(ring)
 for(let i=0;i<18;i++){
  smoke.add(new T.Mesh(cloud,puff))
  dust.add(new T.Mesh(cloud,haze))
 }
 function panel(w:number,h:number,d:number,x:number,y:number,z:number,color:number){
  const mesh=new T.Mesh(new RoundedBoxGeometry(w,h,d,3,.04),new T.MeshStandardMaterial({color,roughness:.43}))
  mesh.position.set(x,y,z);door.add(mesh)
 }
 panel(1.22,.87,.12,-.61,.93,0,0x0b3648)
 panel(1.12,.69,.055,-.61,.96,-.067,0x24566b)
 panel(1.1,.05,.05,-.61,1.18,-.106,0xffaf35)
 panel(.22,.07,.06,-.95,1.26,-.11,0x121622)
 panel(1.19,.64,.09,-.6,1.66,0,0x101827)
 panel(1.05,.52,.11,-.6,1.66,0,0x36617a)
 const parked=new V(),rotation=new T.Quaternion()
 let doorSound=false,landed=false,atBay=false
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 function begin(parkedAlready:boolean){
  parked.copy(truck.position);rotation.copy(truck.quaternion)
  atBay=parkedAlready||reduced
  doorSound=landed=false
  if(!atBay)sfx('skid')
 }
 function animate(age:number,start:T.Vector3,hero:T.Group,mate:T.Group,foot:T.Vector3,lookout:T.Vector3,
  pose:(g:T.Group,p:T.Vector3,yaw:number,pace:number)=>void){
  const brake=smoothstep(age,0,.63),launch=smoothstep(age,.64,1.21),run=smoothstep(age,1.13,2.77)
  const roll=atBay?0:1-brake
  truck.position.copy(parked).add(new V(-5.9*roll**2,0,.8*roll))
  truck.quaternion.copy(rotation)
  truck.rotateY(-.17*Math.sin(roll*Math.PI));truck.rotateX(atBay?0:-.052*Math.sin(brake*Math.PI))
  if(age>.49&&!doorSound){doorSound=true;sfx('door')}
  if(age>1.19&&!landed){landed=true;sfx('suspension')}
  door.position.copy(start).add(new V(1.58,0,-1.06))
  const swing=smoothstep(age,.53,.83)*(1-smoothstep(age,1.18,1.51))
  door.visible=swing>.035
  door.rotation.y=-swing*1.22
  const leap=new V(.57+.16*launch,.47*(1-launch)+Math.sin(launch*Math.PI)*.67,-.94-1.91*launch).add(start)
  leap.lerp(foot,run)
  leap.y+=Math.sin(run*Math.PI)*.25
  pose(hero,leap,1.28*(1-launch),run>0&&run<1?1:0)
  hero.rotation.z=.17*Math.sin(run*Math.PI)
  const hop=smoothstep(age,.83,1.5)
  const other=start.clone().add(new V(-.49,.4*(1-hop)+.35*Math.sin(Math.PI*hop),-1-1.38*hop))
  pose(mate,other.lerp(lookout,smoothstep(age,1.44,2.86)),1.25*(1-hop),1)
 }
 function show(age:number,start:T.Vector3,active:boolean,cast:T.Group[]){
  const t=smoothstep(age,.24,1.14),k=smoothstep(age,1.13,1.65)
  smoke.visible=active&&!atBay&&t>0&&t<1
  dust.visible=ring.visible=active&&!reduced&&k>0&&k<1
  door.visible=active&&door.visible
  if(!active)return
  cast[0].visible=age>.68;cast[1].visible=age>.86
  puff.opacity=.58*(1-t);haze.opacity=.69*(1-k)
  for(let i=0;i<18;i++){
   const a=2.4*i,p=smoke.children[i],d=dust.children[i]
   p.position.copy(start).add(new V(-2.1-i*.24-t,.2+t*(.44+.23*Math.sin(a)),(i%2?1:-1)*(1.17+t*.69)))
   p.scale.setScalar(.14+t*(.42+.13*Math.cos(a)))
   d.position.copy(start).add(new V(.73+Math.cos(a)*k*1.47,.11+.27*Math.sin(k*Math.PI),-2.85+Math.sin(a)*k))
   d.scale.setScalar(.06+.18*(1-k))
  }
  ring.position.copy(start).add(new V(.73,.08,-2.85))
  ring.scale.setScalar(.2+k*1.44);ring.material.opacity=1-k
 }
 function frame(age:number,start:T.Vector3,hero:T.Group,cam:T.PerspectiveCamera,eye:T.Vector3,look:T.Vector3){
  const pull=smoothstep(age,.42,.92),follow=smoothstep(age,1.15,1.75),settle=smoothstep(age,1.96,2.98)
  const truckLocal=truck.position.clone().sub(site.position)
  const focus=truckLocal.clone().add(new V(.2,.89,0)).lerp(start.clone().add(new V(.71,1.24,-1.63)),pull)
  focus.lerp(hero.position.clone().add(new V(0,.86,0)),follow)
  const back=new V(4.24,1.09,-5.44).lerp(new V(1.43,.52,-3.96),pull)
  back.lerp(new V(2.55,1.49,-2.65),follow)
  if(cam.aspect<1)back.multiplyScalar(1.56)
  const anchor=focus.clone().add(back)
  if(!reduced)anchor.y+=Math.sin(age*53)*.052*Math.max(0,1-Math.abs(age-1.2)*6)
  // Cut on the impact before the axis changes to the overhead work view.
  if(age<2.27){
   eye.copy(anchor);look.copy(focus);cam.fov=cam.aspect<1?64:55-pull*6
  }else{
   eye.y+=1.12*(1-settle);eye.x+=.43*(1-settle)
  }
 }
 function end(){
  truck.position.copy(parked);truck.quaternion.copy(rotation)
  door.visible=smoke.visible=dust.visible=ring.visible=false
 }
 return {begin,animate,show,frame,end,caption:(age:number)=>age<.53?(atBay?'':'SKRRRT!'):age<1.17?'CLAC!':age<1.58?'HOP!':age<2.27?'ON Y VA!':''}
}
