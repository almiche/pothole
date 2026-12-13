import {sfx} from './music'

const parts=[
 ['eco','Truck','Éco kit',15,'25% less fuel while driving'],
 ['boost','Truck','Turbo II',25,'Boost lasts 2 s and recharges in 3 s'],
 ['blower','Crew','Cyclone',12,'Wider sweep and 50% faster clearing'],
 ['crew','Crew','Night shift',20,'10 extra seconds per repair'],
 ['rocket','Crew','Rocket tamper',38,'Faster strikes with stronger compaction'],
 ['flight','Truck','Air Montréal',60,'Boost launches the truck into a glide']
] as const
type Part=typeof parts[number][0]
const key='pothole.garage.v1'
export function createGarage(){
 let rep=0,total=0
 const owned=new Set<Part>()
 try{
  const s=JSON.parse(localStorage.getItem(key)||'null')
  if(s&&Number.isSafeInteger(s.rep)&&s.rep>=0&&Number.isSafeInteger(s.total)&&s.total>=s.rep){
   rep=s.rep;total=s.total
   for(const [id] of parts)if(s.owned?.includes(id))owned.add(id)
  }
 }catch{}
 const button=document.getElementById('garage')!
 const dialog=document.createElement('dialog');dialog.id='workshop'
 document.body.append(dialog)
 function save(){
  button.textContent='Garage · '+rep+' REP'
  try{localStorage.setItem(key,JSON.stringify({rep,total,owned:[...owned]}))}catch{}
 }
 function earn(amount:number){
  rep+=amount;total+=amount;save()
 }
 function render(){
  dialog.innerHTML=`<section><div><strong>GARAGE  /  MTL</strong><br>${rep} REP available · ${total} earned</div><button>Return</button></section>
   <div>Earn REP for repairs, SOS goals and escapes. Spending keeps your public respect intact.</div>
   <article></article>`
  dialog.querySelector('button')!.onclick=()=>dialog.close()
  for(const [id,kind,name,cost,effect] of parts){
   const row=document.createElement('button'),installed=owned.has(id)
   row.disabled=installed||rep<cost;row.dataset.part=id
   row.innerHTML=`<small>${kind} / ${installed?'Installed ✓':cost+' REP'}</small><strong>${name}</strong>${effect}`
   row.onclick=()=>{
    if(rep<cost||owned.has(id))return
    rep-=cost;owned.add(id);save();sfx('patch_clean');render()
   }
   dialog.querySelector('article')!.append(row)
  }
 }
 save()
 return {has:(id:Part)=>owned.has(id),balance:()=>rep,earn,open(){render();dialog.showModal()},paused:()=>dialog.open}
}
