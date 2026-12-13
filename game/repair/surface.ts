import * as T from 'three'
const {clamp}=T.MathUtils
const N=40,S=3.2,H=S/N
export const sites=[
 {x:-76,z:3.6,name:'Marché'},
 {x:-37,z:3.6,name:'Bagels'},
 {x:68,z:-94,name:'Métro'},
 {x:-40,z:-86.4,name:'Dépanneur'}
]
export const litres=H*H*1000,packed=.82
function randomStream(seed:number){
 let n=seed>>>0
 return ()=>{
  n=(Math.imul(n,1664525)+1013904223)>>>0
  return n/4294967296
 }
}
function basin(seed:number,kind:number){
 const random=randomStream(seed)
 const [width,length,depth]=[[1.14,.84,.18],[1.34,.53,.12],[.86,.79,.29],[1.12,.92,.23],[1.34,1.14,.31]][kind]
 const a=width*(.86+.14*random()),b=length*(.85+.15*random())
 const angle=(random()-.5)*(kind===1?1.35:Math.PI),co=Math.cos(angle),si=Math.sin(angle)
 const high=depth*(.84+.24*random()),phase=random()*Math.PI*2,offset=random()*.6-.3
 return (x:number,z:number)=>{
  const u=(co*x+si*z)/a,v=(co*z-si*x)/b,t=Math.atan2(v,u)
  const lobes=kind===3?.21*Math.cos(2*t+phase):.06*Math.sin(3*t+phase)
  const rim=1+lobes+.095*Math.sin(5*t+phase)+.063*Math.cos(9*t-phase)+.04*Math.sin(15*t+phase)
  const r=Math.hypot(u,v)/rim
  const floor=high*(1-.26*Math.hypot(u-offset,v+.13)+.055*Math.sin(9*x+phase)*Math.cos(8*z))
  const edge=Math.min(1.48-Math.abs(x),1.24-Math.abs(z))
  return Math.max(0,Math.min(edge,high*(1-r)*(kind===2?1.55:3.8),floor))
 }
}
export class Patch {
 geometry=new T.PlaneGeometry(S,S,N,N).rotateX(-Math.PI/2)
 mesh=new T.Mesh(this.geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide}))
 nodes=Array.from({length:(N+1)**2},(_,i)=>({
  x:i%(N+1)*H-S/2,z:Math.floor(i/(N+1))*H-S/2,depth:0,loose:0,solid:0,h:0,flow:0
 }))
 inside=this.nodes.slice()
 maxDepth=0
 required=0
 level=0
 halfWidth=0
 halfDepth=0
 private highlight=false
 set guides(enabled:boolean){
  if(this.highlight!==enabled){this.highlight=enabled;this.update()}
 }
 skim(x:number,z:number){
  let lifted=0
  for(const p of this.inside){
   if(Math.hypot(p.x-x,p.z-z)>.53)continue
   const extra=Math.min(p.loose,Math.max(0,p.loose+(p.solid-p.depth)/packed))
   lifted+=extra*litres;p.loose-=extra
  }
  if(lifted)this.update()
  return lifted
 }
 constructor(public seed:number,public kind:number){
  this.geometry.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(this.nodes.length*3),3))
  this.reshape(seed,kind)
 }
 reshape(seed:number,kind:number){
  this.seed=seed;this.kind=kind
  const depth=basin(seed,kind)
  for(const p of this.nodes)p.depth=depth(p.x,p.z)
  this.inside=this.nodes.filter(p=>p.depth>0)
  this.maxDepth=Math.max(...this.inside.map(p=>p.depth))
  this.halfWidth=Math.max(...this.inside.map(p=>Math.abs(p.x)))
  this.halfDepth=Math.max(...this.inside.map(p=>Math.abs(p.z)))
  this.required=this.inside.reduce((s,p)=>s+p.depth*litres/packed,0)
  // Keep only triangles touching the depression, including their flush rim.
  const indices:number[]=[]
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const k=j*(N+1)+i
   for(const tri of [[k,k+N+1,k+1],[k+N+1,k+N+2,k+1]])
    if(tri.some(v=>this.nodes[v].depth>0))indices.push(...tri)
  }
  this.geometry.setIndex(indices)
  this.restore()
 }
 nearest(x:number,z:number){return this.nodes[Math.round((z+S/2)/H)*(N+1)+Math.round((x+S/2)/H)]}
 save(){return this.inside.map(p=>[p.loose,p.solid])}
 restore(data:number[][]=[]){
  this.nodes.forEach(p=>{p.loose=p.solid=0})
  this.inside.forEach((p,i)=>{[p.loose,p.solid]=data[i]??[0,0]})
  this.update()
 }
 apply(x:number,z:number,pour:boolean,strength:number,available=Infinity){
  if(pour&&available<=0)return 0
  let requested=0
  for(const p of this.inside){
   const d=Math.hypot(x-p.x,z-p.z)
   if(pour){
    const flow=clamp((.52-d)*4,0,1)*clamp(.1+4.6*p.depth,.2,1)
    p.flow=Math.min(Math.max(0,.38-p.h),flow*strength*.32)
    requested+=p.flow*litres
   }else{
    const amount=p.loose*clamp((.49-d)*8,0,1)*strength
    p.solid+=amount*packed
    p.loose-=amount
   }
  }
  if(pour){
   if(!requested)return 0
   // Scale the whole pour on the last scoop to avoid bias toward one rim.
   const fraction=Math.min(1,available/requested)
   for(const p of this.inside)p.loose+=p.flow*fraction
  }
  this.update()
  return Math.min(requested,available)
 }
 update(){
  const {position,color}=this.geometry.attributes,c=new T.Color()
  let level=0
  this.nodes.forEach((p,i)=>{
   p.h=p.loose+p.solid-p.depth
   position.setY(i,p.h)
   const final=p.h-.18*p.loose
   c.setHex(!p.depth?0x333344:p.loose+p.solid<.002?0x141222:final<-.035?0x674751:final>.045?0xeb692e:p.loose>.03?0x8f9797:0x475967)
   if(p.depth&&p.loose+p.solid>0){
    if(Math.abs(final)<=.025)level++
    if(this.highlight)c.setHex(final<-.025?0x297fa4:final>.025?0xff5b22:p.loose>.01?0x54ce88:0x357d70)
   }
   c.multiplyScalar((.93+.13*Math.sin(i*41))*(1+Math.min(0,p.h)*2))
   color.setXYZ(i,c.r,c.g,c.b)
  })
  this.level=Math.round(level*100/this.inside.length)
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
   compaction:pct(p=>p.solid>0?p.solid/(p.solid+p.loose):0),time:Math.ceil(time)}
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

// One channel per site. The road and patch sample the same lattice. The
// underlying road stays intact outside the depression, even in winter.
export function roadCutouts(fields:Patch[]){
 const size=N+1
 const rows=Math.ceil(fields.length/4)
 const pixels=new Uint8Array(size*size*4*rows)
 const mask=new T.DataTexture(pixels,size,size*rows)
 const centers=fields.map(()=>new T.Vector2())
 mask.minFilter=mask.magFilter=T.LinearFilter
 function refresh(){
  fields.forEach((field,k)=>{
   centers[k].set(field.mesh.position.x,field.mesh.position.z)
   const offset=Math.floor(k/4)*size*size
   field.nodes.forEach((p,i)=>{pixels[(offset+i)*4+k%4]=p.depth>0?255:0})
  })
  mask.needsUpdate=true
 }
 refresh()
 const cuts=fields.map((_,i)=>`{
    vec2 uv=(roadPoint.xz-holeCenters[${i}])/${S.toFixed(2)}+.5;
    if(all(lessThan(abs(uv-.5),vec2(.5)))&&texture2D(holeMask,(uv*${N}.+vec2(.5,${Math.floor(i/4)*size+.5}))/vec2(${size}.,${size*rows}.)).${'rgba'[i%4]}>.52) discard;
 }`).join('\n')
 const seen=new WeakSet<T.Material>()
 function cut(scene:T.Scene){
  scene.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(seen.has(m)||!['dry-asphalt','packed-snow','slushy-road','polished-ice'].includes(m.name))continue
    seen.add(m)
    const prev=m.onBeforeCompile
    m.onBeforeCompile=(s:T.WebGLProgramParametersWithUniforms,r:T.WebGLRenderer)=>{
     prev.call(m,s,r)
     s.uniforms.holeMask={value:mask}
     s.uniforms.holeCenters={value:centers}
     s.vertexShader='varying vec3 roadPoint;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nroadPoint=(modelMatrix*vec4(transformed,1.)).xyz;')
     s.fragmentShader='varying vec3 roadPoint; uniform sampler2D holeMask; uniform vec2 holeCenters['+fields.length+'];\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+cuts)
    }
    m.needsUpdate=true
   }
  })
 }
 return {refresh,cut}
}
