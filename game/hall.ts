import * as T from 'three'
import {site,paint,V,pi} from './architecture'
import {sfx} from './music'
import './hall.css'

// Each arrest uncovers another link in the municipal paving racket.
const orders=[
 ['M. Quota','Le contremaître','Trois trous avant midi. On a un quota !','Three new holes. The foreman bills the city for fixing each one.','Jo kept both invoices. Same hole, two payments.'],
 ['Mme Flash','La productrice','Fais sauter le char. Ça prend des clics !','Her sponsor pays for every car that bounces on camera.','Inès got the raw footage. The “accidents” were staged.'],
 ['Baron du sel','Le fournisseur','Plus creux ! Ça prend de la place pour mon sel.','The Baron gets paid by the tonne. Deep holes mean bigger orders.','One shipping slip links the salt depot to Quota.'],
 ['La Signataire','Bureau des contrats','Vous avez rien vu. Signez icitte.','She orders three fresh holes to justify an emergency contract.','Jo leaked the order. The next crew can refuse it.']
] as const

export function cityHall(driver:()=>T.Group,crew:T.Group[],police:(cold:boolean)=>T.Group,done:(mercy:number,chapter:number)=>void){
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(47,1,.08,190)
 stage.background=new T.Color(0x7ea3c0);stage.fog=new T.FogExp2(0xb3cadb,.012)
 const sun=new T.DirectionalLight(0xffe1bd,2.1)
 sun.position.set(-6,12,7);stage.add(sun,new T.HemisphereLight(0xe6f7ff,0xc2afbf,1.68))
 const {box,ball,line,panel,finish}=site(stage,'Hôtel de ville',0,0)
 const stone=0xbba797,clay=0x89786c,roof=0x307373,ink=0x182d40,gold=0xfeb749
 box(0,-.56,-20,100,.78,36.8,0x8e8881)
 box(0,-.56,20,100,.78,36.8,0x43444c)
 for(const s of [-1,1])box(s*20,-.56,0,30.4,.78,3.2,0x43444c)
 box(0,-.46,-6,58,.92,4,0xb2aca2)
 box(0,6.2,-17,51,13,12,stone)
 for(const side of [-1,0,1]){
  const x=side*20
  box(x,7,-12,9,14,6,0xcbbba9)
  for(let i=0;i<10;i++)box(x,14+i*.45,-12,10-i*.45,.47,7.7-i*.34,roof)
  if(side)for(let j=-1;j<=1;j++)for(let h=0;h<3;h++)box(x+2.5*j,h*4+2.2,-8.91,1.45,2.76,.24,ink)
 }
 for(let j=1;j<6;j++)for(const s of [-1,1]){
  const x=s*(3.56+j*2.21)
  for(let k=0;k<3;k++){
   const y=k*4+2.17
   box(x,y,-10.91,1.68,2.95,.28,clay)
   box(x,y,-10.72,1.32,2.6,.14,j%3===0?gold:ink)
   box(x,y,-10.62,.09,2.6,.095,stone)
   box(x,y+.35,-10.62,1.32,.112,.095,stone)
  }
  box(x,13.74,-16,2.3,2.92,9,roof)
 }
 for(const x of [-3,0,3]){
  box(x,2,-8.86,2.13,3.7,.31,ink);ball(x,3.9,-8.86,2.13,2.13,.31,ink)
  for(const s of [-1,1])line([x+s*1.29,0,-8.58],[x+s*1.29,11,-8.58],.42,0xe7d8bd)
  box(x,8,-8.81,1.64,3.4,.19,ink)
 }
 for(let i=0;i<4;i++)box(0,.14*i,-6.9-i*.42,9.9,.29,.52,stone)
 box(0,5.7,-8.26,11,1.52,.59,ink)
 panel(paint(1024,128,c=>{
  c.fillStyle='#142338';c.fillRect(0,0,1024,128);c.fillStyle='#ffe3a4'
  c.font='bold 88px Georgia';c.textAlign='center';c.fillText('HÔTEL DE VILLE',512,94,974)
 }),0,5.7,-7.951,10.7,1.37)
 box(0,19,-12,5,5,5,stone)
 ball(0,21.5,-12,6,5.7,6,roof);line([0,23,-12],[0,27,-12],.16,ink)
 box(1.27,26.2,-12,2.5,1.4,.09,0xf24c43)
 for(let j=0;j<3;j++)box(j*3.2-3.2,-.82,0,3.2,.015,3.2,0x151a25)
 const frost=finish()
 const slabs=Array.from({length:3},(_,i)=>{
  const geo=new T.PlaneGeometry(3.2,3.2,38,38).rotateX(-pi/2)
  const colors=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3)
  geo.setAttribute('color',colors)
  const o=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}))
  o.position.x=(i-1)*3.2;stage.add(o)
  return o
 })
 const ring=new T.Mesh(new T.RingGeometry(.76,.83,48),new T.MeshBasicMaterial({color:gold}))
 ring.rotation.x=-pi/2;stage.add(ring)
 const hammer=new T.Group(),dark=new T.MeshStandardMaterial({color:ink}),yellow=new T.MeshStandardMaterial({color:gold})
 for(const [y,width,height,m] of [[.35,.115,.72,dark],[.87,.34,.65,yellow],[1.24,.48,.16,dark]] as const){
  const piece=new T.Mesh(new T.CylinderGeometry(width/2,width/2,height,20),m)
  piece.position.y=y;hammer.add(piece)
 }
 const handle=new T.Mesh(new T.BoxGeometry(.94,.078,.1),dark);handle.position.y=1.25;hammer.add(handle)
 stage.add(hammer)
 const cast=new T.Group();stage.add(cast)
 const ui=document.createElement('section')
 ui.id='duty';ui.hidden=true
 ui.innerHTML=`<div id="chargeSheet"></div><section><strong></strong><span></span><div id="dutyBar"><i></i><b></b></div><button></button></section>`
 document.body.append(ui)
 const find=(tag:string)=>ui.querySelector<HTMLElement>(tag)!
 const action=ui.querySelector('button')!
 let active=false,age=0,cuts=0,mercy=0,last=-1,chapter=0
 let pickup:T.Group,patrol:T.Group,actor:T.Group
 const size=[0,0,0]
 const point=()=>.5-.5*Math.cos(age*(3.45+chapter*.27+cuts*.3))
 const goal=()=>[.27,.7,.43][(chapter+cuts)%3]
 function start(cold:boolean){
  let count=0
  try{
   count=Number(localStorage.getItem('pothole.orders'))||0
   localStorage.setItem('pothole.orders',String(count+1))
  }catch{}
  chapter=Math.abs(Math.floor(count))%orders.length
  active=true;age=cuts=mercy=0;last=-1;size.fill(0)
  frost.visible=cold
  cast.clear();pickup=driver().clone();patrol=police(cold);actor=crew[0].clone()
  for(const o of [pickup,patrol,actor])o.visible=true
  actor.rotation.y=pi/2
  cast.add(pickup,patrol,actor)
  pickup.rotation.y=pi/2;patrol.rotation.y=-pi/2
  ui.hidden=false;document.body.classList.add('duty')
  sfx('patrol_warning');draw()
 }
 function hit(){
  if(!active||age<1.55||age-last<.46)return
  if(cuts===3){
   active=false;ui.hidden=true;document.body.classList.remove('duty')
   done(mercy,chapter);return
  }
  const neat=Math.abs(point()-goal())<.117
  if(neat)mercy++
  size[cuts++]=neat?.54:1
  last=age;sfx('pothole_hit')
 }
 action.onclick=hit
 window.addEventListener('keydown',e=>{
  if(!active)return
  e.stopImmediatePropagation()
  if(['Space','Enter','KeyE'].includes(e.code)){
   e.preventDefault();if(!e.repeat)hit()
  }
 },true)
 function draw(){
  const [name,role,quote,intent,evidence]=orders[chapter]
  const ready=age>=1.55,complete=cuts===3
  const t=T.MathUtils.smoothstep(age,.36,1.83)
  const slot=Math.min(cuts,2),x=(slot-1)*3.2
  const move=T.MathUtils.smoothstep(age-last,.13,.46)
  const target=cuts>0&&!complete?x-3.2*(1-move):x
  const kick=Math.max(0,1-(age-last)*5)
  const entry=1-T.MathUtils.smoothstep(age,0,1.28)
  patrol.position.set(5.85-17*entry,.04,-3.24)
  pickup.position.set(-6-17*entry,.04,-3.24)
  actor.position.set(target-.69,.03,-.28)
  hammer.position.set(target,.09+.048*Math.sin(age*40)-.23*kick,0)
  actor.visible=hammer.visible=ring.visible=!complete&&age>1.23
  ring.position.set(target,.026,0)
  for(const [i,m] of slabs.entries()){
   const g=m.geometry,{position:p,color:c}=g.attributes
   const amount=size[i]*(i===cuts-1?T.MathUtils.smoothstep(age-last,0,.22):1)
   if(m.userData.amount===amount)continue
   m.userData.amount=amount
   const tone=new T.Color()
   for(let j=0;j<p.count;j++){
    const a=p.getX(j),b=p.getZ(j),r=Math.hypot(a,b*1.2)+.07*Math.cos(a*12+b*7)+.063*Math.sin(b*14)
    const depth=amount*(1-T.MathUtils.smoothstep(r,.28,amount+.25))
    p.setY(j,-depth*.56)
    tone.setHex(depth>.23?0x171828:depth>.03?0x926d58:0x414755)
    c.setXYZ(j,tone.r,tone.g,tone.b)
   }
   p.needsUpdate=c.needsUpdate=true;g.computeVertexNormals()
  }
  const wide=innerWidth/innerHeight
  camera.aspect=wide;camera.fov=wide<1?65:49
  camera.position.set(complete?0:target*t,4.3+4.6*t-kick*.25,(wide<1?24:16)*(1-t)+(wide<1?5:4)*t)
  camera.lookAt(complete?0:target*t,6.6*(1-t),-7*(1-t)+.85*t);camera.updateProjectionMatrix()
  find('#chargeSheet').textContent='HÔTEL DE VILLE   /   '+role+'   ·   −3 ♥'
  find('strong').textContent=complete?'Copy secured   +'+mercy+' ♥':name+'  ·  '+quote
  find('span').textContent=complete?evidence:ready?'Hit green to leave a smaller hole and recover 1 ♥':intent
  find('#dutyBar').hidden=complete||!ready
  find('i').style.left=(goal()-.117)*100+'%'
  find('b').style.left=point()*100+'%'
  action.disabled=!ready||age-last<.46
  action.textContent=complete?'Depot  →  Follow the lead':ready?'BREAK  '+(cuts+1)+' / 3':'CAUGHT !'
  return camera
 }
 return {stage,start,draw,hit,active:()=>active,advance:(dt:number)=>{age+=dt},state:()=>({chapter,cuts,mercy,point:point(),goal:goal()})}
}
