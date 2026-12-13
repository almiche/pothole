import * as T from 'three'
import {sfx} from './music'
const V=T.Vector3
// Follow the player's driven line at a separate speed. Keep a bounded trail so
// the patrol takes the same ramps and street corners as the pickup.
export function patrol(scene:T.Scene,vehicle:(winter:boolean)=>T.Group){
 const root=new T.Group(),lamp=new T.PointLight(0x228aff,60,12)
 const red=new T.MeshBasicMaterial(),blue=new T.MeshBasicMaterial()
 const lights=new T.Group()
 for(const side of [-1,1]){
  const flash=new T.Mesh(new T.BoxGeometry(.654,.142,.29),side===1?red:blue)
  flash.position.set(side*.34,1.55,0);lights.add(flash)
 }
 lamp.position.set(0,2,0);root.add(lamp,lights);root.visible=false;scene.add(root)
 let car:T.Group|undefined,cold=false,age=0,velocity=0,caught=0,distance=0,gap=0,active=false
 let notice='',linger=0
 const trail:{p:T.Vector3,s:number}[]=[]
 const wheels:T.Object3D[]=[]
 const hud=document.createElement('div')
 hud.id='pursuit';hud.hidden=true;document.body.append(hud)
 function start(p:T.Vector3,heading:T.Vector3,winter:boolean){
  if(!car||cold!==winter){
   car?.removeFromParent();cold=winter;car=vehicle(winter)
   root.add(car);wheels.length=0
   for(const tag of ['FL','FR','RL','RR']){
    const wheel=car.getObjectByName('Wheel_'+tag)
    if(wheel)wheels.push(wheel)
   }
  }
  active=true;age=caught=distance=velocity=linger=0;gap=21
  trail.length=0
  root.position.copy(p).addScaledVector(heading,-gap)
  root.rotation.y=Math.atan2(-heading.x,-heading.z)
  trail.push({p:root.position.clone(),s:-gap},{p:p.clone(),s:0})
  root.visible=true;notice=''
  sfx('patrol_warning')
 }
 function stop(message=''){
  active=false;notice=message;linger=message?2.4:0;root.visible=false
 }
 function advance(dt:number,p:T.Vector3){
  if(!active){linger-=dt;return false}
  age+=dt
  const end=trail[trail.length-1],moved=p.distanceTo(end.p)
  if(moved>12){stop();return false}
  if(moved>.19){
   distance+=moved;gap+=moved
   trail.push({p:p.clone(),s:distance})
  }
  if(age<1.3)return false
  velocity=Math.min(24,velocity+12*dt)
  gap=Math.max(5.9,gap-velocity*dt)
  const progress=distance-gap
  while(trail.length>2&&trail[1].s<progress)trail.shift()
  const [a,b]=trail
  root.position.lerpVectors(a.p,b.p,T.MathUtils.clamp((progress-a.s)/(b.s-a.s),0,1))
  root.position.y=Math.max(.035,root.position.y)
  root.rotation.y=Math.atan2(a.p.x-b.p.x,a.p.z-b.p.z)
  for(const wheel of wheels)wheel.rotation.x=-progress/wheel.position.y
  caught=gap<6.6?caught+dt:Math.max(0,caught-dt*2)
  if(caught>.84){
   stop('CAUGHT  ·  −3 ♥');sfx('patrol_warning');return true
  }
  if(distance>105&&gap>40||distance>240&&gap>12){
   stop('ESCAPED  ·  +2 ♥  +3 REP');sfx('search_clear')
  }
  return false
 }
 function draw(){
  hud.hidden=!active&&linger<=0
  if(hud.hidden)return
  const pulse=Math.sin(age*17)>0
  red.color.setHex(pulse?0xff1016:0x420606);blue.color.setHex(pulse?0x041842:0x15acff)
  lamp.color.setHex(pulse?0xff1621:0x187bff)
  hud.classList.toggle('close',active&&gap<12)
  hud.textContent=!active?notice:age<1.3?'PATROUILLE !  ·  GO':gap<12?'BOOST NOW !':'PATROL  ·  '+Math.round(gap)+' m  /  40 m'
 }
 function camera(cam:T.PerspectiveCamera,p:T.Vector3,front:T.Vector3,right:T.Vector3){
  if(!active)return
  // Show the pursuer briefly before returning to the low driving view.
  const reveal=1-T.MathUtils.smoothstep(age,.72,1.32)
  if(reveal>0){
   const angle=Math.PI*reveal
   cam.position.copy(p).addScaledVector(front,-8*Math.cos(angle)).addScaledVector(right,6*Math.sin(angle)).addScaledVector(new V(0,1,0),3.6)
   cam.lookAt(p.clone().addScaledVector(front,2.2-6*reveal).add(new V(0,.88,0)))
   cam.updateMatrixWorld()
  }
 }
 return {root,start,stop,advance,draw,camera,active:()=>active,state:()=>({active,age,gap,distance,notice})}
}
