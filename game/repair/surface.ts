import * as T from 'three'
const {clamp}=T.MathUtils
const N=40,S=3.2,H=S/N
export const X=-76,Z=3.6
export class Patch {
 geometry=new T.PlaneGeometry(S,S,N,N).rotateX(-Math.PI/2)
 mesh=new T.Mesh(this.geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide}))
 nodes=Array.from({length:(N+1)**2},(_,i)=>{
  const x=i%(N+1)*H-S/2,z=Math.floor(i/(N+1))*H-S/2,a=Math.atan2(z,x)
  const r=Math.hypot(x/1.32,z/.98)/ (1+.074*Math.sin(7*a)+.09*Math.cos(5*a)+.04*Math.cos(13*a))
  const depth=clamp((1-r)*.95,0,.205+.038*Math.sin(4*x+z)*Math.cos(z*6))
  return {x,z,depth,loose:0,solid:0,h:-depth}
 })
 inside=this.nodes.filter(p=>p.depth>0)
 constructor(){
  this.geometry.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(this.nodes.length*3),3))
  this.mesh.position.set(X,.006,Z)
  this.update()
 }
 nearest(x:number,z:number){return this.nodes[Math.round((z+S/2)/H)*(N+1)+Math.round((x+S/2)/H)]}
 save(){return this.inside.map(p=>[p.loose,p.solid])}
 restore(data:number[][]=[]){
  this.inside.forEach((p,i)=>{[p.loose,p.solid]=data[i]??[0,0]})
  this.update()
 }
 apply(x:number,z:number,pour:boolean,strength:number){
  for(const p of this.inside){
   const d=Math.hypot(x-p.x,z-p.z)
   if(pour){
    // A shallow lip catches less of each pass. Holding still can still build a mound.
    const flow=clamp((.52-d)*4,0,1)*clamp(.18+4*p.depth,.25,1)
    p.loose+=Math.min(Math.max(0,.38-p.h),flow*strength*.32)
   }else{
    const amount=p.loose*clamp((.49-d)*8,0,1)*strength
    p.solid+=amount*.82
    p.loose-=amount
   }
  }
  this.update()
 }
 update(){
  const {position,color}=this.geometry.attributes,c=new T.Color()
  this.nodes.forEach((p,i)=>{
   p.h=p.loose+p.solid-p.depth
   position.setY(i,p.h)
   const final=p.h-.18*p.loose
   c.setHex(!p.depth?0x333344:p.loose+p.solid<.002?0x141222:final<-.035?0x674751:final>.045?0xeb692e:p.loose>.03?0x8f9797:0x475967)
   c.multiplyScalar((.93+.13*Math.sin(i*41))*(1+Math.min(0,p.h)*2))
   color.setXYZ(i,c.r,c.g,c.b)
  })
  position.needsUpdate=color.needsUpdate=true
  this.geometry.computeVertexNormals()
  this.geometry.computeBoundingSphere()
 }
 // Use the same diagonal as PlaneGeometry, including the feathered rim.
 sample(x:number,z:number){
  const u=(x+S/2)/H,v=(z+S/2)/H
  if(u<0||v<0||u>=N||v>=N)return 0
  const i=Math.floor(v)*(N+1)+Math.floor(u),a=u%1,b=v%1,h=(k:number)=>this.nodes[i+k].h
  return a+b<=1?h(0)*(1-a-b)+a*h(1)+b*h(N+1):h(N+2)*(a+b-1)+(1-a)*h(N+1)+(1-b)*h(1)
 }
 score(time:number){
  const pct=(fn:(p:typeof this.nodes[number])=>number)=>Math.round(100*this.inside.reduce((s,p)=>s+fn(p),0)/this.inside.length)
  return {coverage:pct(p=>+(p.h>=-.035 && p.loose+p.solid>0)),flatness:pct(p=>clamp(1-Math.abs(p.h)/.14,0,1)),
   compaction:pct(p=>p.solid/Math.max(.001,p.solid+p.loose)),time:Math.ceil(time)}
 }
}

// Four sprung corners coupled through a rigid body plane. Unsprung travel is
// limited by droop and gravity on the way down. Compression engages bump stops.
export class Ride {
 wheels=[[-.767,-1.232],[.767,-1.232],[-.767,1.232],[.767,1.232]].map(([x,z])=>({x,z,y:0,v:0}))
 y=0;pitch=0;roll=0;vy=0;vp=0;vr=0;distance=0
 constructor(public speed=6.5){}
 step(dt:number,sample:(x:number,z:number)=>number){
  this.distance+=this.speed*dt
  let lift=0,pitch=0,roll=0
  for(const w of this.wheels){
   const ground=sample(9-this.distance+w.z,-.767-w.x)
   const body=this.y-w.z*this.pitch+w.x*this.roll
   const v=this.vy-w.z*this.vp+w.x*this.vr
   const last=w.y
   w.y=Math.max(ground,body-.22,last+(w.v-44*dt)*dt)
   w.v=clamp((w.y-last)/dt,-4,2.5)
   const gap=w.y-body
   const force=clamp(145*gap+10*(w.v-v)+450*Math.max(0,gap-.14),-9.81,72)
   lift+=force;pitch-=force*w.z;roll+=force*w.x
  }
  this.vy+=lift*dt/4;this.vp+=pitch*dt/5;this.vr+=roll*dt/2
  this.y+=this.vy*dt;this.pitch+=this.vp*dt;this.roll+=this.vr*dt
 }
}
