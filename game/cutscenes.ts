import {opening} from './opening'
import * as T from 'three'
import {coffee,receipt,saucer,transit} from './cinemaProps'
import {chapters} from './storyboard'
import {sfx} from './music'
import './cinema.css'

const V=T.Vector3,pi=Math.PI,{smoothstep}=T.MathUtils
const shots=3,duration=3.1
export function createCinema(scene:T.Scene,cast:T.Group[],vehicle:()=>T.Group,hide:T.Object3D[],title:(turn:number)=>string){
 const set=new T.Group(),cam=new T.PerspectiveCamera(37,1,.045,400)
 const root=document.createElement('section')
 root.id='cinema';root.hidden=true;root.setAttribute('aria-label','Story scene')
 root.innerHTML=`<div class="filmhead"><b></b><button id="skipMovie">Skip ❯❯</button></div>
  <div class="filmline" aria-live="polite"><strong></strong><span lang="fr-CA"></span><small></small></div>
  <div class="frames"><i></i><i></i><i></i></div><div class="record">● EN DIRECT</div><div class="impact"></div>`
 document.body.append(root)
 const find=(selector:string)=>root.querySelector<HTMLElement>(selector)!
 const skip=find('button'),progress=root.querySelectorAll('i'),punch=find('.impact')
 const still=matchMedia('(prefers-reduced-motion: reduce)')
 set.position.set(-76,0,3.6)
 const {bus,body,wheels}=transit(),{cup,lid}=coffee(),ufo=saucer(),pink=receipt(false),yellow=receipt(true)
 const hubs:{wheel:T.Object3D,bind:T.Quaternion}[]=[]
 const truck=new T.Group(),actors=new T.Group()
 const shadows=[bus,truck,ufo,...cast].map((_,i)=>{
  const s=new T.Mesh(new T.CircleGeometry(1,44),new T.MeshBasicMaterial({transparent:true,opacity:.42,color:0x0b1223,depthWrite:false}))
  s.rotation.x=-pi/2
  const [w,h]=[[4.54,1.54],[3.55,1.53],[2.1,2.1],[.45,.38],[.45,.38]][i]
  s.scale.set(w,h,1);return s
 })
 const flakes=new T.BufferGeometry(),points=new Float32Array(240*3)
 for(let i=0;i<240;i++)points.set([12*Math.sin(827*i),i%13,7*Math.cos(743*i)],i*3)
 flakes.setAttribute('position',new T.BufferAttribute(points,3))
 const snow=new T.Points(flakes,new T.PointsMaterial({color:0xffffff,size:.079}))
 const key=new T.PointLight(0xfff6ec,24,9);key.position.set(2,3.3,3)
 set.add(bus,truck,actors,cup,lid,ufo,pink.g,yellow.g,snow,...shadows,key)
 truck.rotation.y=-pi/2
 const fly=opening(scene,set,truck)
 let intro=false
 const wordmark=document.createElement('img')
 wordmark.src=new URL('./title/logo.svg',import.meta.url).href
 wordmark.className='opening-logo';wordmark.alt='Pothole Montréal'
 root.append(wordmark)
 let finish:(()=>void)|undefined,chapter=0,frame=0,age=0,cued=false
 let previous:boolean[]=[]
 const active=()=>!!finish
 const finale=chapters.length-1
 function end(){
  if(!finish)return
  const done=finish;finish=undefined
  if(intro)fly.end()
  root.classList.remove('opening')
  scene.remove(set);hide.forEach((o,i)=>o.visible=previous[i])
  root.hidden=true;document.body.classList.remove('cinema')
  actors.clear();truck.clear();hubs.length=0
  done()
 }
 function cut(){
  const [shot,who,line,translation]=chapters[chapter][frame]
  find('strong').textContent=who;find('span').textContent=line;find('small').textContent=translation
  find('.record').hidden=shot!=='phone'
  punch.hidden=true;cued=false
  const cue=({truck:'pickup_start',phone:'door',crew:'patch_clean',fall:'boost',landing:'suspension',ice:'skid',clear:'search_clear'} as Record<string,string>)[shot]
  if(cue)sfx(cue)
 }
 function start(turn:number,done:()=>void,flyover=false){
  if(active())return
  intro=flyover;set.position.z=intro?-3.5:3.6
  root.classList.toggle('opening',intro)
  cam.far=400;cam.near=.045
  chapter=turn&&turn%finale===0?finale:turn%finale
  finish=done;frame=age=0
  previous=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false)
  const model=vehicle().clone();model.visible=true;truck.add(model)
  model.traverse(wheel=>{if(/^Wheel_(FL|FR|RL|RR)$/.test(wheel.name))hubs.push({wheel,bind:wheel.quaternion.clone()})})
  for(const actor of cast)actors.add(actor.clone())
  scene.add(set)
  find('b').textContent=chapter===finale?'FIN  /  Dossier fermé':String(chapter+1).padStart(2,'0')+'  /  '+title(chapter)
  document.body.classList.add('cinema');root.hidden=false;skip.focus({preventScroll:true})
  if(intro){fly.start();punch.hidden=true;wordmark.style.opacity='0'}
  else cut()
 }
 function play(turn:number,done:()=>void){
  const key='pothole.film.v1'
  try{if(localStorage.getItem(key)===String(turn)){done();return}}catch{}
  start(turn,()=>{
   try{localStorage.setItem(key,String(turn))}catch{}
   done()
  })
 }
 skip.onclick=end
 window.addEventListener('keydown',e=>{
  if(!active()||e.metaKey||e.ctrlKey||e.altKey)return
  e.stopImmediatePropagation()
  if(['Space','Escape','Enter'].includes(e.code)){e.preventDefault();if(!e.repeat)end()}
 },true)
 function advance(dt:number){
  if(!active()||document.hidden)return
  age+=dt
  if(age>=duration){
   age-=duration
   if(++frame===shots){end();return}
   if(!intro)cut()
  }
 }
 function render(){
  const [shot]=chapters[chapter][frame],reduced=still.matches
  const t=reduced?.56:age/duration,e=smoothstep(t,0,1)
  const wide=innerWidth/innerHeight
  cam.aspect=wide;cam.fov=37;cam.updateProjectionMatrix()
  function view(x:number,y:number,z:number,tx:number,ty:number,tz:number,roll=0){
   const target=new V(tx,ty,tz).add(set.position)
   cam.position.set(x,y,z).add(set.position).sub(target).multiplyScalar(Math.max(1,Math.pow(1.43/wide,.75))).add(target)
   cam.lookAt(target);cam.rotateZ(reduced?0:roll);cam.updateMatrixWorld()
  }
  progress.forEach((p,i)=>p.style.setProperty('--fill',(i<frame?100:i>frame?0:100*age/duration)+'%'))
  for(const o of set.children)o.visible=false
  if(intro){
   const time=duration*frame+age
   fly.render(reduced?[.93,4.55,9.1][frame]:time,cam,reduced)
   ground(truck,1)
   punch.hidden=reduced||time<1.28||time>2.38;punch.textContent='TBNK !\nCallisse !'
   wordmark.style.opacity=String(smoothstep(time,7.76,8.29))
   return cam
  }
  key.visible=true
  function ground(o:T.Object3D,i:number){
   const s=shadows[i];s.visible=true;s.position.copy(o.position);s.position.y=.032
  }
  const word=({cup:'SPLASH!',impact:'KADONK!',slip:'TAC!',double:'TAC!',landing:'BOUM!'} as Record<string,string>)[shot]
  const beat=shot==='impact'?.53:.34
  if(word&&age>=duration*beat&&!cued){
   cued=true;sfx(shot==='slip'||shot==='double'?'tamper_hit':'pothole_hit')
   punch.textContent=word
  }
  punch.hidden=!cued||age>duration*(beat+.32)
  if(shot==='bus'||shot==='impact'||shot==='clear'||shot==='phone'||shot==='ice'){
   const bump=shot==='impact'?Math.exp(-((t-.55)**2)*210):0
   const x=-8+11*e
   bus.visible=true;bus.position.x=x;ground(bus,0)
   body.position.y=.33*bump;body.rotation.z=.11*bump
   for(const wheel of wheels)wheel.rotation.z=-x/.537
   snow.visible=shot==='ice';snow.position.y=-5*t
   if(shot==='impact'||shot==='ice')view(x+4.2,.61,4.9,x+1.9,.99,0,-.063)
   else if(shot==='phone')view(3,2.1,10,x,1.46,0,.025)
   else view(x+9-e,1.25+e*.7,8.2,x+.65,1.38,0,-.035)
  }else if(shot==='cup'){
   cup.visible=lid.visible=true
   cup.position.set(.54*t-.3,1.22+1.1*4*t*(1-t),0)
   cup.rotation.z=-1.5*e+.12
   lid.position.copy(cup.position).add(new V(.35*e,.38+e*.4,-.18*e))
   lid.rotation.z=e*5
   view(.42,2.55,2.47,.03,cup.position.y+.04,0,.08)
  }else if(shot==='double'||shot==='slip'){
   const pair=shot==='double',spread=pair?smoothstep(t,.03,.32):0
   for(const [i,slip] of [pink,yellow].entries()){
    slip.g.visible=!i||pair
    slip.g.position.set((i?1:-1)*spread*.64,1.96+i*.08,i?-.18:0)
    slip.g.rotation.z=(i?-.16:.085)+.085*e
    slip.stamp.visible=t>.34;slip.stamp.position.set(.13,-.12,.01)
    slip.stamp.scale.setScalar(1+1.48*(1-smoothstep(t,.34,.42)))
   }
   view(.25-e*.36,2.01,pair?(wide<.85?4.9:3.84):2.88,0,1.92,0)
  }else if(shot==='fall'||shot==='landing'){
   const fall=shot==='fall'
   ufo.visible=true
   ufo.position.set(fall?9*(1-e):0,fall?2+16*(1-e):.53+.7*Math.exp(-t*7)*Math.abs(Math.sin(t*14)),0)
   ufo.rotation.set(fall?.35:.04,7*e,fall?-.38:.12*(1-e))
   ground(ufo,2)
   view(3,fall?.3:1.4,7,ufo.position.x,ufo.position.y+.1,0,-.08)
  }else{
   truck.visible=true
   const moving=shot==='truck'
   truck.position.set(moving?-5+5*e:-1.4,.035,-2.5)
   for(const {wheel,bind} of hubs)wheel.quaternion.copy(bind).multiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),moving?10*e:0))
   ground(truck,1)
   if(moving)view(truck.position.x+6.5,1.23,3.3,truck.position.x+.65,.92,-2.5,-.035)
   else{
    actors.visible=true
    actors.children.forEach((actor,i)=>{
     actor.visible=true
     actor.position.set(i?.77:-.69,.04+.06*Math.abs(Math.sin(9*t))*(1-e),1.72*e+.16)
     actor.rotation.y=(i?-.53:.51)+.18*Math.sin(4*t)
     for(const part of actor.children){
      const swing=(part.name.endsWith('R')?1:-1)*Math.sin(10*t)*(1-e)
      if(part.name.includes('Leg'))part.rotation.x=.37*swing
      if(part.name.includes('Sleeve'))part.rotation.x=.59-.32*swing-(i===Number(shot==='inès')?.65*e:0)
     }
     ground(actor,i+3)
    })
    const z=1.72*e+.16,close=shot!=='crew',s=shot==='inès'?1:-1
    if(close)view(-s*.89,1.6,z+2.03,s*.71,1.36,z,s*.044)
    else view(1.8-e,1.07,z+4.18-e*.39,0,1.02,z,-.035)
   }
  }
  return cam
 }
 return {play,start,active,advance,render,origin:set.position}
}
