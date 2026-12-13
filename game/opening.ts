import {horizon} from './horizon'
import * as T from 'three'
import {sfx} from './music'

const V=T.Vector3, {smoothstep:fade,lerp}=T.MathUtils
export function opening(scene:T.Scene,set:T.Group,truck:T.Group){
 const hole=new T.Group(),rubble=new T.Group()
 const hit=1.28,velocity=5.4,radius=.459
 hole.position.set(0,.052,.944)
 const distant=horizon()
 set.add(hole,rubble,distant)
 const ring=Array.from({length:60},(_,i)=>{
  const a=i*Math.PI/30,r=1+.07*Math.sin(9*a)+.055*Math.sin(17*a)+.064*Math.cos(5*a)
  return new V(1.11*Math.cos(a)*r,0,.82*Math.sin(a)*r)
 })
 const pos:number[]=[],cols:number[]=[]
 function vertex(v:T.Vector3,r:number,h:number,color:number){
  pos.push(v.x*r,h,v.z*r);cols.push(...new T.Color(color).toArray())
 }
 const layers=[[0,.003,0x111827],[.61,.008,0x151a25],[.84,.018,0x342f33],[.94,.072,0x655950],[1,.086,0x978572],[1.16,0,0x393942]]
 for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length]
  for(let j=1;j<layers.length;j++){
   const [r,y,c]=layers[j-1],[r2,y2,c2]=layers[j]
   vertex(a,r,y,c);vertex(b,r2,y2,c2);vertex(a,r2,y2,c2)
   vertex(a,r,y,c);vertex(b,r,y,c);vertex(b,r2,y2,c2)
  }
 }
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 mesh.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 hole.add(new T.Mesh(mesh,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
 const stone=new T.DodecahedronGeometry(1),grit=new T.MeshLambertMaterial({color:0x514c49})
 for(let i=0;i<48;i++){
  const chip=new T.Mesh(stone,grit)
  chip.scale.set(.03+i%5*.013,.016+i%3*.013,.046)
  if(i<24){
   chip.position.copy(ring[i*7%60]).multiplyScalar(1.03+.43*Math.sin(i*9)**2)
   chip.position.y=.045;chip.rotation.y=i;hole.add(chip)
  }else rubble.add(chip)
 }
 let fog:T.FogExp2|undefined,density=0,cued=false
 const wheels:{hub:T.Object3D,bind:T.Quaternion,y:number}[]=[]
 function start(){
  fog=scene.fog instanceof T.FogExp2?scene.fog:undefined
  density=fog?.density??0;cued=false
  wheels.length=0
  truck.traverse(hub=>{
   if(/^Wheel_(FL|FR|RL|RR)$/.test(hub.name))wheels.push({hub,bind:hub.quaternion.clone(),y:hub.position.y})
  })
  sfx('pickup_start')
 }
 function end(){
  if(fog)fog.density=density
  wheels.length=0;truck.rotation.set(0,-Math.PI/2,0)
 }
 function render(t:number,cam:T.PerspectiveCamera,reduced:boolean){
  // One tracking shot, starting on the passenger-side front contact patch.
  const phase=t-hit,x=velocity*phase-2.075
  if(!cued&&phase>=0){sfx('pothole_hit');cued=true}
  const kick=(s:number)=>-.145*Math.exp(-76*s*s)+.126*Math.exp(-52*(s-.223)**2)
  const front=kick(phase),rear=kick(phase-4.15/velocity)
  truck.position.set(x,.033+(front+rear)*.22,0)
  truck.rotation.set(0,-Math.PI/2,(front-rear)*.038,'ZXY')
  for(const {hub,bind,y} of wheels){
   hub.position.y=y+(hub.name.endsWith('R')?.66:0)*(hub.name.includes('_F')?front:rear)
   hub.quaternion.setFromAxisAngle(new V(1,0,0),velocity*t/radius).multiply(bind)
  }
  distant.visible=t>4.3
  hole.visible=truck.visible=true
  rubble.visible=phase>=0&&phase<.88
  rubble.children.forEach((chip,i)=>{
   chip.position.set(.47+phase*(1.3-i%8*.52),.1+Math.max(0,phase*(1.6+i%5*.5-4.9*phase)),.96+phase*(i%6*.42-.58))
   chip.rotation.set(i,t*11,t*7)
  })
  const orbit=fade(t,1.56,4.9),lift=fade(t,4.1,8.98),rise=lift*lift
  const portrait=Math.max(0,1-cam.aspect)
  const narrow=fade(portrait,0,.55)
  if(fog)fog.density=lerp(density,.00131-.00029*narrow,lift)
  const aim=new V(x+lerp(2.41-.275*narrow,.27,orbit),lerp(.37,1.04,orbit),.94*(1-orbit))
  const theta=lerp(.17,1.49,orbit)
  const distance=lerp(1.87+portrait*1.74,9.7+portrait*4,orbit)
  const eye=aim.clone().add(new V(Math.sin(theta)*distance,.35+orbit*1.36,Math.cos(theta)*distance))
  aim.lerp(new V(48+42*narrow,22,-43).sub(set.position),lift)
  eye.lerp(new V(484+portrait*308,293+portrait*352,90-135*narrow).sub(set.position),rise)
  eye.y+=Math.sin(lift*Math.PI)*17
  cam.near=lerp(.045,.85,lift);cam.far=1530;cam.fov=42+orbit*8+portrait*23+rise*6*narrow
  cam.position.copy(eye).add(set.position);cam.lookAt(aim.add(set.position))
  if(!reduced)cam.rotateZ(.036*Math.sin(orbit*Math.PI)+front*.28-.041*Math.sin(lift*Math.PI))
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 return {start,end,render}
}
