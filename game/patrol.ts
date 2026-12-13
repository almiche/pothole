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
 const button=document.getElementById('tar') as HTMLButtonElement
 const mirror=document.createElement('div')
 mirror.id='rearView';mirror.hidden=true;document.body.append(mirror)
 const rear=new T.PerspectiveCamera(35,2.6,.1,150)
 let cooldown=0,skid=0,breakaway=0,shots=0,impactAt=0,direction=1
 const puddle=new T.Group()
 const tar=new T.MeshStandardMaterial({color:0x110f19,metalness:.26,roughness:.19})
 const glob=new T.SphereGeometry(1,18,10)
 for(let j=0;j<21;j++){
  const blob=new T.Mesh(glob,tar)
  blob.position.set(j?Math.sin(j*34)*1.4:0,0,j?Math.cos(j*12)*1.6:0)
  blob.scale.set(j?.16+j%6*.075:1.32,.053,j?.33+j%4*.15:1.72)
  puddle.add(blob)
 }
 puddle.visible=false;scene.add(puddle)
 function drop(p:T.Vector3,front:T.Vector3,mix:number,ground:boolean){
  if(!active||cooldown>0||shots>=2||mix<45||!ground||p.y>.42)return false
  shots++;cooldown=5;direction=shots%2?1:-1
  puddle.position.copy(p).addScaledVector(front,-3.84);puddle.position.y=Math.max(.067,p.y+.05)
  puddle.rotation.y=Math.atan2(-front.x,-front.z)
  puddle.visible=true;impactAt=distance-3.84
  sfx('asphalt_pour');return true
 }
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
  active=true;age=caught=distance=linger=cooldown=skid=breakaway=shots=0;gap=19
  velocity=15;impactAt=Infinity;root.rotation.z=0
  trail.length=0
  root.position.copy(p).addScaledVector(heading,-gap)
  root.rotation.y=Math.atan2(-heading.x,-heading.z)
  trail.push({p:root.position.clone(),s:-gap},{p:p.clone(),s:0})
  root.visible=true;notice=''
  sfx('patrol_warning')
 }
 function stop(message=''){
  document.body.classList.remove('chasing')
  active=false;puddle.visible=false;button.hidden=mirror.hidden=true;notice=message;linger=message?2.4:0;root.visible=false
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
  cooldown=Math.max(0,cooldown-dt)
  skid=Math.max(0,skid-dt)
  if(cooldown<1)puddle.visible=false
  if(age<.48)return false
  // The patrol pressures cruise speed, accelerates on long straights and
  // scrubs speed after a slick. The lead must hold through the recovery.
  const pace=skid>0?4:Math.min(42,34+age*.52+Math.max(0,gap-28)*.105)
  velocity+=T.MathUtils.clamp(pace-velocity,-dt*51,dt*12.5)
  gap=Math.max(5.9,gap-velocity*dt)
  const progress=distance-gap
  while(trail.length>2&&trail[1].s<progress)trail.shift()
  const [a,b]=trail
  root.position.lerpVectors(a.p,b.p,T.MathUtils.clamp((progress-a.s)/(b.s-a.s),0,1))
  root.position.y=Math.max(.035,root.position.y)
  root.rotation.y=Math.atan2(a.p.x-b.p.x,a.p.z-b.p.z)
  if(progress>=impactAt){
   impactAt=Infinity
   if(puddle.visible&&root.position.distanceTo(puddle.position)<3.34){
    skid=1.58;caught=0;sfx('skid')
   }
  }
  const phase=1-skid/1.58
  const slide=skid>0?Math.sin(phase*Math.PI)*direction:0
  root.translateX(slide*2.32)
  root.rotation.y+=slide*(1.26+.42*Math.sin(phase*7))
  root.rotation.z=slide*.076
  for(const wheel of wheels)wheel.rotation.x=-progress/wheel.position.y
  caught=gap<7.2&&!skid?caught+dt:Math.max(0,caught-dt*2)
  if(caught>.84){
   stop('CAUGHT  ·  −3 ♥');sfx('patrol_warning');return true
  }
  breakaway=gap>=55?breakaway+dt:Math.max(0,breakaway-dt*2)
  if(distance>155&&breakaway>1.35){
   stop('ESCAPED  ·  +2 ♥  +3 REP');sfx('search_clear')
  }
  return false
 }
 function draw(mix:number){
  button.hidden=!active
  button.disabled=cooldown>0||shots>=2||mix<45
  button.textContent=shots>=2?'EMPTY':mix<45?'NEED 45 L':cooldown>0?cooldown.toFixed(1)+' s':'TAR ×'+(2-shots)
  mirror.hidden=!active||!(skid>0||impactAt<Infinity)
  document.body.classList.toggle('chasing',active)
  hud.hidden=!active&&linger<=0
  if(hud.hidden)return
  const pulse=Math.sin(age*17)>0
  red.color.setHex(pulse?0xff1016:0x420606);blue.color.setHex(pulse?0x041842:0x15acff)
  lamp.color.setHex(pulse?0xff1621:0x187bff)
  hud.classList.toggle('close',active&&gap<12)
  hud.textContent=!active?notice:skid?'DÉRAPAGE !  ·  GO !':gap>=55?'HOLD THE LEAD  '+Math.max(0,1.35-breakaway).toFixed(1)+' s':gap<12?'CLOSE !  ·  BOOST OR TAR':'PATROL  ·  '+Math.round(gap)+' / 55 m'
 }
 function rearView(renderer:T.WebGLRenderer,scene:T.Scene,p:T.Vector3,front:T.Vector3){
  if(mirror.hidden)return
  const r=mirror.getBoundingClientRect()
  if(!r.width||!r.height)return
  rear.position.copy(p).addScaledVector(front,-3.45);rear.position.y+=2.16
  rear.lookAt(root.position.clone().add(new V(0,.72,0)))
  rear.aspect=r.width/r.height;rear.fov=T.MathUtils.clamp(280/Math.max(4,gap),12,53);rear.updateProjectionMatrix()
  const previous=renderer.getViewport(new T.Vector4())
  renderer.setScissorTest(true)
  renderer.setScissor(r.left,innerHeight-r.bottom,r.width,r.height)
  renderer.setViewport(r.left,innerHeight-r.bottom,r.width,r.height)
  renderer.render(scene,rear)
  renderer.setScissorTest(false);renderer.setViewport(previous)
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
 return {root,start,stop,advance,draw,camera,drop,rearView,active:()=>active,state:()=>({active,age,gap,distance,notice,skid,shots,cooldown,breakaway})}
}
