import {litres,packed,type Patch} from './surface.ts'
type Node=Patch['inside'][number]
type Point={x:number,z:number}
const dist=(a:Point,b:Point)=>(a.x-b.x)**2+(a.z-b.z)**2
const deficit=(p:Node)=>(p.depth-p.solid)/packed-p.loose

// Each scoop covers one contiguous pocket. Partition only the actual cavity so
// a long crack and a deep crater demand different sequences and volumes.
export function pockets(field:Patch){
 const nodes=field.inside
 const count=Math.max(4,Math.min(8,Math.round(nodes.length/70)))
 const first=nodes.reduce((a,b)=>a.depth>b.depth?a:b)
 const centres:Point[]=[{x:first.x,z:first.z}]
 const nearest=(p:Point)=>centres.reduce((a,b)=>dist(p,a)<dist(p,b)?a:b)
 while(centres.length<count){
  const next=nodes.reduce((a,b)=>dist(a,nearest(a))>dist(b,nearest(b))?a:b)
  centres.push({x:next.x,z:next.z})
 }
 let parts:Node[][]=[]
 for(let i=0;i<4;i++){
  parts=centres.map(()=>[])
  for(const p of nodes)parts[centres.indexOf(nearest(p))].push(p)
  parts.forEach((list,i)=>{
   centres[i].x=list.reduce((s,p)=>s+p.x,0)/list.length
   centres[i].z=list.reduce((s,p)=>s+p.z,0)/list.length
  })
 }
 const max=Math.max(...parts.map(list=>list.reduce((s,p)=>s+p.depth,0)))
 return parts.map((list,i)=>{
  const need=()=>list.reduce((s,p)=>s+Math.max(0,deficit(p))*litres,0)
  const size=list.reduce((s,p)=>s+p.depth,0)/max
  const volume=need()
  return {...centres[i],need,
   target:()=>.26+.52*size*need()/volume,
   loose:()=>list.some(p=>p.loose>.0001),
   high:()=>list.some(p=>deficit(p)<-.001),
   deposit(ratio:number,stock:number){
    const total=need()
    if(total<.01)return 0
    const used=Math.min(stock,total*ratio)
    for(const p of list)p.loose+=Math.max(0,deficit(p))*used/total
    field.update()
    return used
   },
   skim(){
    let extra=0
    for(const p of list){
     const amount=Math.min(p.loose,Math.max(0,-deficit(p)))
     p.loose-=amount;extra+=amount*litres
    }
    field.update()
    return extra
   },
   pack(strength:number){
    for(const p of list){
     const amount=p.loose*strength
     p.solid+=amount*packed;p.loose-=amount
    }
    field.update()
   }
  }
 })
}
