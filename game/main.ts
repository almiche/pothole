import {cityHall} from './hall'
import {skyline} from './landmarks'
import {humaniti} from './humaniti'
import {stations,metro} from './metro'
import {fitGame} from './viewport'
import {cycling} from './cycling'
import {createGarage} from './garage'
import {missions} from './missionPack'
import {events} from './events'
import {createCinema} from './cutscenes'
import {patrol} from './patrol'
import {createCampaign} from './campaign'
import {Supplies,tank,capacity} from './supplies'
import {installMontreal} from './montreal'
import {installRepair} from './repair/job'
import {populate,district,edges,jumps} from './district'
import {slideDemand,guide} from './handling'
import {mountTitle} from './title/start'
import {instanceCounts} from './blocks'
import {enableAudio,warmMusic,audioStats,toggle,sound,sfx} from './music'
import './phone.css'
import './extra.css'
import {controls} from './touch'
import {dress} from './street'
import {Snowpack} from './powder'
import * as T from 'three'
import {load,install,audits} from './look'
import R from '@dimforge/rapier3d-compat'
import data from './world.json'
import rig from './dually-meters.json'

document.body.dataset.booting='true'
fitGame()
const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0),nose=new V(0,0,-1)
const el=(id:string)=>document.getElementById(id)!
const vec=(p:{x:number,y:number,z:number})=>new V(p.x,p.y,p.z)
const at=(east:number,north:number,y=0)=>new V(east,y,-north)
const clamp=T.MathUtils.clamp
const scene=new T.Scene(), cam=new T.PerspectiveCamera(57,1,.12,420)
const lite=localStorage.getItem('pothole.graphics')==='lite'
el('quality').textContent=lite?'Quality · Lite':'Quality · HD'
el('quality').onclick=()=>{localStorage.setItem('pothole.graphics',lite?'hd':'lite');location.reload()}
let started=false,automatic=true,armed=false
el('auto').onclick=()=>{
 automatic=!automatic;armed=false
 el('auto').setAttribute('aria-pressed',String(automatic))
 el('auto').textContent=automatic?'Auto gas on':'Auto gas off'
}
el('menu').onclick=()=>{touch.clear();keys.clear();el('options').hidden=!el('options').hidden}
el('sound').onclick=toggle
const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'})
document.body.append(renderer.domElement)
function resize(){cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.8?71:57;cam.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,lite?1.15:2.25,Math.sqrt((lite?1050000:2350000)/(innerWidth*innerHeight))))}
// Updating the drawing buffer clears it. A paused scene needs a new frame too.
let redrawAfterResize:(()=>void)|undefined
let pendingFrame=0
function resized(){
 if(pendingFrame)return
 pendingFrame=requestAnimationFrame(()=>{
  pendingFrame=0;resize();redrawAfterResize?.()
 })
}
onresize=resized;window.visualViewport?.addEventListener('resize',resized);resize()
scene.background=new T.Color(0x9abac7);scene.fog=new T.FogExp2(0x9abac7,.006)
const sun=new T.DirectionalLight(0xfff5e9,1.7);sun.position.set(-50,90,38)
const skyLight=new T.HemisphereLight(0xe6f3ff,0xa3b1c6,1.58)
scene.add(sun,skyLight)
warmMusic()
await R.init()
const world=new R.World({x:0,y:-9.81,z:0}),dt=1/90
world.timestep=dt
const look=install(renderer,scene,lite)
const params=new URLSearchParams(location.search),proxy=params.has('proxy')
const [town,truck,worker,tool,sport]=await Promise.all(['montreal',proxy?'proxy':'truck','crew','tamper','dually-sport'].map(load))
const player=new T.Group()
scene.add(player,tool);tool.position.copy(at(-90,-11.5));tool.rotation.y=-Math.PI/2
const replaced=[...stations,'Solar_Fins.002','Pole_victoria','rue du Square-Victoria']
function placeTown(city:T.Group,crew:T.Group){
 // Browser GLBs and boxes already use east +X and north -Z.
 crew.position.copy(at(-89,-11.5));crew.rotation.y=-Math.PI*.68
 city.getObjectByName('Ramp_and_landing')?.removeFromParent()
 for(const prefix of ['','Courbe_','Snow_']){
  for(const name of replaced)city.getObjectByName(prefix+name)?.removeFromParent()
  const square=city.getObjectByName(prefix+'Square_Victoria')
  if(square){square.scale.x*=.38;square.position.x=square.position.x*.38+4}
 }
 scene.add(city,crew);city.updateMatrixWorld(true)
}
placeTown(town,worker)
const box=(p:T.Vector3,size:T.Vector3,color:number)=>{
 const o=new T.Mesh(new T.BoxGeometry(...size.toArray()),new T.MeshStandardMaterial({color}))
 o.position.copy(p);scene.add(o);return o
}
function solid(p:T.Vector3,size:T.Vector3,q=new Q(),body?:R.RigidBody){
 return world.createCollider(R.ColliderDesc.cuboid(size.x/2,size.y/2,size.z/2).setTranslation(p.x,p.y,p.z).setRotation(q),body)
}
// Browser assemblies share one metre-space transform with these authored proxies.
// Thin paint, snow, street signs and the crew are decorative. No chassis contact.
const road=new Set<number>()
for(const item of data.boxes){
 if(item.id==='Ramp'||replaced.includes(item.id))continue
 const park=item.id.startsWith('tree(60,')||item.id==='monument60'
 const q=new Q().setFromEuler(new T.Euler(...item.rotationXYZ as [number,number,number]))
 const center=new V(...item.center),half=new V(...item.halfExtents)
 if(park){center.x=center.x*.38+4;half.x*=.38}
 const c=solid(center,half.multiplyScalar(2),q)
 road.add(c.handle)
}
const lights=district(scene,(p,size,q)=>{road.add(solid(p,size,q).handle)})
el('load').firstElementChild!.textContent='OPENING SHOPS…'
const population=await populate(scene)
const cyclists=cycling(scene)
const pursuit=patrol(scene,population.patrolCar)
const street=dress(scene,(p,size)=>{road.add(solid(p,size).handle)})
const foundation=(p:T.Vector3,s:T.Vector3)=>{road.add(solid(p,s).handle)}
const metroSeason=metro(scene,foundation),hotelSnow=humaniti(scene,foundation),distantSeason=skyline(scene,foundation)
const openingBlock=installMontreal(scene)
street.season(false)
// A posed sidewalk cameo, separate from the runtime crowd rig.
const neighbours=await load('residents')
neighbours.traverse(o=>{if(o instanceof T.Mesh)o.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.75,side:T.DoubleSide})})
scene.add(neighbours)
function placeNeighbours(cold:boolean){
 neighbours.position.set(...(cold?[107.8,.16,-51.6]:[-86,.16,14.45]) as [number,number,number])
 neighbours.rotation.y=cold?1.06:-2.31
}
placeNeighbours(false)
function sign(x:number,z:number,text:string){
 const image=document.createElement('canvas');image.width=768;image.height=160
 const c=image.getContext('2d')!;c.fillStyle='#123140';c.fillRect(0,0,768,160);c.strokeStyle='#fff6e1';c.lineWidth=7;c.strokeRect(6,6,756,148)
 c.fillStyle='#fff6e1';c.font='bold 76px sans-serif';c.textAlign='center';c.fillText(text,384,106,725)
 const tex=new T.CanvasTexture(image);tex.colorSpace=T.SRGBColorSpace
 const board=new T.Mesh(new T.PlaneGeometry(3.75,.79),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))
 board.rotation.y=-Math.PI/2;board.position.copy(at(x,z,3.5));scene.add(board)
 box(at(x,z,1.55),new V(.12,3.1,.12),0x202535);solid(at(x,z,2),new V(.12,4,.12))
}
sign(-83,-14,'RENÉ-LÉVESQUE');sign(13,-12.5,'RAMPE  ↑');sign(96,94,'ARRÊT  •  BUS')
const front=new V(),right=new V(),down=new V()
function frame(){
 front.copy(nose).applyQuaternion(player.quaternion).setY(0).normalize()
 right.crossVectors(front,up) // north (-Z) × up = east (+X)
 down.copy(up).applyQuaternion(player.quaternion).negate()
}
function mount(model:T.Group){
 if(!proxy)model.add(sport.clone())
 const hubs=['FL','FR','RL','RR'].map(n=>model.getObjectByName('Wheel_'+n)!)
 model.updateMatrixWorld(true)
 const points=hubs.map(o=>o.getWorldPosition(new V()))
 const forward=points[0].clone().add(points[1]).sub(points[2]).sub(points[3]).setY(0).normalize()
 const side=points[1].clone().sub(points[0]).normalize()
 if(up.clone().cross(side).dot(forward)<.99)throw Error('Axle handedness')
 model.quaternion.setFromUnitVectors(forward,nose)
 model.updateMatrixWorld(true)
 const local=hubs.map(o=>o.getWorldPosition(new V()))
 if(local[0].x>=0 || local[0].z>=0 || model.getObjectByName('Tailgate')!.getWorldPosition(new V()).z<2)throw Error('Mount orientation')
 if(!proxy)Object.values(rig.rigHubs).forEach((p,i)=>{if(local[i].distanceTo(new V(...p))>.008)throw Error('Hub dimensions')})
 if(!proxy)for(const h of hubs.slice(2))if(!h.getObjectByName(h.name+'_Inner')||!h.getObjectByName(h.name+'_Outer'))throw Error('Dual groups')
 player.add(model)
 return {model,hubs,local,bind:hubs.map(h=>h.quaternion.clone())}
}
const summer=mount(truck)
let powder:Snowpack|undefined
let frost:T.Group|undefined
let depth=0
let current=summer,winter=false,busy=false
let cold:{city:T.Group,crew:T.Group,vehicle:typeof summer}|undefined
async function season(value:boolean){
 if(value===winter||busy)return
 busy=true
 try{
  if(!cold){
   el('event').textContent='LOADING WINTER…'
   const [city,crew,vehicle]=await Promise.all(['montreal-winter','crew-winter',proxy?'proxy':'truck-winter'].map(load))
   powder=new Snowpack();scene.add(powder.root)
   placeTown(city,crew);cold={city,crew,vehicle:mount(vehicle)}
  }
  if(value&&!frost){frost=await load("tamper-snow");tool.add(frost)}
  if(frost)frost.visible=value
  await population.change(value)
  powder!.root.visible=value
  scene.background=new T.Color(value?0xafc3da:0x9abac7)
  metroSeason(value);hotelSnow.visible=value;distantSeason(value);street.season(value);openingBlock.season(value);placeNeighbours(value);sun.intensity=value?1.06:1.7;look.rim.intensity=value?.52:.86;skyLight.color.setHex(value?0xbdd0ff:0xe6f3ff)
  depth=0
  winter=value;town.visible=worker.visible=summer.model.visible=!value
  cold.city.visible=cold.crew.visible=cold.vehicle.model.visible=value
  current=value?cold.vehicle:summer;el('season').textContent=value?'Summer':'Winter'
 }finally{busy=false}
}
const radius=summer.local[0].y
const chassis=world.createRigidBody(R.RigidBodyDesc.dynamic().setCcdEnabled(true).setAngularDamping(1.7))
const hull=solid(new V(0,.86,proxy?0:(rig.rigBoundsXYZ[2][0]+rig.rigBoundsXYZ[2][1])/2),new V(proxy?2.16:rig.widthIncludingFlares,1,proxy?5.61:rig.length),new Q(),chassis)
hull.setMass(2150);hull.setFriction(.23)
const shadeCanvas=document.createElement('canvas')
shadeCanvas.width=shadeCanvas.height=128
const ctx=shadeCanvas.getContext('2d')!,gradient=ctx.createRadialGradient(64,64,12,64,64,64)
gradient.addColorStop(0,'rgba(8,7,21,.9)');gradient.addColorStop(.65,'rgba(8,7,21,.72)');gradient.addColorStop(1,'rgba(8,7,21,0)')
ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
const shade=new T.Mesh(new T.PlaneGeometry(proxy?3.4:4.6,proxy?7:8.6),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false}))
shade.rotation.x=-Math.PI/2;scene.add(shade)
const coneModel=await load('cone')
const bounds=new T.Box3().setFromObject(coneModel)
const props=[[-75,3],[-70,3],[-65,3],[2,-10],[9,-10],[97,-3],[144,5],[152,5],[-24,87]].map(([x,z],i)=>{
 const heavy=i%3===2,home=at(x,z,.58),size=new V(.76,1.12,heavy?2:.76)
 const obj=new T.Group();scene.add(obj);obj.position.copy(home)
 if(!heavy){
  const cone=coneModel.clone(),scale=1.13/(bounds.max.y-bounds.min.y)
  cone.scale.multiplyScalar(scale);cone.position.y=-.565-bounds.min.y*scale;obj.add(cone)
 }else{
  obj.add(new T.Mesh(new T.BoxGeometry(...size.toArray()),new T.MeshStandardMaterial({color:0xff601f})))
 for(const y of [-.24,.24])obj.add(new T.Mesh(new T.BoxGeometry(.79,.16,size.z+.035),new T.MeshBasicMaterial({color:0xfff2cf}))).position.y=y
 }
 const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...home.toArray()).setCcdEnabled(true).setLinearDamping(.45))
 const col=solid(new V(),size,new Q(),body);col.setMass(heavy?145:18)
 return {body,home,obj,col,heavy,cool:0}
})
const touch=controls(()=>{el('options').hidden=true;if(!job.locked())void runLane(4)})
let brakeDown=false,reverseReady=false
let clock=0,jumpDelay=0,edgeDelay=0,revTime=0,manualReady=true,autoJob=false
let peak=0,landTime=0,landDistance=0,airStart=new V()
const keys=new Set<string>(),held=(...codes:string[])=>codes.some(k=>keys.has(k)||touch.active(k))
const zero=new V(),grips=[1,1,1,1],travel=[0,0,0,0]
let steer=0,spin=0,boost=0,cool=0,air=0,crash=0,speed=0,slip=0,drift=0,contact=0,ice=0,snow=0
let maxAir=0,boosted=false,landed=false,peakSlip=0,hits=0
function reset(x=-104,z=-6,yaw=-Math.PI/2,v=0){
 if(pursuit.active())pursuit.stop()
 population.reset()
 chassis.setTranslation(at(x,z,.07),true);chassis.setRotation(new Q().setFromAxisAngle(up,yaw),true)
 sync();chassis.setLinvel(front.clone().multiplyScalar(v),true);chassis.setAngvel(zero,true)
 steer=spin=boost=cool=air=crash=speed=slip=drift=contact=ice=snow=maxAir=peakSlip=hits=0;boosted=landed=false
 brakeDown=reverseReady=false;armed=automatic&&v>0;jumpDelay=edgeDelay=peak=landTime=revTime=0;autoJob=false;touch.clear();grips.fill(1);travel.fill(0);depth=0
 for(const p of props){p.body.setTranslation(p.home,true);p.body.setRotation(new Q(),true);p.body.setLinvel(zero,true);p.body.setAngvel(zero,true);p.cool=0}
 cameraDir.copy(front)
}
function sync(){player.position.copy(chassis.translation());player.quaternion.copy(chassis.rotation());frame()}
const cameraDir=new V()
async function runLane(i:number){
 if(busy||service)return
 await season(true)
 if(i===4)reset(123,22,0,0)
 if(i===1)reset(22,94,-Math.PI/2,60/3.6)
 if(i===2)reset(-94,94,-Math.PI/2,60/3.6)
 if(i===3)reset(22,86,-Math.PI/2,60/3.6)
}
el('load').firstElementChild!.textContent='LOADING ROAD CREW…'
const supplies=new Supplies()
let service=0,nextBump=0
function depot(){
 if(job.locked()||busy||service||pursuit.active())return
 el('options').hidden=true;keys.clear()
 reset(data.garage[0],-data.garage[2])
 service=3
}
window.addEventListener('pagehide',()=>supplies.save())
document.addEventListener('visibilitychange',()=>{if(document.hidden)supplies.save()})
const campaign=createCampaign()
const interactive=!params.has('check')||params.has('story')
const garage=createGarage()
function tar(){
 if(!el('options').hidden||campaign.paused()||garage.paused()||cinema.active()||!pursuit.active())return
 if(pursuit.drop(player.position,front,supplies.asphalt,contact>=2)){
  supplies.asphalt-=45;supplies.save()
 }
}
el('tar').onclick=tar
const story=events(scene,truck)
let pendingPatrol=false,driveTime=0
const atGarage=()=>Math.hypot(player.position.x-data.garage[0],player.position.z-data.garage[2])<11||Math.hypot(player.position.x+101,player.position.z+94)<10
el('depot').onclick=()=>{if(atGarage()&&!pursuit.active())el('garage').click();else depot()}
el('garage').onclick=()=>{
 if(job.locked()||busy||service||pursuit.active())return
 depot();draw();garage.open()
}
const job=await installRepair({cone:coneModel,garage,driver:population.driver,campaign,supplies,scene,cam,player,chassis,keys,tool,worker,load,
 getState:()=>({winter,busy,contact,cold:cold?.crew}),
 brake:()=>{armed=false;touch.clear();speed=steer=drift=boost=slip=0;cameraDir.copy(front)}})
const duty=cityHall(()=>current.model,job.cast,population.patrolCar,(mercy,chapter)=>{
 job.sos.expose(chapter)
 job.modifyRespect(mercy);keys.clear();touch.clear();depot()
 if(params.has('check'))draw()
})
const {prompt:repairOffer,start:fixHere}=job.sos
const cinema=createCinema(scene,job.cast,()=>current.model,[player,shade,cyclists.root,pursuit.root,story.root,job.sos.root,job.site,job.bayMesh,...props.map(p=>p.obj)],i=>campaign.card(i).title)
function film(replay=false,opening=false){
 keys.clear();touch.clear();el('options').hidden=true
 const turn=job.turn()
 function resume(){
  keys.clear();touch.clear()
  if(!replay){
   if(opening&&missions[turn%missions.length].chase&&supplies.fuel>4)pendingPatrol=true
   if(opening)campaign.start(turn)
   else campaign.brief(turn)
  }
  stamp=performance.now();acc=0
  if(params.has('check'))draw()
 }
 if(opening)cinema.start(turn,resume,true)
 else if(replay)cinema.start(turn,resume)
 else cinema.play(turn,resume)
}
el('replay').onclick=()=>{if(!job.locked()&&!busy){film(true);draw()}}
el('chase').onclick=()=>{
 if(job.locked()||busy||service)return
 el('options').hidden=true
 reset();pursuit.start(player.position,front,winter);armed=automatic
}
function help(){
 if(!job.sos.near()||job.locked()||service||busy||pursuit.active()||autoJob||cinema.active()||!started)return
 if(repairOffer.open)repairOffer.close()
 keys.clear();el('options').hidden=true
 job.acceptHelp()
 reset(job.bay.x,-job.bay.z)
 job.shortcut();autoJob=true
}
job.sos.notice.onclick=fixHere.onclick=help
repairOffer.onkeydown=e=>{
 e.stopPropagation()
 if(e.code==='KeyE'){e.preventDefault();if(!e.repeat)help()}
}
el('park').onclick=()=>{
 if(pursuit.active())return
 if(job.locked()||busy||service||pursuit.active())return
 el('options').hidden=true;keys.clear()
 if(job.sos.near()&&!autoJob){help();return}
 if(job.ready())job.key(new KeyboardEvent('keydown',{code:'KeyE'}))
 else{
  const distance=Math.hypot(job.bay.x-player.position.x,job.bay.z-player.position.z)
  const cost=distance*.02
  if(cost>supplies.fuel){depot();return}
  supplies.fuel-=cost;supplies.save()
  reset(job.bay.x,-job.bay.z);job.shortcut();autoJob=true
 }
}
window.onkeydown=e=>{
 if(!started||service>0||campaign.paused()||garage.paused())return
 if(!el('options').hidden){
  if(e.code==='Escape')el('options').hidden=true
  return
 }
 if(e.code==='KeyX'&&pursuit.active()){if(!e.repeat)tar();return}
 if(pursuit.active()&&['KeyE','KeyG','Digit1','Digit2','Digit3','Digit4'].includes(e.code))return
 if(e.code==="KeyE"&&!job.locked()&&job.sos.near()){if(!e.repeat)help();return}
 if(job.key(e))return
 if(e.code==='Space')e.preventDefault()
 if(e.repeat)return
 keys.add(e.code)
 if(e.code==='KeyR'&&!pursuit.active()){powder?.reset();reset()}
 if(e.code==='KeyG')el('depot').click()
 if(e.code==='KeyT')void season(!winter)
 if(e.code==='KeyC')debug.visible=!debug.visible
 if(/^Digit[1234]$/.test(e.code))void runLane(+e.code.slice(-1))
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>{armed=false;keys.clear();job.blur()}
document.addEventListener('visibilitychange',()=>{if(document.hidden){armed=false;keys.clear();job.blur()}})
el('reset').onclick=()=>{if(job.locked()||service||pursuit.active())return;el('options').hidden=true;powder?.reset();reset()}
el('season').onclick=()=>{el('options').hidden=true;if(!job.locked())void season(!winter)}
function surface(pos:T.Vector3){
 if(story.iced())return .19
 if(winter)for(const a of data.winter)
  if(Math.abs(pos.x-a.center[0])<=a.halfExtents[0] && Math.abs(pos.z-a.center[2])<=a.halfExtents[2])return a.surface==='Ice'?.19:.54
 return 1
}
function termDepth(last:number,next:number){return next>last?next:Math.max(next,last-dt*.68)}
function tick(){
 if(duty.active()){
  sound(dt,true,0,winter);duty.advance(dt);return
 }
 clock+=dt;edgeDelay-=dt;jumpDelay-=dt;landTime-=dt
 if(pendingPatrol&&!campaign.paused()){
  pendingPatrol=false;pursuit.start(player.position,front,winter);armed=automatic
 }
 sound(dt,job.locked(),speed,winter,drift>.43,pursuit.active())
 if(autoJob&&job.ready()){autoJob=false;job.key(new KeyboardEvent('keydown',{code:'KeyE'}))}
 const previous=job.turn()
 if(job.tick(dt)){
  if(winter)powder!.advance(dt)
  if(job.sideFinished()&&interactive)pendingPatrol=supplies.fuel>4
  if(previous!==job.turn()&&interactive){
   pendingPatrol=missions[job.turn()%missions.length].chase&&supplies.fuel>4
   film()
  }
  return
 }
 driveTime+=dt
 const brick=story.advance(job.turn(),player.position,dt)
 const v=vec(chassis.linvel()),ang=vec(chassis.angvel()),pos=player.position
 if(brick){v.x*=.62;v.z*=.62;chassis.setLinvel(v,true);boost=0;crash=.42}
 const forward=v.dot(front),side=v.dot(right)
 speed=Math.hypot(forward,side)
 if(service>0){
  service=Math.max(0,service-dt)
  if(!service){supplies.refill();sfx('pickup_start')}
 }
 const empty=supplies.fuel<=0
 const braking=held('Space')||service>0
 const pressed=touch.active('Space')
 if(!brakeDown)reverseReady=pressed&&speed<.7
 brakeDown=pressed
 if(!pressed||held('KeyW','ArrowUp')||service>0)reverseReady=false
 revTime=reverseReady?revTime+dt:0
 const reversing=revTime>.38
 const turn=clamp(+held('KeyD','ArrowRight')-+held('KeyA','ArrowLeft')+touch.axis(),-1,1)
 const brake=braking&&!reversing,hand=held('ShiftLeft','ShiftRight')
 if(!empty&&held('KeyB')&&manualReady&&cool<=0&&!braking){
  boost=garage.has('boost')?2:1.45;cool=garage.has('boost')?3:4
  if(garage.has('flight')&&contact>=3&&speed>5)chassis.setLinvel(new V(v.x,11.5,v.z),true)
  manualReady=false;boosted=true;sfx('boost')
 }
 if(!held('KeyB'))manualReady=true
 const reverse=held('KeyS','ArrowDown')||reversing,gas=held('KeyW','ArrowUp')
 touch.endTick()
 const blocked=empty||autoJob||edgeDelay>0||busy||service>0
 if(blocked||braking||reverse)armed=false
 else if(gas)armed=automatic
 steer+=clamp(turn-steer,-dt*8,dt*8)
 const cruise=clamp((23-6*steer*steer-forward)*.2+.36,0,1)
 const pedal=blocked||brake?0:reverse?-1:gas?1:armed?cruise:0
 const drifting=!brake&&pedal>=0&&forward>5&&contact>=2&&Math.abs(steer)>.08
 const demand=drifting?slideDemand(steer,forward,hand):0
 drift+=clamp(demand-drift,-4*dt,4.6*dt)
 boost-=dt;cool-=dt;crash-=dt
 const pad=data.boost
 if(!empty&&Math.abs(pos.x-pad.center[0])<pad.halfExtents[0]&&Math.abs(pos.z-pad.center[2])<pad.halfExtents[2]&&pos.y<1&&v.x>1&&cool<=0){
  boost=1.36;cool=2;boosted=true;sfx("boost")
 }
 for(const j of jumps){
  const dx=pos.x-j.x,dz=pos.z-j.z,along=dx*j.dx+dz*j.dz,across=Math.abs(dx*j.dz-dz*j.dx)
  const approach=v.x*j.dx+v.z*j.dz
  if(across>j.width*.5||approach<3)continue
  if(!empty&&along> -11&&along< -2&&cool<=0&&pos.y<1){boost=.68;cool=2.3;boosted=true;sfx('boost')}
  if(along>j.len-2&&along<j.len+2&&jumpDelay<=0&&pos.y>j.rise-1.9&&pos.y<j.rise+1){
   jumpDelay=1.9
   const kick=clamp(approach*.29,9.2,13.6)
   chassis.setLinvel(new V(v.x,kick,v.z),true)
   chassis.setAngvel(new V(0,ang.y*.12,0),true)
  }
 }
 if(brake||hand||pedal<0||empty||Math.abs(steer)>.77&&contact>=2&&speed>24)boost=0
 if(!service&&!autoJob)supplies.drive(dt,speed,pedal,boost>0,garage.has("eco"))
 const stop=brake||hand&&!drifting||forward*pedal<-.45
 const decel=brake?26:hand?9:20
 const drive=stop?-clamp(forward*12,-decel,decel):
  (boost>0?34:pedal*(pedal<0?9:17.6))-(forward<0?.051:.0088)*forward*Math.abs(forward)-clamp(forward*2,-.85,.85)-(pedal?0:forward*.16)-drift*1.1
 contact=ice=snow=0
 if(winter)powder!.advance(dt)
 let sum=0
 const a=steer*.72/(1+.046*speed)
 for(let i=0;i<4;i++){
  const start=current.local[i].clone().applyQuaternion(player.quaternion).add(pos).addScaledVector(down,-.3)
  const ray=new R.Ray(start,down)
  const hit=world.castRayAndGetNormal(ray,radius+.6,true,undefined,undefined,undefined,chassis,c=>road.has(c.handle))
  travel[i]=-.3
  if(!hit||hit.normal.y<.45)continue
  contact++
  const p=vec(ray.pointAt(hit.timeOfImpact)),n=vec(hit.normal)
  const uneven=p.y<.2?job.height(p.x,p.z):0
  if(Math.abs(uneven)>.085&&speed>4&&clock>nextBump){sfx('pothole_hit');nextBump=clock+.52}
  const base=surface(p)
  if(base===.19)ice++;if(base===.54)snow++
  const pack=winter&&p.y<.23?powder!.sample(p,right,v,i,i>=2&&!proxy,speed):undefined
  const g=Math.min(base,pack?.grip??1)
  grips[i]+=(g-grips[i])*(1-Math.exp(-dt/.105));sum+=grips[i]
  const u=v.clone().add(ang.clone().cross(p.clone().sub(vec(chassis.worldCom())))),compression=radius+.3-hit.timeOfImpact+clamp(uneven,-.19,.23)
  travel[i]=Math.min(.3,compression)
  const load=clamp(9.81+155*compression-20*u.dot(n),0,58)
  const tangent=front.clone().applyAxisAngle(up,i<2?-a:0).projectOnPlane(n).normalize()
  const lateral=tangent.clone().cross(n)
  const slide=i>=2?(hand?1:drift):0,cap=34-30*slide
  const grip=clamp(-u.dot(lateral)*(15-12.2*slide),-cap,cap)*grips[i]**2
  const tire=tangent.multiplyScalar(drive*grips[i]).addScaledVector(lateral,grip).multiplyScalar(Math.min(1,load/7))
  if(pack&&speed>.001){
   const drag=Math.min(speed*3,pack.resistance*(.35+.085*speed))
   tire.x-=v.x*drag/speed;tire.z-=v.z*drag/speed
  }
  // Separate the contact spring from horizontal tyre forces. On a flat road,
  // apply most of the latter at centre-of-mass height. Keep the yaw lever arm.
  const impulse=dt*chassis.mass()*.25
  chassis.applyImpulseAtPoint(n.multiplyScalar(load*impulse),p,true)
  if(hit.normal.y>.985)p.y+=(chassis.worldCom().y-p.y)*(.72+.24*drift)
  chassis.applyImpulseAtPoint(tire.multiplyScalar(impulse),p,true)
 }
 depth=termDepth(depth,winter?powder!.depth:0)
 const traction=contact?sum/contact:0
 slip=Math.atan2(-side,Math.max(.5,forward))
 if(contact>=2){
  if(air>.25){landed=true;landTime=1.1;landDistance=airStart.distanceTo(pos);sfx('suspension')}
  air=0
  if(drift>0&&forward>2)peakSlip=Math.max(peakSlip,Math.abs(slip))
  const guided=vec(chassis.linvel()),omega=vec(chassis.angvel())
  guide(guided,omega,front,right,steer,drift,traction,hand,dt)
  chassis.setLinvel(guided,true);chassis.setAngvel(omega,true)
 }else if(contact===0){
  if(air===0)airStart.copy(pos)
  air+=dt;maxAir=Math.max(maxAir,air)
  chassis.applyImpulse(up.clone().multiplyScalar((garage.has("flight")&&boost>0?4:-6)*dt*chassis.mass()),true)
 }
 const angular=vec(chassis.angvel())
 angular.addScaledVector(down.clone().negate().cross(up),dt*(contact?5:15))
 const level=Math.exp(-dt*(contact===4?7+10*drift:3))
 angular.x*=level;angular.z*=level;chassis.setAngvel(angular,true)
 spin-=forward*dt/radius
 for(const [x,z,dx,dz] of edges){
  const distance=(x-pos.x)*dx+(z-pos.z)*dz
  const outward=v.x*dx+v.z*dz
  if(distance<6.1&&outward>0){
   const bounce=outward+clamp(outward*.42,3.8,13)
   chassis.setLinvel(new V(v.x-dx*bounce,Math.max(v.y,1.3),v.z-dz*bounce),true)
   chassis.setAngvel(new V(0,2.1,0),true);armed=false;boost=0;edgeDelay=1.18;sfx('cone')
  }
 }
 world.step()
 peak=Math.max(peak,player.position.y)
 for(const p of props){
  p.cool-=dt
  if(p.cool>0)continue
  world.contactPair(hull,p.col,manifold=>{
   if(!manifold.numContacts()||p.cool>0)return
   const n=vec(manifold.normal()).setY(0).normalize()
   if(n.dot(v)<0)n.negate()
   const impact=n.dot(v);if(impact<1)return
   hits++;sfx("cone");p.cool=.45;crash=impact>5?.35:0
   const lift=clamp((impact-(p.heavy?12:6))*(p.heavy?.23:.42),0,7)
   p.body.setLinvel(n.clone().multiplyScalar(Math.min(23,impact*(p.heavy?.72:1.18))).addScaledVector(up,lift),true)
   p.body.setAngvel(up.clone().cross(n).multiplyScalar(lift),true)
  })
 }
 sync()
 const velocity=vec(chassis.linvel())
 const vehicles=story.moving.filter(c=>c.object.visible)
 const collision=population.traffic(dt,driveTime,player.position,velocity,front,vehicles)
 for(const c of vehicles){
  const pose=population.pose(c.id)
  if(pose)c.p.add(pose.offset)
 }
 if(!autoJob&&!service&&collision.delta.lengthSq()>0){
  chassis.setLinvel(velocity.add(collision.delta),true)
  if(collision.impact>=3){hits++;crash=.4;boost=0;sfx('pothole_hit')}
 }
 const chased=pursuit.active()
 if(pursuit.advance(dt,player.position)){
  job.modifyRespect(-3);keys.clear();touch.clear();armed=false;duty.start(winter);return
 }else if(chased&&!pursuit.active()&&pursuit.state().notice){job.modifyRespect(2);garage.earn(3)}
 cameraDir.lerp(front,1-Math.exp(-dt*9)).normalize()
 if(contact>=3)cameraDir.setY(cameraDir.y*Math.exp(-dt*20)).normalize()
 if(player.position.y< -6||edges.some(([x,z,dx,dz])=>(x-player.position.x)*dx+(z-player.position.z)*dz< -1))reset()
}
const debug=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x00ff9a,depthTest:false,transparent:true,opacity:.55}))
debug.visible=false;debug.renderOrder=100;scene.add(debug)
function drawSupplies(){
 const target=job.target()
 const distance=Math.round(Math.hypot(job.bay.x-player.position.x,job.bay.z-player.position.z))
 const low=supplies.asphalt<target.litres
 const far=distance*.02>supplies.fuel
 const fuel=Math.ceil(supplies.fuel),mix=Math.ceil(supplies.asphalt)
 const meter=(id:string,amount:number,max:number,warning:boolean)=>{
  const node=el(id)
  const value=amount+' L'
  if(node.textContent!==value){
   node.textContent=value;node.style.setProperty('--level',amount/max*100+'%')
  }
  node.classList.toggle('low',warning)
 }
 meter('fuel',fuel,tank,fuel<=12)
 meter('mix',mix,capacity,low)
 el('depot').textContent=service?'Loading…':atGarage()&&!pursuit.active()?'Garage':'Depot'
 const dx=job.bay.x-player.position.x,dz=job.bay.z-player.position.z
 const turn=Math.atan2(dx*right.x+dz*right.z,dx*front.x+dz*front.z)
 const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(turn*4/Math.PI)+8)%8]
 el('order').textContent=(distance<3?'P':arrow)+' '+target.name+' · '+distance+' m · '+target.litres+' L'
 el('order').classList.toggle('low',low)
 for(const id of ['park','reset','garage','depot','chase','powder'])el(id).toggleAttribute('disabled',pursuit.active())
 el('park').textContent=pursuit.active()?'Escape!':job.sos.near()&&!autoJob?'Fix here':job.ready()?'Start job':far?'Refuel':'Repair'
 if(service)el('event').textContent='DEPOT  •  '+Math.ceil(service)+' s'
 else if(!fuel)el('event').textContent='EMPTY  •  Tap Depot'
}
function draw(){
 if(duty.active()){
  renderer.render(duty.stage,duty.draw());return
 }
 if(cinema.active()){
  const movie=cinema.render()
  population.update(driveTime,cinema.origin,true)
  street.follow(cinema.origin,movie.position);look.render(movie);return
 }
 story.root.visible=started&&!job.locked()
 lights(clock);population.update(driveTime,player.position,job.locked())
 const aimFov=(cam.aspect<.8?71:57)+(job.locked()?0:clamp(speed*.18,0,6)+(boost>0?3:0))
 cam.fov=job.locked()?aimFov:T.MathUtils.lerp(cam.fov,aimFov,.14);cam.updateProjectionMatrix()
 el('brake').textContent=revTime>.38?'REV':speed<.7&&(!brakeDown||reverseReady)?'BACK':'BRAKE'
 el('turbo').textContent=cool>0?cool.toFixed(1)+' s':'BOOST'
 if(winter)powder!.flush()
 current.hubs.forEach((h,i)=>{
  h.position.y=current.local[i].y+travel[i]
  // The GLB front is +Z, so local +X becomes rig -X after mounting.
  h.quaternion.setFromAxisAngle(up,i<2?-steer*.72/(1+.046*speed):0).multiply(new Q().setFromAxisAngle(new V(1,0,0),-spin)).multiply(current.bind[i])
 })
 for(const p of props){p.obj.position.copy(p.body.translation());p.obj.quaternion.copy(p.body.rotation())}
 shade.position.copy(player.position);shade.position.y=.078;shade.visible=(!started||contact>=3)&&player.position.y<.2
 shade.quaternion.copy(player.quaternion).multiply(new Q().setFromAxisAngle(new V(1,0,0),-Math.PI/2))
 const focus=player.position.clone().addScaledVector(up,1.45)
 if(contact>=3&&Math.abs(player.position.y)<.08)focus.y=1.45
 const view=cameraDir.clone().applyAxisAngle(up,drift*clamp(slip,-.65,.65)*.16).multiplyScalar(-(cam.aspect<.8?9:8.05)-Math.min(.55,speed*.016)).addScaledVector(up,2.2+Math.min(.65,air))
 const max=view.length();view.normalize()
 const wall=world.castRay(new R.Ray(focus,view),max,true,undefined,undefined,undefined,chassis,c=>road.has(c.handle))
 cam.position.copy(focus).addScaledVector(view,wall?Math.max(.25,wall.timeOfImpact-.2):max)
 cam.lookAt(focus.addScaledVector(cameraDir,2.2).addScaledVector(up,-.6))
 if(!started){
  const wide=innerWidth>innerHeight
  const distance=wide?Math.max(8.8,14/cam.aspect):Math.max(9,6.4/cam.aspect)
  cam.fov=wide?43:60
  cam.setViewOffset(innerWidth,innerHeight,wide?-.185*innerWidth:0,0,innerWidth,innerHeight)
  cam.position.copy(player.position).addScaledVector(front,.64*distance).addScaledVector(right,-.768*distance).addScaledVector(up,2.75)
  cam.lookAt(player.position.clone().addScaledVector(up,1.1))
 }
 cam.updateMatrixWorld()
 if(debug.visible){
  debug.geometry.dispose()
  debug.geometry=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(world.debugRender().vertices,3))
 }
 el('speed').textContent=Math.round(speed*3.6)+' km/h'
 el('read').textContent=ice?'ICE  '+ice+'/4':snow?'SNOW  '+snow+'/4':depth>.035?'POWDER  '+Math.round(depth*100)+' cm':'MONTRÉAL  /  DRY'
 if(!busy)el('event').textContent=edgeDelay>0?'DÉTOUR !':landTime>0?Math.round(landDistance)+' m  •  LANDED':crash>0?'KRAK!':air>.1?'AIR !':boost>0?'BOOST !':drift>.35?'DRIFT  '+Math.round(Math.abs(slip)*57.3)+'°':ice&&Math.abs(slip)>.13?'SLIP !':''
 const hideSOS=!started||job.locked()||autoJob||service>0||busy||pursuit.active()||pendingPatrol
 job.sos.draw(player.position,front,right,clock,hideSOS,population.rush())
 if(!hideSOS&&el('options').hidden&&!garage.paused()&&!campaign.paused()&&job.sos.offer(player.position)){
  keys.clear();touch.clear();acc=0
 }
 if(!job.locked())drawSupplies()
 job.draw()
 pursuit.draw(supplies.asphalt)
 if(!job.locked())pursuit.camera(cam,player.position,front,right)
 cyclists.update(driveTime,player.position,winter,job.locked(),cam)
 street.follow(player.position,cam.position)
 look.render(cam)
 pursuit.rearView(renderer,scene,player.position,front)
 job.capture(renderer.domElement)
}
started=params.has('check')&&!params.has('title')
reset();world.step();population.traffic(0,0,player.position,zero,front);if(params.has('powder'))await runLane(4);draw()
el('load').remove()
let stamp=performance.now(),acc=0
redrawAfterResize=()=>{
 if(!started||params.has('check')||repairOffer.open||!el('options').hidden)draw()
}
if(started)document.body.classList.remove('starting')
else{
 mountTitle(on=>{
  started=true;armed=automatic
  document.body.classList.remove('starting')
  cam.clearViewOffset();resize()
  try{enableAudio(on)}catch(e){console.warn('Audio unavailable',e)}
  if(interactive)film(false,true)
  draw();stamp=performance.now()
  if(!params.has('check'))requestAnimationFrame(animate)
 })
}
function animate(now:number){
 if(repairOffer.open||campaign.paused()||garage.paused()||!el('options').hidden||document.hidden){stamp=now;requestAnimationFrame(animate);return}
 const elapsed=Math.max(0,(now-stamp)/1000);stamp=now
 if(cinema.active())cinema.advance(Math.min(.25,elapsed))
 else{
  acc+=Math.min(.12,elapsed)
  while(acc>=dt&&!campaign.paused()&&!cinema.active()){acc-=dt;tick()}
 }
 draw();requestAnimationFrame(animate)
}
if(params.has('check'))Object.assign(window,{drive:{inspect(eye:number[],aim:number[]){
 const c=new T.PerspectiveCamera(51,innerWidth/innerHeight,.06,720)
 c.position.set(...eye as [number,number,number]);c.lookAt(new V(...aim))
 street.follow(player.position,c.position);look.render(c)
},duty,cyclists:cyclists.states,vehicles:population.vehicles,garage,story,tickets:job.sos.tickets,cinema,supplies,campaign,pursuit,audioStats,counts:()=>instanceCounts(scene,cam),audits,reset,season,runLane,step(n:number,render=true){
 for(let i=0;i<n;i++){if(cinema.active())cinema.advance(dt);else if(!repairOffer.open&&!campaign.paused()&&!garage.paused())tick()}
 if(render)draw()
 const tail=current.model.getObjectByName('Tailgate')!.getWorldPosition(new V())
 return {pos:player.position.toArray(),nose:player.position.clone().sub(tail).setY(0).normalize().toArray(),view:cam.getWorldDirection(new V()).setY(0).normalize().toArray(),right:new V().setFromMatrixColumn(cam.matrixWorld,0).toArray(),...population.stats(),roll:Math.asin(new V(1,0,0).applyQuaternion(player.quaternion).y),service,fuel:supplies.fuel,mix:supplies.asphalt,armed,drift,peak,edgeDelay,speed,slip,ice,snow,contact,air,maxAir,boosted,landed,peakSlip,hits,winter,depth,debug:debug.visible}
}}})
