import {pockets} from './loads'
import {panels} from './panels'
import type {createGarage} from '../garage'
import {roadside} from './roadside'
import {arrival} from './arrival'
import type {createCampaign} from '../campaign'
import * as T from 'three'
import type R from '@dimforge/rapier3d-compat'
import {capacity,type Supplies} from '../supplies'
import {Patch,Ride,sites,roadCutouts} from './surface'
import './job.css'
import {sfx,effectsContext} from '../music'
const V=T.Vector3,{clamp,smoothstep}=T.MathUtils
type Host={cone:T.Group,garage:ReturnType<typeof createGarage>,driver:Parameters<typeof roadside>[1],campaign:ReturnType<typeof createCampaign>,supplies:Supplies,scene:T.Scene,cam:T.PerspectiveCamera,player:T.Group,chassis:R.RigidBody,keys:Set<string>,worker:T.Group,tool:T.Group,
 load:(name:string)=>Promise<T.Group>,getState:()=>{winter:boolean,busy:boolean,contact:number,cold?:T.Group},brake:()=>void}
type Phase='drive'|'exit'|'clean'|'pour'|'tamp'|'clear'|'ride'|'report'|'return'
export async function installRepair({cone,garage,driver,campaign,supplies,scene,cam,player,chassis,keys,worker,tool,load,getState,brake}:Host){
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
 const storage='pothole.route.v2'
 type Result={paid?:number,data:number[][],score:ReturnType<Patch['score']>}
 type Route={base:number,turn:number,respect:number,results:(Result|null)[]}
 const route:Route={base:Math.floor(Math.random()*4294967296),turn:0,respect:50,results:sites.map(()=>null)}
 try{
  const saved=JSON.parse(localStorage.getItem(storage)||'null')
  const legacy=JSON.parse(localStorage.getItem('pothole.market.v1')||'null')
  if(saved?.results?.length===sites.length)Object.assign(route,saved)
  else if(Number.isFinite(legacy?.respect))route.respect=legacy.respect
 }catch{}
 function save(){
  try{localStorage.setItem(storage,JSON.stringify(route))}catch{}
  supplies.save()
 }
 let index=route.turn%sites.length
 const seed=(turn:number)=>(route.base+Math.imul(turn,0x9e3779b9))>>>0
 const kind=(turn:number)=>turn%14===11?4:(turn+Math.floor(turn/sites.length))%4
 const fields=sites.map(({x,z},i)=>{
  const turn=route.turn-index+i-(i>index&&route.turn>=sites.length?sites.length:0)
  const patch=new Patch(seed(turn),kind(turn))
  patch.mesh.position.set(x,.007,z);scene.add(patch.mesh)
  const result=route.results[i]
  if(result)patch.restore(result.data)
  return patch
 })
 let field=fields[index],retry=false
 const site=new T.Group(),bay=new T.Group()
 const keyLight=new T.PointLight(0xffcd89,43,13,2),trimLight=new T.PointLight(0xffecdc,23,11,2)
 keyLight.position.set(2.6,4,-2.2);trimLight.position.set(-1,3,3.4)
 scene.add(site,bay);site.add(keyLight,trimLight)
 const entry=arrival(site,player,cone),comic=panels()
 const impact=new T.Mesh(new T.RingGeometry(.95,1,72),new T.MeshBasicMaterial({transparent:true,depthTest:false,color:0xeaff50}))
 impact.renderOrder=10;impact.rotation.x=-Math.PI/2;site.add(impact)
 const sos=roadside(scene,driver)
 let ticket:typeof sos.tickets[number]|undefined
 let solved=false,verdict='',reward=0,sidePaid=0,sideDone=false
 const cuts=roadCutouts([...fields,...sos.tickets.map(t=>t.patch)])
 cuts.cut(scene)
 function locate(){
  const {x,z}=ticket||sites[index]
  field=ticket?.patch||fields[index]
  site.position.set(x,0,z)
  bay.position.set(x-9,.081,z+2.4)
 }
 locate();save()
 function dispatch(){
  if(ticket&&!retry){
   if(solved&&ticket.lead>=0)sos.closeCase(ticket)
   sideDone=true;ticket.renew=35;ticket=undefined;locate()
  }else if(!retry){
   route.turn++;index=route.turn%sites.length
   if(route.turn>=sites.length){
    fields[index].reshape(seed(route.turn),kind(route.turn))
    route.results[index]=null
    cuts.refresh()
   }
   locate()
  }
  retry=false;save()
 }
 const paint=new T.MeshBasicMaterial({color:0xffcc36})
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
 function scatter(){
  for(const [i,d] of debris.entries()){
   const p=field.inside[Math.floor(field.inside.length*((i*.61803398875+.31)%1))]
   d.x=p.x*.93;d.z=p.z*.93;d.progress=0
  }
 }
 scatter()
 let lastUI=''
 const ui=document.createElement('section')
 ui.id='job';document.body.append(ui)
 let phase:Phase='drive',age=0,time=75,rest=0,cool=0,flash=0,message='',soundAt=0
 let score=field.score(0),delta=0,dirty=0,clock=0
 const aim=new V(),hero=cast[0],sidekick=cast[1],start=new V(),foot=new V(),exitSpot=new V(),mateSpot=new V()
 const moving=()=>phase==='clean'||phase==='pour'||phase==='tamp'
 const locked=()=>phase!=='drive'
 const down=(k:string)=>Number(keys.has(k))
 const reach=()=>Math.hypot(aim.x-hero.position.x,aim.z-hero.position.z-(phase==='tamp'?.32:.34))
 const beat=()=>.5+.5*Math.cos(age*2*Math.PI/(.92-field.kind*.065))
 let scripted=false,quick=false,owner=-1,chain=0,best=0,hitAge=5,perfectHit=false,pourAt=0
 let skimmed=0,medal="",wheelPeak=0,hitBump=false
 let loads:ReturnType<typeof pockets>=[],selected=0,charging=false,chargeTime=0
 const current=()=>loads[selected]
 const charge=()=>1-Math.abs(1-chargeTime/.94%2)
 const tolerance=()=>field.kind===4?.065:.085
 const markers=Array.from({length:8},()=>{
  const ring=cursor.clone()
  ring.material=cursor.material.clone();ring.scale.setScalar(.44)
  ring.visible=false;site.add(ring);return ring
 })
 function focus(i:number){
  if(i<0)return
  selected=i
  aim.set(current().x,0,current().z)
 }
 const missing=()=>loads.some(l=>l.need()>.01)
 function nextPocket(){
  if(phase==='tamp')focus(loads.findIndex(l=>l.loose()))
  if(phase==='pour'){
   const i=loads.findIndex(l=>l.need()>.01)
   if(i>=0)focus(i)
   else if(loads.some(l=>l.high()))focus(loads.findIndex(l=>l.high()))
   else enter('tamp')
  }
 }
 function hold(){
  if(phase!=='pour'||charging)return
  if(current().high()){flash=.55;message='SKIM FIRST!';return}
  if(current().need()<=.01){nextPocket();return}
  charging=true;chargeTime=0
 }
 function drop(){
  if(!charging||phase!=='pour')return
  charging=false
  const l=current(),power=charge(),target=l.target()
  chargeTime=0
  if(power<.04||!supplies.asphalt)return
  const exact=Math.abs(power-target)<=tolerance()
  const used=l.deposit(exact?1:Math.min(1.85,power/target),supplies.asphalt)
  supplies.asphalt-=used;supplies.save()
  const perfect=exact&&l.need()<=.01
  chain=perfect?chain+1:0;best=Math.max(best,chain)
  if(chain&&chain%3===0)time=Math.min(garage.has('crew')?85:75,time+2)
  pourAt=clock+.32;pourSpot.copy(aim)
  sfx('asphalt_pour');beep(perfect?690:190,.2)
  if(perfect)nextPocket()
  flash=.62
  message=perfect?(chain%3===0?'SPOT ON! +2 s':'SPOT ON! ×'+chain):l.high()?'BUMP! SKIM':'SHORT! TOP UP'
 }
 const pourSpot=new V()
 const clearKeys=()=>{charging=false;chargeTime=0;keys.clear();pointer=false;owner=-1}
 let audio:AudioContext|undefined,pointer=false
 function beep(freq:number,duration:number,volume=.09){
  if(!audio)return
  const o=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
  o.type='triangle';o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*.32,t+duration)
  gain.gain.value=volume;gain.gain.exponentialRampToValueAtTime(.001,t+duration)
  o.connect(gain).connect(audio.destination);o.start();o.stop(t+duration)
 }
 function enter(p:Phase){
  phase=p;age=0;clearKeys();flash=0
  if(p==='pour'&&loads.every(l=>l.need()<=.01&&!l.high()))phase='tamp'
  if(p==='tamp'||p==='pour')nextPocket()
 }
 function begin(){
  reward=0
  quick=ticket?!!verdict:!!route.results[index]
  chain=best=skimmed=0;hitAge=5
  comic.reset();entry.begin(!scripted);scripted=false
  audio=effectsContext()
  chassis.setLinvel(new V(),true);chassis.setAngvel(new V(),true);chassis.sleep();brake()
  start.copy(player.position).sub(site.position).setY(0)
  exitSpot.copy(start).add(new V(.7,0,-2.24))
  mateSpot.copy(start).add(new V(-1,0,-2.24))
  field.restore();loads=pockets(field);selected=0;pourAt=0;aim.set(0,0,0);foot.set(-1.36,0,-.48);time=garage.has("crew")?85:75;cool=0
  dirty=0;scatter()
  debris.forEach(d=>{
   d.progress=d.type===2&&!getState().winter?1:0
   if(!d.progress)dirty++
  })
  car=getState().winter?winterCar:summerCar
  enter('exit');beep(480,.26)
 }
 function finish(){
  score=field.score(time)
  const quality=(score.coverage+score.flatness+score.compaction)/3
  const smooth=score.coverage>=80&&score.flatness>=63&&score.compaction>=75
  medal=!time?'TIME UP':smooth&&quality>=90?'GOLD':smooth?'SILVER':quality>=70?'BRONZE':'ROUGH'
  wheelPeak=0;hitBump=false
  delta=time<=0?-4:!smooth?-2:Math.round((quality-70)/4)+2
  const paid=ticket?sidePaid:route.results[index]?.paid??0
  reward=time<=0||quality<55?0:medal==='GOLD'?14:medal==='SILVER'?11:medal==='BRONZE'?7:3
  if(medal==='GOLD'&&best>=loads.length)reward+=4
  if(ticket){
   const {stat,min,name,goal,ending}=sos.describe(ticket)
   const success=time>0&&score[stat]>=min&&(!ending||smooth)
   solved=solved||success
   verdict=name+' · '+goal+(success?' ✓  +3 ♥':' ✗')
   if(success){
    delta+=3;reward+=ending?12:5
    if(ending)verdict=ending+' +3 ♥'
   }else if(ending)verdict='Need silver + '+goal+' · Retry'
   sidePaid=Math.max(paid,reward)
  }else route.results[index]={paid:Math.max(paid,reward),data:field.save(),score}
  reward=Math.max(0,reward-paid)
  if(reward)garage.earn(reward)
  route.respect=clamp(route.respect+delta,0,100)
  if(!ticket)campaign.complete(route.turn,{...score,respect:route.respect})
  save()
  foot.copy(hero.position).setY(0);ride=new Ride();enter('clear');beep(time>0?770:160,.6)
 }
 function strike(){
  if(cool>0)return
  if(!current().loose()){
   nextPocket();flash=.4;message=loads.some(l=>l.loose())?'NEXT!':missing()?'FILL THE GAPS!':'FINISH!';return
  }
  const perfect=beat()>.73
  chain=perfect?chain+1:0
  best=Math.max(best,chain)
  if(chain&&chain%3===0)time=Math.min(garage.has("crew")?85:75,time+2)
  hitAge=0;perfectHit=perfect
  impact.position.copy(aim);impact.position.y=.12
  sfx("tamper_hit");current().pack(perfect?1:garage.has("rocket")?.72:.42)
  cool=garage.has("rocket")?.23:.36;flash=.34;message=perfect?(chain%3===0?'PERFECT! +2 s':'K-CHUNK! ×'+chain):'THOK'
  beep(perfect?184:100,.23,.32);if(perfect)beep(660,.075)
 }
 function key(e:KeyboardEvent){
  if(!locked()){
   if(e.code!=='KeyE'){if(['KeyR','KeyG','KeyT'].includes(e.code)||e.code.startsWith('Digit'))rest=0;return false}
   if(!e.repeat&&rest>.32&&!getState().busy&&Math.abs(player.position.x-bay.position.x)<2.11&&Math.abs(player.position.z-bay.position.z)<.91&&new V().copy(chassis.linvel()).length()<.085)begin()
   return true
  }
  e.preventDefault()
  if(e.repeat)return true
  keys.add(e.code)
  if(phase==='report'&&(e.code==='Enter'||e.code==='KeyR')){
   retry=e.code==='KeyR';enter('return')
  }else if(phase==='pour'&&e.code==='KeyX'){
   charging=false;chargeTime=0
   const amount=current().skim()
   skimmed+=amount
   supplies.asphalt=Math.min(capacity,supplies.asphalt+amount*.8)
   if(amount){supplies.save();nextPocket()}
   flash=.45;message=amount>.01?'SKIM! +'+Math.round(amount*.8)+' L':'No loose peak'
   if(amount)beep(365,.14)
  }else if(phase==='pour'&&e.code==='KeyF'&&supplies.asphalt<capacity&&time>10){
   time-=10;supplies.asphalt=capacity;supplies.save()
   flash=1;message='DELIVERY  −10 s';beep(660,.18)
  }
  else if(phase==='tamp'&&e.code==='Enter'){
   if(!field.inside.some(p=>p.solid>0)){message='Land a hit first';flash=.58}
   else finish()
  }
  else if(phase==='pour'&&e.code==='Space')hold()
  else if(phase==='tamp'&&e.code==='Space')strike()
  else if(e.code==='KeyQ'&&(phase==='tamp'||phase==='pour'))enter(phase==='pour'?'tamp':'pour')
  return true
 }
 const ray=new T.Raycaster(),plane=new T.Plane(new V(0,1,0),0),tip=new V()
 function mouse(e:PointerEvent){
  if(!moving()||!(e.target instanceof HTMLCanvasElement))return false
  if(owner!==-1&&owner!==e.pointerId)return false
  if(e.pointerType==='touch'&&owner===-1&&e.type!=='pointerdown')return false
  const view=document.body.getBoundingClientRect()
  ray.setFromCamera(new T.Vector2((e.clientX-view.left)/view.width*2-1,1-(e.clientY-view.top)/view.height*2),cam)
  const hit=ray.intersectObject(field.mesh)[0]?.point??ray.ray.intersectPlane(plane,tip)
  if(!hit)return false
  const x=hit.x-site.position.x,z=hit.z-site.position.z
  if(Math.abs(x)>1.75||Math.abs(z)>1.55)return false
  if(phase!=='clean'){
   if(e.type!=='pointerdown'||charging)return false
   const distances=loads.map(l=>Math.hypot(x-l.x,z-l.z))
   focus(distances.indexOf(Math.min(...distances)))
   return true
  }
  aim.set(clamp(x,-1.52,1.52),0,clamp(z,-1.26,1.26))
  return true
 }
 window.addEventListener('pointermove',e=>{
  if(e.pointerId===owner)pointer=mouse(e)
  else if(e.pointerType==='mouse')mouse(e)
 })
 window.addEventListener('pointerdown',e=>{
  if(e.button||owner!==-1||!mouse(e))return
  owner=e.pointerId;pointer=true
  ;(e.target as HTMLCanvasElement).setPointerCapture(owner)
  if(phase==='tamp')strike()
  if(phase==='pour')hold()
 })
 window.addEventListener('keyup',e=>{if(e.code==='Space'&&owner===-1)drop()})
 function release(e:PointerEvent){if(owner===e.pointerId){
  owner=-1;pointer=false
  if(e.type==='pointerup')drop()
  else clearKeys()
 }}
 window.addEventListener('pointerup',release)
 window.addEventListener('pointercancel',release)
 const pad=document.createElement('nav')
 pad.id='touchJob'
 document.body.append(pad)
 const touch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
 const delivery=document.createElement('button')
 delivery.id='delivery';delivery.hidden=true
 delivery.textContent='Refill  −10 s'
 delivery.onclick=()=>{key(new KeyboardEvent('keydown',{code:'KeyF'}));keys.delete('KeyF')}
 document.body.append(delivery)
 let mode=''
 function touchUI(){
  if(!touch)return
  const next=phase+(phase==='drive'&&rest>.32?'!':'')
  if(mode===next)return
  mode=next
  const button=(code:string,label:string)=>'<button data-key="'+code+'">'+label+'</button>'
  const drive=phase==='drive'
  if(drive){pad.innerHTML='';return}
  pad.dataset.phase=phase
  pad.innerHTML=(phase==='clean'?'<div>'+button('KeyA','◀')+button('KeyS',drive?'REV':'▼')+button('KeyD','▶')+button('KeyW',drive?'GO':'▲')+'</div>':'')+
   '<div>'+(drive?button('Space','BRAKE')+(rest>.32?button('KeyE','START'):''):phase==='report'?button('KeyR','RETRY')+button('Enter','NEXT'):moving()?
   (phase==='tamp'?button('Enter','FINISH'):phase==='pour'?button('KeyX','SKIM'):'')+(phase!=='clean'?button('KeyQ',phase==='pour'?'TAMP':'FILL'):'')+button('Space',phase==='clean'?'BLOW':phase==='pour'?'LOAD':'HIT'):'')+'</div>'
 }
 const fingers=new Map<number,string>()
 pad.onpointercancel=e=>{if(fingers.get(e.pointerId)==='Space')clearKeys()}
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
  const walk=new V(down('KeyD')-down('KeyA'),0,down('KeyS')-down('KeyW')).normalize().multiplyScalar(dt*1.9)
  const trim=new V(down('ArrowRight')-down('ArrowLeft'),0,down('ArrowDown')-down('ArrowUp')).normalize().multiplyScalar(dt*1.18)
  if(phase==='clean')aim.add(walk).add(trim).clamp(new V(-1.52,0,-1.26),new V(1.52,0,1.26))
  const offset=phase==='tamp'?.96:phase==='pour'?1.04:1.28
  const goal=aim.clone().sub(new V(offset,0,phase==='tamp'?.32:.34))
  const diff=goal.sub(foot).clampLength(0,dt*6.5)
  foot.add(diff);pose(hero,foot,0,diff.length()/dt)
  const firing=pointer||down('Space')
  if(phase==='tamp'){
   if(cool<=0&&!current().loose())nextPocket()
   return
  }
  if(phase==='pour'){
   if(charging){
    chargeTime+=dt
    if(clock>soundAt){beep(200+charge()*620,.11,.046);soundAt=clock+.085}
   }
   return
  }
  if(firing&&clock>soundAt){beep(490+60*Math.sin(clock*22),.14,.058);soundAt=clock+.078}
  dirty=0
  for(const d of debris){
   if(d.progress>=1)continue
   if(d.progress>=.48||(firing&&Math.hypot(d.x-aim.x,d.z-aim.z)<(garage.has("blower")?.76:.57)))d.progress=Math.min(1,d.progress+dt*(garage.has("blower")?6.9:4.6))
   if(d.progress<1)dirty++
  }
  if(!dirty){enter('pour');sfx('patch_clean');flash=.48;message='CLEAN!';beep(980,.32)}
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
  age+=dt;hitAge+=dt;clock+=dt;cool-=dt;flash-=dt
  const state=getState()
  if(state.winter!==lastWinter){cuts.cut(scene);dress();lastWinter=state.winter}
  if(!locked()){
   if(!ticket)sos.update(dt,player.position,state.winter,cuts.refresh)
   const p=player.position,f=new V(0,0,-1).applyQuaternion(player.quaternion)
   const inside=Math.abs(p.x-bay.position.x)+3.4*Math.abs(f.x)+1.6*Math.abs(f.z)<5.5&&
    Math.abs(p.z-bay.position.z)+3.4*Math.abs(f.z)+1.6*Math.abs(f.x)<2.5&&f.x>.95
   rest=inside&&state.contact===4&&new V().copy(chassis.linvel()).length()<.085&&
     new V().copy(chassis.angvel()).length()<.06&&!state.busy?rest+dt:0
   return false
  }
  if(phase==='exit'){
   const frame=age*(quick?1.48:1.12)
   entry.animate(frame,start,hero,sidekick,foot,lookout,pose)
   if(frame>=3){entry.end();enter('clean')}
  }else if(phase==='return'){
   const t=age/1.65
   path(hero,1-t,start.clone().add(new V(.7,0,-2.24)),safe)
   path(sidekick,1-t,mateSpot,lookout)
   if(t>=1){enter('drive');chassis.wakeUp();rest=0;dispatch();scatter()}
  }else if(moving())work(dt)
  else if(phase==='clear'){
   pose(hero,foot.clone().lerp(safe,smoothstep(age,0,1.5)),-1,1)
   if(age>1.5)enter('ride')
  }else if(phase==='ride'){
   ride.step(dt,(x,z)=>{
    const height=field.sample(x,z)
    if(Math.abs(height)>Math.abs(wheelPeak))wheelPeak=height
    return height
   })
   if(!hitBump&&Math.abs(wheelPeak)>.052){
    hitBump=true;flash=.52;message='KA-THUNK!';sfx('pothole_hit')
   }
   if(ride.distance>15)enter('report')
  }
  return true
 }
 function draw(){
  touchUI()
  delivery.hidden=phase!=='pour'||supplies.asphalt>=loads.reduce((sum,l)=>sum+l.need(),0)||time<=10
  const stock=Math.ceil(supplies.asphalt)
  const request=ticket?sos.describe(ticket):undefined
  const name=request?request.name+' · '+request.goal:sites[index].name.toUpperCase()
  const depth=Math.round(field.maxDepth*100)
  const respect=route.respect
  const active=moving(),on=locked()
  document.body.classList.toggle('working',on)
  bay.visible=!on;paint.color.setHex(rest>.32?0x82ff83:0xffc536)
  for(const [i,g] of cast.entries()){
   shadows[i].visible=g.visible=on
   shadows[i].position.copy(g.position).setY(.055+field.sample(g.position.x,g.position.z))
  }
  const frame=age*(quick?1.48:1.12)
  entry.show(frame,start,phase==='exit',cast,on&&phase!=='return')
  for(const [i,g] of cast.entries())shadows[i].visible=g.visible
  const contact=field.sample(aim.x,aim.z)
  const punch=hitAge<.32?1-hitAge/.32:0
  impact.visible=punch>0&&phase==='tamp'
  impact.material.color.setHex(perfectHit?0xeaff50:0xff9423)
  impact.material.opacity=punch;impact.scale.setScalar(.48+.38*(1-punch))
  cursor.scale.setScalar(phase==='tamp'?1.25-beat()*.25:1)
  field.guides=active&&phase!=='clean'
  markers.forEach((m,i)=>{
   const l=loads[i]
   m.visible=!!l&&i!==selected&&(phase==='pour'&&(l.high()||l.need()>.01)||phase==='tamp'&&l.loose())
   if(!m.visible)return
   m.position.set(l.x,.085,l.z);m.material.color.setHex(l.high()?0xff6328:0xffd446)
  })

  cursor.visible=active;cursor.position.copy(aim).setY(contact+.045)
  cursor.material.color.setHex((phase==='tamp'&&beat()>.73||phase==='pour'&&charging&&Math.abs(charge()-current().target())<=tolerance())?0xeaff54:0x5bfce5)
  fan.visible=phase==='clean';hopper.visible=phase==='pour';stamp.visible=phase==='tamp'
  const hand=hero.position.clone().add(new V(.37,.81,.34)),target=aim.clone().setY(contact)
  fan.position.copy(hand);fan.quaternion.setFromUnitVectors(new V(0,0,-1),target.clone().sub(hand).normalize())
  hopper.position.copy(hand).lerp(target,.49).setY(.73+contact)
  stamp.rotation.z=punch*.085
  stamp.position.copy(target).setY(contact+.02+(cool>0?.19*Math.sin(Math.PI*(1-cool/.36)):.18*(1-beat())))
  const firing=pointer||down('Space')
  particles.forEach((g,i)=>{
   g.visible=(hopper.visible&&clock<pourAt)||(stamp.visible&&flash>0)||(fan.visible&&!!firing)
   const a=i*2.4,k=(clock*3+i/13)%1
   if(stamp.visible)g.position.copy(target).add(new V(Math.cos(a)*(.7-flash),flash*Math.random(),Math.sin(a)*(.7-flash)))
   else g.position.copy(fan.visible?hand:hopper.position).lerp(fan.visible?target:pourSpot,fan.visible?.64+k*.55:k)
    .add(new V(.13*Math.cos(a),.06,.12*Math.sin(a)))
   g.scale.setScalar(fan.visible?.34:.56)
  })
  for(const d of debris){
   d.mesh.visible=(phase==='exit'||phase==='clean'||(!on&&!route.results[index]))&&d.progress<1&&(!(!getState().winter&&d.type===2))
   const k=smoothstep(d.progress,.45,1),x=d.x+1.9*k,z=d.z*(1+k)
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
   const portrait=cam.aspect<1
   const slope=.32,vert=cam.aspect<1?53:40
   // Size the view from the actual rim, with extra room for tool and thumb.
   const halfWidth=field.halfWidth
   const halfDepth=field.halfDepth
   const height=Math.max(2.68,halfDepth*3.05,(halfWidth+.31)*2.08/cam.aspect)
   const back=height/(2*Math.tan(vert*Math.PI/360))
   const eye=new V(0,Math.cos(slope)*back,Math.sin(slope)*back)
   const look=new V(0,0,-.025)
   const chase=cam.quaternion.clone(),baseFov=cam.fov
   cam.fov=vert
   if(phase==='exit')entry.frame(frame,start,hero,cam,eye,look)
   if(phase==='tamp'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    eye.y-=punch*.105;eye.x+=punch*.035*Math.sin(hitAge*62)
   }
   const street=phase==='clear'?smoothstep(age,0,1.5):phase==='ride'||phase==='report'||phase==='return'?1:0
   eye.lerp(new V(-1.28,1.27,5.1).multiplyScalar(portrait?1.74:1),street)
   look.lerp(new V(0,.47,-.35),street)
   cam.fov=T.MathUtils.lerp(cam.fov,portrait?65:50,street)
   const blend=phase==='return'?1-smoothstep(age,.27,1.65):1
   cam.position.lerp(eye.add(site.position),blend);cam.lookAt(look.add(site.position));cam.quaternion.slerp(chase,1-blend)
   cam.fov=T.MathUtils.lerp(baseFov,cam.fov,blend);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  }
  const p=player.position,distance=Math.round(Math.hypot(p.x-bay.position.x,p.z-bay.position.z))
  const vx=chassis.linvel().x
  const slow=vx>2 && p.x<bay.position.x && bay.position.x-p.x<vx*vx/28+vx*.21 && Math.abs(p.z-bay.position.z)<1.5
  const guidance=rest>.32?(touch?'START': 'E')+(route.results[index]?'　Retry repair':'　Send crew'):
    slow?(touch?'BRAKE NOW':'SPACE　Brake now'):distance<=3?(touch?'Hold BRAKE':'Hold SPACE')+'　Stop in bay':
    p.x>bay.position.x+3 && distance<19?'Reverse into bay　 •　 '+distance+' m':'Park eastbound　 •　 '+distance+' m'
  const reason=score.coverage<80?'“There’s still a hole!”':score.flatness<63?'“My coffee’s on the roof!”':score.compaction<75?'“That gravel’s coming loose.”':time<=0?'“The bus already left!”':'“Merci! Smooth all the way.”'
  const packedNow=phase==='tamp'?field.score(time).compaction:0
  const l=current()
  const remaining=phase==='tamp'?loads.filter(l=>l.loose()).length:0
  const help=phase==='clean'?`Sweep debris · ${dirty} left`:phase==='pour'?
   l?.high()?'Bump! Skim or tamp it in':`Hold · release on green · ${Math.ceil(l?.need()||0)} L`:
   remaining?`Hit on green · ${remaining} left`:phase==='tamp'&&missing()?'Gaps left · Switch to fill':'Packed! Press finish'
  const title=phase==='clean'?'01  BLOWER':phase==='pour'?'02  LOAD '+(selected+1)+' / '+loads.length:'03  TAMPER'
  const bar=(low:number,high:number)=>`<div class="loadbar"><b style="left:${low*100}%;width:${(high-low)*100}%"></b><i style="left:var(--needle)"></i></div>`
  const gauge=phase==='pour'&&!l.high()?bar(l.target()-tolerance(),l.target()+tolerance()):phase==='tamp'&&remaining?bar(.73,1):''
  if(gauge)ui.style.setProperty('--needle',100*(phase==='pour'?charge():beat())+'%')
  const meter=phase==='clean'?Math.round((1-dirty/(getState().winter?30:20))*100):phase==='pour'?field.level:packedNow
  const wheelCm=Math.round(wheelPeak*100)
  const result=wheelCm>3?'Bump +'+wheelCm+' cm':wheelCm< -3?'Dip '+wheelCm+' cm':'Smooth wheel path'
  const html=phase==='exit'&&frame<2.8?`<div class="burst">${entry.caption(frame)}</div>`:!on?distance>11||touch?'':`<aside>${name}　 /　 ♥ ${respect}<strong>${guidance}</strong></aside>`:
  active?`<aside>${title} · ${request?request.goal:depth+' cm'}<span class="stock${stock<200?' low':''}"> ${stock} L mix</span><strong>${phase==='pour'&&!stock?(time>10?'Empty · Refill':'Empty · Tamp now'):help}</strong>${gauge}</aside>
  <div id="progress"><span style="width:${meter}%"></span>${phase==='clean'?'CLEAR':phase==='pour'?'LEVEL':'PACKED'}　${meter}%</div>
  <time style="color:${time<12?'#ff8357':'#ebff61'}">${Math.ceil(time)} s</time>
  <article>${phase==='clean'?'WASD or mouse · Hold click or Space to blow':phase==='pour'?'Hold Space or click · Release on green　 /　 X　Skim　 /　 Q　Tamp':'Tap Space or click on green　 /　 Q　Top up　 /　 Enter　Finish'}</article>${flash>0?'<em>'+message+'</em>':''}`:
  phase==='report'?`<aside>${medal}　+${reward} REP　♥ ${respect} (${delta>=0?'+':''}${delta})<strong>${ticket?verdict:reason}</strong>Coverage ${score.coverage}%　 Flatness ${score.flatness}%<br>Compaction ${score.compaction}%　 Time left ${score.time} s<br>${result}　 ·　 Best streak ×${best}${medal==='GOLD'&&best>=loads.length?' ★':''}<br>Recovered ${Math.round(skimmed*.8)} L</aside><article>ENTER　Next job　 /　 R　Retry</article>`:
  `<aside>${name}<strong>${phase==='exit'?`${depth} cm deep · ~${Math.ceil(field.required)} L of mix`:phase==='return'?'Back to the truck':'Road test　 /　 Clémentine'}</strong></aside>${phase==='ride'&&flash>0?'<em>'+message+'</em>':''}`
  if(lastUI!==html){ui.innerHTML=html;lastUI=html}
 }
 if(new URLSearchParams(location.search).has('check'))Object.assign(window,{job:{get field(){return field},fields,Ride,debrisPoint:()=>{const d=debris.find(d=>d.progress<1);if(!d)return null;const p=d.mesh.getWorldPosition(new V()).project(cam);return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]},state:()=>({charge:charge(),target:current()?.target(),selected,count:loads.length,high:current()?.high(),pending:loads.filter(l=>l.loose()).length,index,turn:route.turn,phase,time,rest,dirty,chain,best,medal,wheelPeak,aim:aim.toArray(),ready:reach(),score,delta,respect:route.respect,beat:beat(),y:ride.y,roll:ride.roll,pitch:ride.pitch})}})
 function capture(canvas:HTMLCanvasElement){
  comic.capture(canvas,phase==='exit'?age*(quick?1.48:1.12):-1)
 }
 return {capture,sos,sideFinished(){const done=sideDone;sideDone=false;return done},acceptHelp(){ticket=sos.near();sidePaid=0;solved=false;verdict="";rest=0;locate()},cast,site,bayMesh:bay,key,tick,draw,locked,bay:bay.position,turn:()=>route.turn,
  shortcut:()=>{scripted=true},
  modifyRespect:(delta:number)=>{route.respect=clamp(route.respect+delta,0,100);save()},
  height:(x:number,z:number)=>{
   const i=sites.findIndex(p=>Math.abs(x-p.x)<1.6&&Math.abs(z-p.z)<1.6)
   if(i>=0)return fields[i].sample(x-sites[i].x,z-sites[i].z)
   const found=sos.tickets.find(t=>Math.abs(x-t.x)<1.6&&Math.abs(z-t.z)<1.6)
   return found?found.patch.sample(x-found.x,z-found.z):0
  },
  target:()=>({name:sites[index].name,litres:Math.ceil(field.required),depth:Math.round(field.maxDepth*100)}),
  blur:clearKeys,ready:()=>rest>.32,phase:()=>phase}
}
