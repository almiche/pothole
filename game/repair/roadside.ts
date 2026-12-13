import * as T from 'three'
import {guidance} from './guidance'
import {Patch} from './surface'

const calls=[
 ['Nadia','Ostie, ma suspension!','flatness',72,'Smooth ride'],
 ['Malik','Mon pneu est fini!','coverage',90,'Save the tyres'],
 ['Ginette','Ça brasse en tabarnak!','compaction',82,'Pack it solid'],
 ['Olivier','J’vas manquer mon shift!','time',15,'Beat the clock'],
 ['Camille','Pas encore ma livraison!','flatness',78,'Fragile cargo'],
 ['Luis','Les roues calent encore!','coverage',86,'Fill every gap'],
 ['Johanne','Ça lâche à chaque pluie!','compaction',85,'Rainproof'],
 ['Luc','Mon entrevue, c’est là!','time',20,'Express fix']
] as const
// Evidence from City Hall leads to a witness and a distinct repair challenge.
const cases=[
 ['Jo','Deux factures, un trou. Couvre ça avant son retour !','coverage',97,'Quota · Double billing','Quota’s second invoice was cancelled.'],
 ['Inès','La caméra roule ! Fais passer ce char sans un saut.','flatness',95,'Flash · Kill the blooper','One smooth take. Flash lost her sponsor.'],
 ['Sam','Le Baron revient avec son sel. Tape ça ben dur !','compaction',96,'Baron · Seal the salt run','The salt shipment went back unopened.'],
 ['Léa','Vite ! Faut finir avant le vote du conseil.','time',45,'Signataire · Beat the vote','Council froze the emergency contract.']
] as const
// Independent stretches leave the crew space for the pull-in and the road test.
// Each record reserves 13 m behind and 10 m ahead of the hole.
const stretches=[
 [[58,91,6],[152,207,6]],
 [[-87,-43,91],[37,83,91]],
 [[-82,-32,-176],[150,199,-176]],
 [[-88,-65,-87],[156,207,-87]]
]
type Cast=(n:number,winter:boolean)=>T.Group
export function roadside(scene:T.Scene,driver:Cast){
 const root=new T.Group();scene.add(root)
 const guide=guidance(root)
 let serial=0,winter=false
 function pick(slot:number,other=-1){
  const which=other<0?Math.floor(Math.random()*2):1-other
  const [a,b,z]=stretches[slot][which]
  const x=Math.round(a+Math.random()*(b-a))
  return {which,x,z}
 }
 const tickets=stretches.map((_,slot)=>{
  const p=pick(slot)
  const seed=Math.floor(Math.random()*2147483647)
  const patch=new Patch(seed,seed%4)
  patch.mesh.position.set(p.x,.007,p.z);scene.add(patch.mesh)
  const group=new T.Group();root.add(group)
  group.position.set(p.x,0,p.z)
  return {...p,patch,slot,group,marker:guide.beacon(),serial:++serial,renew:0,call:slot,lead:-1}
 })
 function dress(t:typeof tickets[number]){
  const car=driver(t.call,winter)
  t.group.clear();t.group.add(car,t.marker)
 }
 const offset=Math.floor(Math.random()*calls.length)
 for(const t of tickets){t.call=(t.slot+offset)%calls.length;dress(t)}
 const storage='pothole.leads.v1'
 function saveLeads(){
  try{localStorage.setItem(storage,JSON.stringify(tickets.filter(t=>t.lead>=0).sort((a,b)=>a.serial-b.serial).map(t=>t.lead)))}catch{}
 }
 function expose(chapter:number){
  const t=tickets[chapter]
  t.lead=chapter;t.serial=++serial
  saveLeads()
 }
 try{
  const leads=JSON.parse(localStorage.getItem(storage)||'[]')
  if(Array.isArray(leads))for(const i of leads)if(Number.isInteger(i)&&cases[i])expose(i)
 }catch{}
 function closeCase(t:typeof tickets[number]){
  t.lead=-1;saveLeads()
 }
 const notice=document.createElement('button')
 notice.id='incident';notice.hidden=true
 notice.innerHTML='<span>➤</span><div><strong></strong><small></small></div>'
 document.body.append(notice)
 const prompt=document.createElement('dialog')
 prompt.id='roadsideOffer'
 prompt.setAttribute('aria-labelledby','offerTitle')
 prompt.setAttribute('aria-describedby','offerLine offerGoal')
 prompt.innerHTML=`<div id="offerGoal"></div><h2 id="offerTitle"></h2>
  <div lang="fr-CA" id="offerLine"></div>
  <footer><button autofocus id="fixHere">Start repair</button><button id="driveOn">Keep driving</button></footer>`
 document.body.append(prompt)
 const start=prompt.querySelector<HTMLButtonElement>('#fixHere')!
 const skip=prompt.querySelector<HTMLButtonElement>('#driveOn')!
 skip.onclick=()=>prompt.close()
 let near:typeof tickets[number]|undefined
 let offered=0
 function offer(p:T.Vector3){
  if(!near||offered===near.serial||prompt.open||p.y>1.25)return false
  const beacon=near.marker.position
  if(Math.hypot(p.x-near.x-beacon.x,p.z-near.z-beacon.z)>8)return false
  offered=near.serial
  const {name,line,title,goal,ending}=describe(near)
  prompt.querySelector('#offerGoal')!.textContent=(ending?'LEAD  /  ':'SOS  /  ')+title+(ending?'  ·  Silver + ':'  ·  ')+goal
  prompt.querySelector('#offerTitle')!.textContent='Help '+name+' fix this pothole?'
  prompt.querySelector('#offerLine')!.textContent='“'+line+'”'
  prompt.showModal()
  return true
 }
 function describe(t:typeof tickets[number]){
  const [name,line,stat,min,title]=cases[t.lead]??calls[t.call]
  return {name,line,stat,min,title,ending:cases[t.lead]?.[5],goal:stat==='time'?min+'s left':stat+' ≥ '+min+'%'}
 }
 function update(dt:number,p:T.Vector3,cold:boolean,refresh:()=>void){
  if(winter!==cold){winter=cold;tickets.forEach(dress)}
  near=undefined
  let best=16
  for(const t of tickets){
   const dist=Math.hypot(p.x-t.x,p.z-t.z)
   if(t.renew){
    t.renew=Math.max(.01,t.renew-dt)
    if(t.renew<=.01&&dist>32){
     const previous=t.call
     const used=tickets.map(r=>r.call)
     do{t.call=(t.call+1)%calls.length}while(used.includes(t.call)||previous===t.call)
     Object.assign(t,pick(t.slot,t.which))
     t.group.position.set(t.x,0,t.z);t.patch.mesh.position.set(t.x,.007,t.z)
     t.patch.reshape(Math.floor(Math.random()*2147483647),t.call%4)
     dress(t);t.serial=++serial;t.renew=0;refresh()
    }
    continue
   }
   if(dist<best){best=dist;near=t}
  }
  if(!near)offered=0
 }
 function draw(p:T.Vector3,front:T.Vector3,right:T.Vector3,time:number,hidden:boolean,rush:boolean){
  const latest=near||tickets.filter(t=>!t.renew).sort((a,b)=>Number(b.lead>=0)-Number(a.lead>=0)||b.serial-a.serial)[0]
  notice.hidden=hidden||!latest
  for(const t of tickets){
   t.group.visible=!t.renew&&t.group.position.distanceToSquared(p)<11664
   t.marker.visible=!hidden
   if(t.group.visible)t.group.children[0].getObjectByName('hazards')!.visible=time%1<.52
  }
  const path=guide.route(p,front,notice.hidden||near?undefined:latest.group.position,time)
  if(notice.hidden)return
  const dir=path?.direction??latest.group.position.clone().sub(p)
  const angle=Math.atan2(dir.dot(right),dir.dot(front))
  notice.querySelector('span')!.style.transform='rotate('+(angle-Math.PI/2)+'rad)'
  notice.disabled=!near
  const {name,line,goal,title}=describe(latest)
  notice.querySelector('strong')!.textContent=near?name+' · '+line:(latest.lead>=0?'LEAD':rush?'RUSH HOUR':'SOS')+' · '+name+' · '+Math.round(path?.distance??dir.length())+' m'
  notice.querySelector('small')!.textContent=near?'Start repair · '+goal:title
 }
 return {expose,closeCase,root,tickets,update,draw,notice,near:()=>near,describe,offer,prompt,start}
}
