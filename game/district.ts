import {createImpacts,type TrafficCar} from './collisions'
import {blocks} from './blocks'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {citizen} from './citizens'
import {load} from './look'
import layout from './world.json'

const V=T.Vector3,pi=Math.PI,up=new V(0,1,0)
export const jumps=[
 {x:18,z:6,dx:1,dz:0,len:24,rise:5.8,width:10},
 {x:207,z:94.5,dx:-1,dz:0,len:20,rise:4.8,width:8.5},
 {x:-124,z:-71,dx:0,dz:1,len:22,rise:5.2,width:8.5},
 {x:236,z:66,dx:0,dz:-1,len:19,rise:4.7,width:8},
 {x:30,z:-176,dx:1,dz:0,len:21,rise:4.9,width:7.4}
]
export const edges=[[-149,0,-1,0],[270,0,1,0],[0,-209,0,-1],[0,119,0,1]]
type Block=(p:T.Vector3,size:T.Vector3,q?:T.Quaternion)=>void
export function district(scene:T.Scene,block:Block){
 const box=new T.BoxGeometry(),smooth=new RoundedBoxGeometry(1,1,1,2,.12)
 const lit=new T.MeshBasicMaterial(),mat=new T.MeshLambertMaterial()
 const blink=new T.MeshBasicMaterial({color:0xffad38})
 const batches=new Map<T.BufferGeometry,Map<T.Material,[T.Matrix4,T.Color][]>>()
 const o=new T.Object3D()
 const black=0x131c30,orange=0xff520b,white=0xfff0cd
 function add(p:T.Vector3,w:number,h:number,d:number,c:number,yaw=0,shape:T.BufferGeometry=box,m:T.Material=mat,angle=0){
  o.position.copy(p);o.scale.set(w,h,d);o.rotation.set(0,yaw,angle,'YXZ');o.updateMatrix()
  if(!batches.has(shape))batches.set(shape,new Map())
  const byMat=batches.get(shape)!
  if(!byMat.has(m))byMat.set(m,[])
  byMat.get(m)!.push([o.matrix.clone(),new T.Color(c)])
 }
 // Extend the street grid to a real perimeter, with broad aprons around all the outer blocks.
 add(new V(60,-.72,-45),830,.6,720,0x525361)
 block(new V(60,-.33,-45),new V(430,.5,340))
 for(const x of [-167,-60,60,180,289])for(const z of [-231,-135,-45,45,142]){
  if(x>-140&&x<260&&z>-190&&z<100)continue
  const w=x===-167?74:x===289?78:100,d=z===-231?84:z===142?86:67
  add(new V(x,.024,z),w,.23,d,0x858e96)
  block(new V(x,.025,z),new V(w,.23,d))
 }
 const warning=document.createElement('canvas');warning.width=768;warning.height=256
 const ctx=warning.getContext('2d')!
 ctx.fillStyle='#ff7816';ctx.fillRect(0,0,768,256)
 ctx.strokeStyle='#121827';ctx.lineWidth=12;ctx.strokeRect(12,12,744,232)
 ctx.fillStyle='#11162a';ctx.textAlign='center';ctx.font='900 89px sans-serif';ctx.fillText('RUE BARRÉE',384,112,716)
 ctx.font='900 68px sans-serif';ctx.fillText('↶  DÉTOUR  ↷',384,203,675)
 const tex=new T.CanvasTexture(warning);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 const sign=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),plane=new T.PlaneGeometry()
 const cone=new T.CylinderGeometry(.105,.365,1.04,24)
 const ball=new T.SphereGeometry(.5,24,16)
 for(const [cx,cz,dx,dz] of edges){
  const yaw=Math.atan2(-dx,-dz),q=new T.Quaternion().setFromAxisAngle(up,yaw)
  const at=(s:number,y:number,a=0)=>new V(cx+dz*s+dx*a,y,cz-dx*s+dz*a)
  // An unbroken wall behind the barricades closes gaps on sidewalks as well.
  block(at(0,15,1),new V(510,31,2),q)
  for(let i=-21;i<=21;i++){
   add(at(i*11,1.52,1.9),10.96,3.2,.52,0x233b48,yaw)
   add(at(i*11,3.17,1.9),11,.15,.61,orange,yaw,box,lit)
   if((dx===1&&Math.abs(cz-dx*i*12+93)<101)||
      (dx===-1&&Math.abs(cz-dx*i*12+51)<23)||
      (dz===1&&Math.abs(cx+dz*i*12-61)<149))continue
   const h=15+Math.abs(Math.sin(i*97+cx+cz))*41
   add(at(i*12,h/2,22+(i%3)*3),11.6,h,15,[0x755a62,0x45516a,0x354857][Math.abs(i)%3],yaw)
   for(let row=4;row<h;row+=4)add(at(i*12,row,14.41+i%3*3),10,.92,.17,row%12?0x35435a:0xffba79,yaw,box,lit)
  }
  const roads=dx?layout.roadsZ:layout.roadsX
  for(const road of roads){
   const center=dx?-road*dx:road*dz
   for(let i=-3;i<=3;i++){
    const s=center+i*4.1
    add(at(s,.73),4.09,1.52,.94,orange,yaw,smooth)
    for(const j of [-1,0,1])add(at(s+j*1.27,.77,-.485),.66,1.4,.045,white,yaw,box,lit,-.48)
    add(at(s,1.69),.27,.37,.27,0xffffff,yaw,ball,blink)
   }
   for(const t of [-1,1]){
    add(at(center+t*2.14,2.47),.18,4.8,.23,black,yaw)
    for(let i=0;i<4;i++){
     const s=center+t*(7.8-.93*i)
     add(at(s,.45,-12+i*2.6),1,1,1,orange,0,cone)
     add(at(s,.48,-12+i*2.6),.5,.16,.5,white,0,newCone,lit)
     add(at(s,.05,-12+i*2.6),.9,.14,.9,black,yaw,smooth)
    }
   }
   add(at(center,3.72,-.23),7.6,2.54,1,0xffffff,yaw,plane,sign)
   for(const side of [-1,1]){
    add(at(center+side*8.2,3.1,-18),.17,6.2,.17,black,yaw)
    add(at(center+side*8.2,5.23,-18.1),4.2,1.4,1,0xffffff,yaw,plane,sign)
   }
  }
 }
 for(const {x,z,dx,dz,len,rise,width} of jumps){
  const yaw=-Math.atan2(dz,dx),pitch=Math.atan2(rise,len),r=Math.hypot(len,rise)
  const pt=(along:number,h:number,side=0)=>new V(x+dx*along-dz*side,h,z+dz*along+dx*side)
  const p=pt(len/2+.12,rise/2-.46)
  block(p,new V(r,1,width),new T.Quaternion().setFromEuler(new T.Euler(0,yaw,pitch,'YXZ')))
  add(p,r,1,width,0x1a253b,yaw,box,mat,pitch)
  for(const s of [-1,1]){
   add(pt(len/2,rise/2+.13,s*(width/2-.15)),r,.18,.35,0xfaa323,yaw,box,lit,pitch)
   for(let i=1;i<=6;i++){
    const h=rise*i/6
    add(pt(len*i/6,h/2-.33,s*(width/2-.4)),.61,h,.59,orange,yaw)
   }
   for(let i=0;i<5;i++){
    for(let a=0;a<12;a++){
     const along=2+i*(len-4)/5-a*.17
     add(pt(along,rise*along/len+.103,s*(.13+a*width*.031)),.92,.055,width*.034,i%2?0xffc445:0x54ffea,yaw,box,lit,pitch)
    }
   }
  }
  for(let j=0;j<5;j++)add(pt(-10+j*1.6,.061),.77,.065,width*.79,0x57ffdf,yaw,box,lit)
 }
 for(const [g,byMat] of batches)for(const [m,items] of byMat){
  blocks(scene,g,m,items.map(row=>row[0]),items.map(row=>row[1]))
 }
 return (t:number)=>blink.color.setHex(t%1<.54?0xffdd4e:0xb34612)
}
const newCone=new T.CylinderGeometry(.5,.55,1,20)

export async function populate(scene:T.Scene){
 const people=await load('citizens-crowd')
 const cars=['hatch','van','police-sedan','police-suv']
 const models=[await Promise.all(cars.map(load))]
 const batches:T.Group[]=[]
 const animations:{root:T.Object3D,clock:T.AnimationMixer,phase:number}[][]=[]
 const carPools:{root:T.Group,wheels:T.Object3D[],kind:number}[][]=[]
 const faces=new Map<T.Object3D,number>()
 const assigned=new Map<T.Object3D,number>()
 const paths=layout.boxes.filter(b=>b.id.startsWith('Curb')).flatMap(b=>{
  const [x,,z]=b.center,[w,,d]=b.halfExtents
  return [-1,1].flatMap(s=>[
   {x,z:z+s*(d-2.22),ux:1,uz:0,l:w-4},
   {x:x+s*(w-2.22),z,ux:0,uz:1,l:d-4}
  ])
 }).filter(p=>!(p.uz&&p.x>130&&p.x<133&&p.z<0&&p.z> -90))
 const walkers=paths.flatMap((path,j)=>Array.from({length:10},(_,i)=>({path,i:i+j*10,p:new V(),yaw:0,dist:0})))
 const lanes=[
  [-127,-6,1,0,384],[-127,-10,1,0,384],[-127,-93,1,0,384],[-127,-86,1,0,384],
  [-127,87,1,0,384],[-127,-184,1,0,384],
  [-117,-190,0,1,293],[3,-190,0,1,293],[-3,-190,0,1,293],[116,-190,0,1,293],
  [127,-190,0,1,293],[244,-190,0,1,293]
 ]
 const sizes=models[0].map(model=>{
  const size=new T.Box3().setFromObject(model).getSize(new V())
  return {halfLength:size.z*.5+.04,halfWidth:size.x*.5+.04}
 })
 const kindFor=(i:number,j:number)=>(i+3*j)%13===2?2+j%2:(i+j)%3===0?1:0
 const routes=lanes.flatMap(([x,z,ux,uz,len],j)=>Array.from({length:3*Math.floor(len/39)},(_,i)=>({
  id:100*j+i,x,z,ux,uz,len,p:new V(),dist:0,speed:0,enabled:i%3===0,extra:i%3!==0,lane:j,offset:i*len/(3*Math.floor(len/39))+j*12,dir:[0,1,3,4,5,8,9].includes(j)?-1:1,
  v:6.1+j%4*.98,kind:kindFor(i,j),...sizes[kindFor(i,j)],angle:0,travel:0
 })))
 const byLane=lanes.map((_,i)=>routes.filter(r=>r.lane===i))
 let active=0
 async function change(cold:boolean){
  const k=+cold
  if(!models[k])models[k]=await Promise.all(cars.map(n=>load(n+'-winter')))
  if(!batches[k]){
   const group=new T.Group();scene.add(group);batches[k]=group
   animations[k]=Array.from({length:26},(_,i)=>{
    const {actor,mixer}=citizen(people,i*613+53,cold)
    group.add(actor);actor.scale.setScalar(.96+(i%5)*.026)
    return {root:actor,clock:mixer,phase:i*.08}
   })
   carPools[k]=[0,0,1,0,1,0,2,3,0,0,1,1,0,0,1,0,0,2,3,0,1,0,0,1,0,1,0,0,1,0].map((kind,i)=>{
    const root=models[k][kind].clone()
    const wheels=['FL','FR','RL','RR'].map(n=>root.getObjectByName('Wheel_'+n)!)
    group.add(root)
    if(kind<2)root.traverse(o=>{
     if(o instanceof T.Mesh&&o.material.name==='Enamel'&&o.geometry.attributes.color){
      const geo=o.geometry=o.geometry.clone(),c=geo.attributes.color
      const tint=new T.Color([0xff5520,0x228aac,0xed525c,0xf9c328,0xa268cc,0x329d87,0xf6f1d2][i%7])
      for(let n=0;n<c.count;n++){
       const r=c.getX(n),g=c.getY(n),b=c.getZ(n)
       if((kind===0&&r>.5&&r<.7&&g<.08)||(kind===1&&b>.37&&b<.45&&g>.22&&g<.3))c.setXYZ(n,tint.r,tint.g,tint.b)
      }
     }
    })
    return {root,wheels,kind}
   })
  }
  active=k;batches.forEach((b,i)=>b.visible=i===k)
 }
 await change(false)
 const wrap=(s:number,n:number)=>((s%n)+n)%n
 // An accelerated day. Integrate traffic speed so cars don't jump as rush starts.
 const impacts=createImpacts()
 let trafficTime=0,density=0
 const assignedCars=new Set<number>()
 function traffic(dt:number,t:number,p:T.Vector3,v:T.Vector3,front:T.Vector3,extra:TrafficCar[]=[]){
  const phase=t%180
  density=T.MathUtils.smoothstep(phase,18,38)*(1-T.MathUtils.smoothstep(phase,96,116))
  const rate=1-.56*density
  trafficTime+=dt*rate
  for(const car of routes){
   const a=trafficTime*.94+car.lane
   const dx=car.ux*car.dir,dz=car.uz*car.dir
   car.angle=Math.atan2(-dx,-dz)
   const desired=car.v*rate*(1+.8084*Math.cos(a))
   if(!dt)car.speed=desired
   let gap=Infinity
   if(car.enabled&&dt){
    const x=p.x-car.p.x,z=p.z-car.p.z,along=x*dx+z*dz
    const cross=Math.abs(front.x*dz-front.z*dx)
    if(p.y<1.5&&along>0&&Math.abs(x*dz-z*dx)<car.halfWidth+1.75+cross*1.85){
     gap=along-car.halfLength-3.97
    }
    // Hold the queue behind a stopped driver. Use last tick's lane distances.
    const lane=byLane[car.lane]
    const index=car.id%100
    for(let n=1;n<lane.length;n++){
     const leader=lane[wrap(index+car.dir*n,lane.length)]
     if(!leader.enabled)continue
     const space=wrap((leader.offset-car.offset)*car.dir,car.len)
     gap=Math.min(gap,space-leader.halfLength-car.halfLength-.9)
     break
    }
   }
   const target=Math.min(desired,Math.sqrt(14*Math.max(0,gap)))
   car.speed+=T.MathUtils.clamp(target-car.speed,-11*dt,3.4*dt)
   if(dt>0)car.speed=Math.min(car.speed,Math.max(0,gap)/dt)
  }
  for(const car of routes){
   car.travel+=dt*car.speed
   car.offset=wrap(car.offset+car.dir*dt*car.speed,car.len)
   car.p.set(car.x+car.offset*car.ux,.036,car.z+car.offset*car.uz)
   // Add or retire rush-hour cars away from the player only.
   if(car.extra&&car.p.distanceToSquared(p)>48*48)
    car.enabled=density>.12+.8*((car.id*83)%101)/101
  }
  const nearby:TrafficCar[]=routes.filter(r=>r.enabled&&(r.p.distanceToSquared(p)<144||impacts.pose(r.id)))
  return impacts.step(dt,p,v,nearby.concat(extra),front)
 }
 function update(t:number,p:T.Vector3,working:boolean){
  for(const w of walkers){
   const r=w.path,u=wrap(t*(.89+(w.i%5)*.11)+w.i*17.61,4*r.l)
   const f=u<2*r.l?1:-1,offset=r.l-Math.abs(u-2*r.l)
   w.p.set(r.x+offset*r.ux+.28*f*r.uz,.16,r.z+offset*r.uz+.28*f*r.ux)
   w.yaw=Math.atan2(r.ux*f,r.uz*f);w.dist=w.p.distanceToSquared(p)
  }
  walkers.sort((a,b)=>a.dist-b.dist)
  const pool=animations[active]
  const near=walkers.slice(0,pool.length)
  const pending=near.filter(w=>!pool.some(a=>faces.get(a.root)===w.i))
  for(const a of pool){
   const w=near.find(w=>w.i===faces.get(a.root))||pending.pop()!
   faces.set(a.root,w.i);a.root.visible=w.dist<5100
   if(!a.root.visible)continue
   a.root.position.copy(w.p);a.root.rotation.y=w.yaw;a.clock.setTime(t*(.92+.064*(w.i%5))+a.phase)
  }
  for(const car of routes){
   car.dist=car.enabled?p.distanceToSquared(car.p):Infinity
   if(working&&Math.abs(car.p.x-p.x-9)<20&&Math.abs(car.p.z-p.z+2.4)<14)car.dist=Infinity
  }
  // Keep an assigned model until it leaves the surrounding block. Spare models
  // enter at distance. Cars close to the truck always take priority over distant ones.
  const value=(r:typeof routes[number])=>r.dist*(assignedCars.has(r.id)?.38:1)
  routes.sort((a,b)=>value(a)-value(b))
  assignedCars.clear()
  for(let kind=0;kind<4;kind++){
   const cars=carPools[active].filter(c=>c.kind===kind)
   const near=routes.filter(r=>r.kind===kind&&r.dist<13225).slice(0,cars.length)
   const pending=near.filter(r=>!cars.some(a=>assigned.get(a.root)===r.id))
   for(const car of cars){
    const r=near.find(r=>r.id===assigned.get(car.root))||pending.pop()
    car.root.visible=!!r
    if(!r){assigned.delete(car.root);continue}
    assigned.set(car.root,r.id);assignedCars.add(r.id)
    const pose=impacts.pose(r.id)
    car.root.position.copy(r.p)
    if(pose)car.root.position.add(pose.offset)
    car.root.rotation.set(0,r.angle+(pose?.yaw??0),pose?.roll??0,'YXZ')
    for(const w of car.wheels)w.rotation.x=-r.travel/w.position.y
   }
  }
 }
 const hazardGeo=new T.SphereGeometry(.119,12,8),amber=new T.MeshBasicMaterial({color:0xffab0d})
 const stranded=new Map<number,T.Group>()
 function driver(n:number,winter:boolean){
  const key=n+(winter?10:0)
  const cached=stranded.get(key)
  if(cached)return cached
  const team=new T.Group(),car=models[+winter][n%2].clone()
  car.rotation.y=-Math.PI/2;car.rotation.z=-.065
  car.position.set(4,.05,2.6)
  const {actor,mixer}=citizen(people,n*179+19,winter)
  mixer.setTime(.29);actor.position.set(1.9,.02,.98);actor.rotation.y=-1.85
  const lights=new T.Group()
  lights.name='hazards'
  const bounds=new T.Box3().setFromObject(car)
  for(const x of [bounds.min.x,bounds.max.x])for(const z of [-.69,.69]){
   const lamp=new T.Mesh(hazardGeo,amber)
   lamp.position.set(x,.77,2.6+z);lights.add(lamp)
  }
  team.add(car,actor,lights);stranded.set(key,team)
  return team
 }
 return {driver,traffic,pose:impacts.pose,reset:()=>impacts.reset(),
  vehicles:()=>routes.filter(r=>assignedCars.has(r.id)).map(r=>({id:r.id,kind:r.kind,x:r.p.x+(impacts.pose(r.id)?.offset.x??0),z:r.p.z+(impacts.pose(r.id)?.offset.z??0),angle:r.angle+(impacts.pose(r.id)?.yaw??0),speed:r.speed,halfLength:r.halfLength,halfWidth:r.halfWidth})),
  rush:()=>density>.5,patrolCar:(winter:boolean)=>models[+winter][2].clone(),change,update,stats:()=>({density,people:animations[active].filter(o=>o.root.visible).length,cars:carPools[active].filter(o=>o.root.visible).length})}
}
