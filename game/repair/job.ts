import * as T from 'three'
import type R from '@dimforge/rapier3d-compat'
import {Patch,Ride,X,Z} from './surface'
import './job.css'
import {sfx,effectsContext} from '../music'
const V=T.Vector3,{clamp,smoothstep}=T.MathUtils
type Host={scene:T.Scene,cam:T.PerspectiveCamera,player:T.Group,chassis:R.RigidBody,keys:Set<string>,worker:T.Group,tool:T.Group,
 load:(name:string)=>Promise<T.Group>,getState:()=>{winter:boolean,busy:boolean,contact:number,cold?:T.Group},brake:()=>void}
type Phase='drive'|'exit'|'clean'|'pour'|'tamp'|'clear'|'ride'|'report'|'return'
export async function installRepair({scene,cam,player,chassis,keys,worker,tool,load,getState,brake}:Host){
 const kit=await load('sculpt')
 for(const o of kit.children){
  if(!(o instanceof T.Mesh))continue
  const polished=/Body|Fan|Hopper|Wheel/.test(o.name)
  o.material=new T.MeshStandardMaterial({vertexColors:true,roughness:polished?.32:.64,metalness:polished?.09:0,side:T.DoubleSide})
  if(/Chest|Sleeve|^Body|PowerBody|Fan|Hopper/.test(o.name)){
   const edge=o.geometry.clone(),p=edge.attributes.position,n=edge.attributes.normal
   const width=o.name==='Body'?.009:.004
   for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+width*n.getX(i),p.getY(i)+width*n.getY(i),p.getZ(i)+width*n.getZ(i))
   o.add(new T.Mesh(edge,new T.MeshBasicMaterial({side:T.BackSide,color:0x100f1e})))
  }
 }
 const collect=(...prefix:string[])=>{
  const g=new T.Group()
  for(const o of kit.children)if(prefix.some(p=>o.name.startsWith(p)))g.add(o.clone())
  return g
 }
 const summerCar=collect('Body','Wheel'),winterCar=collect('Body','Wheel')
 const frost=kit.getObjectByName('Frost')!.clone()
 frost.position.y=.226;winterCar.getObjectByName('Body')!.add(frost)
 const shops=collect('Shops','Trees','Leaves','Eaves')
 shops.position.set(X,0,-9.65) // use the live storefronts
 const keyLight=new T.PointLight(0xffcd89,43,13,2)
 keyLight.position.set(X+2.6,4,1.4);scene.add(keyLight)
 const trimLight=new T.PointLight(0xffecdc,23,11,2)
 trimLight.position.set(X-1,3,7);scene.add(trimLight)
 const field=new Patch(),site=new T.Group()
 site.position.set(X,0,Z);scene.add(field.mesh,site)
 const storage='pothole.market.v1'
 let record=JSON.parse(localStorage.getItem(storage)||'null')
 if(record)field.restore(record.data)
 let respect=record?.respect??50
 // Clip just the visual street layers. Rapier still supports the parked pickup.
 const streets=new WeakSet<T.Material>()
 function clip(m:T.Material,patch:boolean){
  streets.add(m)
  const prev=m.onBeforeCompile
  m.onBeforeCompile=(s:T.WebGLProgramParametersWithUniforms,r:T.WebGLRenderer)=>{
   prev.call(m,s,r)
   s.vertexShader='varying vec3 jobPos;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\njobPos=(modelMatrix*vec4(transformed,1.)).xyz;')
   s.fragmentShader='varying vec3 jobPos;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    vec2 localJob=jobPos.xz-vec2(${X.toFixed(2)},${Z.toFixed(2)});
    if(abs(localJob.x)<1.62&&abs(localJob.y)<1.62){
     float a=atan(localJob.y,localJob.x);
     float r=length(localJob/vec2(1.32,.98))/(1.+.074*sin(7.*a)+.09*cos(5.*a)+.04*cos(13.*a));
     if(r ${patch?'>1.10':'<1.025'}) discard;
    }`)
  }
  m.needsUpdate=true
 }
 clip(field.mesh.material,true)
 function cut(){
  scene.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!streets.has(m)&&['dry-asphalt','packed-snow','slushy-road','polished-ice'].includes(m.name))clip(m,false)
   }
  })
 }
 cut()
 const bay=new T.Group(),paint=new T.MeshBasicMaterial({color:0xffcc36})
 scene.add(bay);bay.position.set(-85,.081,6)
 for(const sign of [-1,1]){
  for(const end of [false,true]){
   const edge=new T.Mesh(new T.PlaneGeometry(end?.15:11,end?5:.15),paint)
   edge.rotation.x=-Math.PI/2;edge.position.set(end?sign*5.5:0,0,end?0:sign*2.5);bay.add(edge)
  }
  for(let i=-3;i<=3;i++){
   const stripe=new T.Mesh(new T.PlaneGeometry(.7,.22),paint)
   stripe.rotation.set(-Math.PI/2,0,sign*.55);stripe.position.set(i*1.4,0,sign*2.18);bay.add(stripe)
  }
 }
 function part(name:string){
  const g=new T.Group()
  for(const o of kit.children)if(o.name.startsWith(name))g.add(o.clone())
  site.add(g);return g
 }
 const fan=part('Fan'),hopper=part('Hopper'),stamp=collect('PowerBody','StampFoot')
 stamp.rotation.set(0,-Math.PI/2,0);site.add(stamp)
 const cursor=new T.Mesh(new T.RingGeometry(.435,.46,56),new T.MeshBasicMaterial({color:0x7effeb,depthTest:false,transparent:true,opacity:.92}))
 cursor.rotation.x=-Math.PI/2;cursor.renderOrder=9;site.add(cursor)
 const debris=Array.from({length:30},(_,i)=>{
  const type=i%3,mesh=part(['Chip','Leaf','Snow'][type])
  mesh.rotation.y=i*7;mesh.scale.setScalar(1.4)
  return {mesh,type,x:0,z:0,progress:0}
 })
 const particles=Array.from({length:13},()=>part('Chip'))
 function shadow(size:number){
  const m=new T.Mesh(new T.CircleGeometry(size,32),new T.MeshBasicMaterial({color:0x080717,transparent:true,opacity:.43}))
  m.rotation.x=-Math.PI/2;site.add(m);return m
 }
 const carShade=shadow(1),shadows=[shadow(.46),shadow(.42)]
 carShade.scale.set(2.1,1,1)
 for(const car of [summerCar,winterCar]){car.traverse(o=>{
   if(o instanceof T.Mesh){
    const color=o.geometry.getAttribute('color_1')
    if(color)o.geometry.setAttribute('color',color)
   }
  })
  site.add(car);car.rotation.y=Math.PI/2;car.visible=false}
 let car=summerCar,ride=new Ride(),lastWinter=false
 const cast=[new T.Group(),new T.Group()]
 site.add(...cast)
 function dress(){
  const {winter,cold}=getState()
  worker.visible=tool.visible=false
  if(cold)cold.visible=false
  shops.getObjectByName('Leaves')!.visible=!winter
  shops.getObjectByName('Eaves')!.visible=winter
  for(const [i,g] of cast.entries()){
   g.clear()
   const model=collect(i?'Mate':'Lead')
   for(const o of [...model.children])if(winter||!o.name.endsWith('Cold'))g.add(o)
   g.scale.setScalar(i?1.075:1.04)
  }
 }
 dress()
 let lastUI=''
 const ui=document.createElement('section')
 ui.id='job';document.body.append(ui)
 let phase:Phase='drive',age=0,time=75,rest=0,cool=0,flash=0,message='',soundAt=0
 let score=field.score(0),delta=0,dirty=0,clock=0
 const aim=new V(),hero=cast[0],sidekick=cast[1],start=new V(),foot=new V(),exitSpot=new V(),mateSpot=new V()
 const moving=()=>phase==='clean'||phase==='pour'||phase==='tamp'
 const locked=()=>phase!=='drive'
 const down=(k:string)=>Number(keys.has(k))
 const reach=()=>Math.hypot(aim.x-hero.position.x,aim.z-hero.position.z-(phase==='tamp'?.06:.34))
 const beat=()=>.5+.5*Math.cos(age*2*Math.PI/.84)
 const clearKeys=()=>{keys.clear();pointer=false}
 let audio:AudioContext|undefined,pointer=false
 function beep(freq:number,duration:number,volume=.09){
  if(!audio)return
  const o=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
  o.type='triangle';o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*.32,t+duration)
  gain.gain.value=volume;gain.gain.exponentialRampToValueAtTime(.001,t+duration)
  o.connect(gain).connect(audio.destination);o.start();o.stop(t+duration)
 }
 function enter(p:Phase){phase=p;age=0;clearKeys();flash=0}
 function begin(){
  audio=effectsContext()
  chassis.setLinvel(new V(),true);chassis.setAngvel(new V(),true);chassis.sleep();brake()
  start.copy(player.position).sub(site.position).setY(0)
  exitSpot.copy(start).add(new V(.7,0,-2.24))
  mateSpot.copy(start).add(new V(-1,0,-2.24))
  field.restore();aim.set(0,0,0);foot.set(-1.36,0,-.48);time=75;cool=0
  dirty=0
  debris.forEach((d,i)=>{
   const r=.19+.75*Math.sqrt(i/30)
   d.x=Math.cos(i*2.4)*r*1.23;d.z=Math.sin(i*2.4)*r*.93
   d.progress=d.type===2&&!getState().winter?1:0
   if(!d.progress)dirty++
  })
  car=getState().winter?winterCar:summerCar
  sfx('door');enter('exit');beep(480,.26)
 }
 function finish(){
  score=field.score(time)
  const quality=(score.coverage+score.flatness+score.compaction)/3
  delta=Math.round((quality-70)/4)+(time>0?2:-5)
  respect=clamp(respect+delta,0,100)
  record={data:field.save(),respect,score}
  localStorage.setItem(storage,JSON.stringify(record))
  foot.copy(hero.position).setY(0);ride=new Ride();enter('clear');beep(time>0?770:160,.6)
 }
 function strike(){
  if(cool>0||reach()>1.15)return
  const perfect=beat()>.73
  sfx("tamper_hit");field.apply(aim.x,aim.z,false,perfect?1:.42)
  cool=.36;flash=.34;message=perfect?'K-CHUNK!':'THOK'
  beep(perfect?184:100,.23,.32);if(perfect)beep(660,.075)
 }
 function key(e:KeyboardEvent){
  if(!locked()){
   if(e.code!=='KeyE'){if(['KeyR','KeyG','KeyT'].includes(e.code)||e.code.startsWith('Digit'))rest=0;return false}
   if(!e.repeat&&rest>.32&&!getState().busy&&Math.abs(player.position.x+85)<2.11&&Math.abs(player.position.z-6)<.91&&new V().copy(chassis.linvel()).length()<.085)begin()
   return true
  }
  e.preventDefault()
  if(e.repeat)return true
  keys.add(e.code)
  if(phase==='report'&&e.code==='Enter')enter('return')
  else if(phase==='tamp'&&e.code==='Enter')finish()
  else if(phase==='tamp'&&e.code==='Space')strike()
  else if(e.code==='KeyQ'&&(phase==='tamp'||phase==='pour'))enter(phase==='pour'?'tamp':'pour')
  return true
 }
 const ray=new T.Raycaster()
 function mouse(e:PointerEvent){
  if(!moving()||!(e.target instanceof HTMLCanvasElement))return
  ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam)
  const hit=ray.intersectObject(field.mesh)[0]
  if(hit)aim.copy(hit.point).sub(site.position).setY(0)
  return !!hit
 }
 window.addEventListener('pointermove',mouse)
 window.addEventListener('pointerdown',e=>{
  if(!moving()||e.button||!(e.target instanceof HTMLCanvasElement))return
  if(!mouse(e))return
  pointer=true
  if(phase==='tamp')strike()
 })
 window.addEventListener('pointerup',()=>pointer=false)
 window.addEventListener('pointercancel',()=>pointer=false)
 const pad=document.createElement('nav')
 pad.id='touchJob'
 document.body.append(pad)
 const touch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
 let mode=''
 function touchUI(){
  if(!touch)return
  const next=phase+(phase==='drive'&&rest>.32?'!':'')
  if(mode===next)return
  mode=next
  const button=(code:string,label:string)=>'<button data-key="'+code+'">'+label+'</button>'
  const drive=phase==='drive'
  if(drive){pad.innerHTML='';return}
  pad.innerHTML=(drive||moving()?'<div>'+button('KeyA','◀')+button('KeyS',drive?'REV':'▼')+button('KeyD','▶')+button('KeyW',drive?'GO':'▲')+'</div>':'')+
   '<div>'+(drive?button('Space','BRAKE')+(rest>.32?button('KeyE','START'):''):phase==='report'?button('Enter','RETURN'):moving()?
   (phase==='tamp'?button('Enter','FINISH'):'')+(phase!=='clean'?button('KeyQ',phase==='pour'?'TAMP':'FILL'):'')+button('Space',phase==='clean'?'BLOW':phase==='pour'?'POUR':'HIT'):'')+'</div>'
 }
 const fingers=new Map<number,string>()
 pad.onlostpointercapture=e=>{
  const code=fingers.get(e.pointerId)
  fingers.delete(e.pointerId)
  if(code)window.dispatchEvent(new KeyboardEvent('keyup',{code}))
 }
 pad.onpointerdown=e=>{
  const b=e.target as HTMLElement,code=b.dataset.key
  if(!code)return
  e.preventDefault();e.stopPropagation()
  fingers.set(e.pointerId,code);pad.setPointerCapture(e.pointerId)
  window.dispatchEvent(new KeyboardEvent('keydown',{code}))

 }

 function work(dt:number){
  time=Math.max(0,time-dt)
  if(!time){finish();return}
  const walk=new V(down('KeyW')-down('KeyS'),0,down('KeyD')-down('KeyA')).normalize().multiplyScalar(dt*1.9)
  const trim=new V(down('ArrowUp')-down('ArrowDown'),0,down('ArrowRight')-down('ArrowLeft')).normalize().multiplyScalar(dt*1.18)
  aim.add(walk).add(trim).clamp(new V(-1.52,0,-1.26),new V(1.52,0,1.26))
  const offset=phase==='tamp'?.54:phase==='pour'?.86:1.28
  const goal=aim.clone().sub(new V(offset,0,phase==='tamp'?.06:.34))
  const diff=goal.sub(foot).clampLength(0,dt*2.65)
  foot.add(diff);pose(hero,foot,0,diff.length()/dt)
  if(phase==='tamp'||!(pointer||down('Space'))||reach()>1.64)return
  if(clock>soundAt){beep(phase==='pour'?125:490+60*Math.sin(clock*22),.14,.058);soundAt=clock+.078}
  if(phase==='pour'){field.apply(aim.x,aim.z,true,dt);return}
  dirty=0
  for(const d of debris){
   if(d.progress>=1)continue
   if(Math.hypot(d.x-aim.x,d.z-aim.z)<.57)d.progress=Math.min(1,d.progress+dt*3.6)
   if(d.progress<1)dirty++
  }
  if(!dirty){enter('pour');beep(980,.32)}
 }
 function pose(g:T.Group,p:T.Vector3,yaw:number,pace:number){
  const swing=Math.min(1,pace)*Math.sin(clock*12)
  g.position.copy(p);g.position.y+=Math.abs(swing)*.055+.025+field.sample(p.x,p.z)
  g.rotation.y=Math.PI/2+yaw
  for(const o of g.children){
   const step=swing*(o.name.endsWith('R')?1:-1)
   if(o.name.includes('Leg'))o.rotation.x=.27*step
   if(o.name.includes('Sleeve')){
    const grip=moving()&&g===hero
    o.rotation.x=grip?(phase==='tamp'?-.21+(cool>0?.14:0):.1):.65-.23*step
   }
  }
 }
 function path(g:T.Group,t:number,via:T.Vector3,end:T.Vector3){
  const p=start.clone().lerp(via,smoothstep(t,0,.25))
  p.y=.38*(1-smoothstep(t,.08,.25))
  p.lerp(end,smoothstep(t,.25,1))
  pose(g,p,t<.25?Math.PI/2:phase==='return'?Math.PI:0,t>0&&t<1?1:0)
 }
 const lookout=new V(-3.85,0,-3.12),safe=new V(-3.8,0,2.55)
 function tick(dt:number){
  age+=dt;clock+=dt;cool-=dt;flash-=dt
  const state=getState()
  if(state.winter!==lastWinter){cut();dress();lastWinter=state.winter}
  if(!locked()){
   const p=player.position,f=new V(0,0,-1).applyQuaternion(player.quaternion)
   const inside=Math.abs(p.x+85)+3.4*Math.abs(f.x)+1.6*Math.abs(f.z)<5.5&&
    Math.abs(p.z-6)+3.4*Math.abs(f.z)+1.6*Math.abs(f.x)<2.5&&f.x>.95
   rest=inside&&state.contact===4&&new V().copy(chassis.linvel()).length()<.085&&
     new V().copy(chassis.angvel()).length()<.06&&!state.busy?rest+dt:0
   return false
  }
  if(phase==='exit'||phase==='return'){
   const leaving=phase==='exit',t=leaving?age/3:1-age/3
   path(hero,t,leaving?exitSpot:start.clone().add(new V(.7,0,2.24)),leaving?foot:safe);path(sidekick,t,mateSpot,lookout)
   if(age>=3){
    if(leaving)enter('clean')
    else{enter('drive');chassis.wakeUp();rest=0}
   }
  }else if(moving())work(dt)
  else if(phase==='clear'){
   pose(hero,foot.clone().lerp(safe,smoothstep(age,0,1.5)),-1,1)
   if(age>1.5)enter('ride')
  }else if(phase==='ride'){
   ride.step(dt,(x,z)=>field.sample(x,z))
   if(ride.distance>15)enter('report')
  }
  return true
 }
 function draw(){
  touchUI()
  const active=moving(),on=locked(),t=phase==='exit'?smoothstep(age,0,3):phase==='return'?1-smoothstep(age,0,3):+on
  document.body.classList.toggle('working',on)
  bay.visible=!on;paint.color.setHex(rest>.32?0x82ff83:0xffc536)
  for(const [i,g] of cast.entries()){
   shadows[i].visible=g.visible=on
   shadows[i].position.copy(g.position).setY(.055+field.sample(g.position.x,g.position.z))
  }
  const contact=field.sample(aim.x,aim.z),ready=reach()<=(phase==='tamp'?1.15:1.64)
  cursor.visible=active;cursor.position.copy(aim).setY(contact+.045)
  cursor.material.color.setHex(!ready?0xff6464:phase==='tamp'&&beat()>.73?0xeaff54:0x5bfce5)
  fan.visible=phase==='clean';hopper.visible=phase==='pour';stamp.visible=phase==='tamp'
  const hand=hero.position.clone().add(new V(.37,.81,.34)),target=aim.clone().setY(contact)
  fan.position.copy(hand);fan.quaternion.setFromUnitVectors(new V(0,0,-1),target.clone().sub(hand).normalize())
  hopper.position.copy(hand).lerp(target,.49).setY(.73+contact)
  if(stamp.visible&&reach()>1.15)stamp.visible=false
  stamp.position.copy(target).setY(contact+.02+(cool>0?.1*(1-cool/.36):.145*(1-beat())))
  const firing=ready&&(pointer||down('Space'))
  particles.forEach((g,i)=>{
   g.visible=(hopper.visible&&!!firing)||(stamp.visible&&flash>0)||(fan.visible&&!!firing)
   const a=i*2.4,k=(clock*3+i/13)%1
   if(stamp.visible)g.position.copy(target).add(new V(Math.cos(a)*(.7-flash),flash*Math.random(),Math.sin(a)*(.7-flash)))
   else g.position.copy(fan.visible?hand:hopper.position).lerp(target,fan.visible?.64+k*.55:k)
    .add(new V(.13*Math.cos(a),.06,.12*Math.sin(a)))
   g.scale.setScalar(fan.visible?.34:.56)
  })
  for(const d of debris){
   d.mesh.visible=(phase==='exit'||phase==='clean'||(!on&&!record))&&d.progress<1&&(!(!getState().winter&&d.type===2))
   if(!on&&!record){
    const i=debris.indexOf(d);d.x=Math.cos(i*2.4)*.87;d.z=Math.sin(i*2.4)*.7
   }
   const k=d.progress,x=d.x+1.9*k,z=d.z*(1+k)
   d.mesh.position.set(x,field.sample(x,z)+.074+Math.sin(k*Math.PI)*.54,z)
  }
  car.visible=carShade.visible=phase==='ride'
  if(car.visible){
   car.position.set(9-ride.distance,.012,-.767)
   carShade.position.copy(car.position).setY(.054)
   const body=car.getObjectByName('Body')!
   body.position.y=ride.y;body.rotation.set(ride.pitch,0,ride.roll)
   ;['FL','FR','RL','RR'].forEach((id,i)=>{
    const wheel=car.getObjectByName('Wheel_'+id)!
    wheel.position.y= .39044+ride.wheels[i].y;wheel.rotation.x=-ride.distance/.39044
   })
  }
  if(on){
   const street=phase==='clear'?smoothstep(age,0,1.5):phase==='ride'||phase==='report'||phase==='return'?1:0
   const eye=new V(-3.16,3.94,2.46).addScaledVector(hero.position,.33)
   const look=new V(.04,.15,0).addScaledVector(hero.position,.17).addScaledVector(aim,.16)
   if(phase==='return'){eye.set(-3.16,3.94,2.46);look.set(0,.15,0)}
   if(phase==='exit'||phase==='return'){
    const k=1-smoothstep(t,.12,.9)
    eye.lerp(start.clone().add(new V(-3,4,phase==='return'?6:-6)),k)
    look.lerp(hero.position.clone().setY(1),k)
   }
   eye.lerp(new V(-1.28,1.27,5.10),phase==='return'?smoothstep(t,.45,1):street)
   look.lerp(new V(0,.47,-.35),phase==='return'?smoothstep(t,.45,1):street)
   if(cam.aspect<1)eye.multiplyScalar(street>0?2.2:1.59)
   const chase=cam.quaternion.clone()
   cam.position.lerp(eye.add(site.position),t);cam.lookAt(look.add(site.position));cam.quaternion.slerp(chase,1-t)
   cam.updateMatrixWorld()
  }
  const p=player.position,distance=Math.round(Math.hypot(p.x+85,p.z-6))
  const vx=chassis.linvel().x
  const slow=vx>2 && p.x< -85 && -85-p.x<vx*vx/28+vx*.21 && Math.abs(p.z-6)<1.5
  const guidance=rest>.32?(touch?'START': 'E')+(record?'　Retry repair':'　Send crew'):
    slow?(touch?'BRAKE NOW':'SPACE　Brake now'):distance<=3?(touch?'Hold BRAKE':'Hold SPACE')+'　Stop in bay':
    p.x> -82 && distance<19?'Reverse into bay　 •　 '+distance+' m':'Park eastbound　 •　 '+distance+' m'
  const reason=score.coverage<80?'“There’s still a hole!”':score.flatness<63?'“My coffee’s on the roof!”':score.compaction<75?'“That gravel’s coming loose.”':time<=0?'“The bus already left!”':'“Merci! Smooth all the way.”'
  const local=field.nearest(aim.x,aim.z)
  const cm=Math.round((local.h-.18*local.loose)*100)
  const help=phase!=='clean'&&!local.depth?'Outside the rim':phase==='clean'?`Sweep all debris · ${dirty} left`:phase==='pour'?`After tamp · ${cm>0?'+':''}${cm} cm   /   aim for 0`:`Strike on lime · ${Math.round(100*local.solid/Math.max(.001,local.solid+local.loose))}% packed`
  const title=phase==='clean'?'01  BLOWER':phase==='pour'?'02  ASPHALT':'03  TAMPER'
  const html=!on?distance>11||touch?'':`<aside>RUE DU MARCHÉ　 /　 ♥ ${respect}<strong>${guidance}</strong></aside>`:
  active?`<aside>${title}<strong>${ready?help:'Moving into reach…'}</strong>${phase==='tamp'?'<div class="track"><i style="width:'+100*beat()+'%"></i></div>':''}</aside>
  <time style="color:${time<12?'#ff8357':'#ebff61'}">${Math.ceil(time)} s</time>
  <article>WASD　Walk　 /　 Mouse or arrows　Aim　 /　 ${phase==='tamp'?'Tap':'Hold'} click or Space${phase!=='clean'?'　 /　 Q　'+(phase==='pour'?'Tamp':'Top up'):''}${phase==='tamp'?'　 /　 Enter　Finish':''}</article>${flash>0?'<em>'+message+'</em>':''}`:
  phase==='report'?`<aside>${time<=0?'TIME UP':'ROAD TEST'}　 /　 ♥ ${respect} (${delta>=0?'+':''}${delta})<strong>${reason}</strong>Coverage ${score.coverage}%　 Flatness ${score.flatness}%<br>Compaction ${score.compaction}%　 Time left ${score.time} s</aside><article>ENTER　Back to truck</article>`:
  `<aside>RUE DU MARCHÉ<strong>${phase==='exit'?'Clear the street before the bus arrives':phase==='return'?'Back to the truck':'Road test　 /　 Clémentine'}</strong></aside>`
  if(lastUI!==html){ui.innerHTML=html;lastUI=html}
 }
 if(new URLSearchParams(location.search).has('check'))Object.assign(window,{job:{field,Ride,state:()=>({phase,time,rest,dirty,aim:aim.toArray(),ready:reach(),score,delta,respect,beat:beat(),y:ride.y,roll:ride.roll,pitch:ride.pitch})}})
 return {key,tick,draw,locked,blur:clearKeys,ready:()=>rest>.32,phase:()=>phase}
}
