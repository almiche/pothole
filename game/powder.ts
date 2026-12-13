import * as T from 'three'
import map from './world.json'
import {stations} from './cycling'
import rig from './dually-meters.json'

const {clamp,smoothstep}=T.MathUtils
const bell=(x:number)=>Math.exp(-x*x)
const swell=(s:number,t:number)=>.49*Math.sin(.48*s+.64*t)+.32*Math.sin(1.11*s-.74*t)+.19*Math.cos(2.36*s+1.73*t)
const ice=new T.Color(0x567ba9), snow=new T.Color(0xedf7ff)
const snowMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.98,side:T.DoubleSide})
// Every patch is expressed in metres. Use the same sampled surface for the mesh and tires.
class Drift {
 readonly mesh:T.Mesh<T.PlaneGeometry,T.MeshStandardMaterial>
 readonly base:Float32Array
 readonly packed:Float32Array
 readonly ds:number
 readonly dt:number
 dirty=false
 constructor(readonly x:number,readonly z:number,readonly alongX:boolean,readonly length:number,
  readonly width:number,readonly nx:number,readonly nz:number,profile:(s:number,t:number)=>number) {
  const geo=new T.PlaneGeometry(length,width,nx,nz)
  const p=geo.attributes.position
  this.ds=length/nx;this.dt=width/nz
  this.base=new Float32Array(p.count);this.packed=new Float32Array(p.count)
  geo.setAttribute('color',new T.BufferAttribute(new Float32Array(p.count*3),3))
  this.mesh=new T.Mesh(geo,snowMat)
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const k=j*(nx+1)+i,s=i*this.ds,t=j*this.dt
   const h=profile(s,t)
   p.setXYZ(k,x+(alongX?s:-t),h,z+(alongX?t:s))
   this.base[k]=h;this.tint(k,h,0)
  }
  geo.computeVertexNormals();geo.computeBoundingSphere()
 }
 tint(k:number,h:number,pack:number){
  const p=this.mesh.geometry.attributes
  const light=clamp(.44+.48*Math.min(1,h*2.45)+.048*swell(p.position.getX(k)*3,p.position.getZ(k)*4)-.47*pack,0,1)
  p.color.setXYZ(k,ice.r+(snow.r-ice.r)*light,ice.g+(snow.g-ice.g)*light,ice.b+(snow.b-ice.b)*light)
 }
 contact(x:number,z:number,stamp:boolean){
  const s=this.alongX?x-this.x:z-this.z,t=this.alongX?z-this.z:this.x-x
  if(s<0||s>this.length||t<0||t>this.width)return
  const u=s/this.ds,v=t/this.dt
  const k=Math.round(v)*(this.nx+1)+Math.round(u)
  const h=this.base[k],compact=this.packed[k]
  if(h<.016)return
  if(stamp){
   // Keep a shallow ribbon of hardpack beneath the tire. No cumulative sinking while stopped.
   for(let j=Math.max(0,Math.ceil(v-.26/this.dt));j<=Math.min(this.nz,v+.26/this.dt);j++){
    for(let i=Math.max(0,Math.ceil(u-.26/this.ds));i<=Math.min(this.nx,u+.26/this.ds);i++){
     const r2=((i-u)*this.ds)**2+((j-v)*this.dt)**2
     const f=1-smoothstep(r2,.011,.056)
     const n=j*(this.nx+1)+i
     if(f<=this.packed[n])continue
     this.packed[n]=f
     const y=this.base[n]*(1-.77*f)+.024*f
     this.mesh.geometry.attributes.position.setY(n,y);this.tint(n,y,f);this.dirty=true
    }
   }
  }
  return {height:h*(1-.77*compact),compact}
 }
 flush(){
  if(!this.dirty)return
  const g=this.mesh.geometry
  g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true
  g.computeVertexNormals();this.dirty=false
 }
 clear(){
  if(!this.packed.some(Boolean))return
  this.packed.fill(0)
  for(let k=0;k<this.base.length;k++){
   this.mesh.geometry.attributes.position.setY(k,this.base[k]);this.tint(k,this.base[k],0)
  }
  this.dirty=true
 }
}

// All airborne powder is rendered in two draw calls. A smooth falloff keeps the edges soft.
function particles(count:number,fall:boolean){
 const geo=new T.BufferGeometry()
 const positions=new T.BufferAttribute(new Float32Array(count*3),3)
 const alpha=new T.BufferAttribute(new Float32Array(count),1)
 geo.setAttribute('position',positions);geo.setAttribute('strength',alpha)
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{time:{value:0}},
  vertexShader:`
   attribute float strength;
   uniform float time;
   varying float a;
   void main(){
    vec3 p=position;
    ${fall?`p=mod(p+vec3(time*.85+sin(time*1.37+position.z)*.56,-time*(1.26+strength),.48*time),vec3(40.,19.,40.))-vec3(20.,7.,20.)+cameraPosition;
     a=strength*smoothstep(0.7,3.5,distance(cameraPosition,p))*(1.-smoothstep(14.,20.,distance(cameraPosition,p)));`:'a=strength;'}
    vec4 eye=viewMatrix*vec4(p,1.);
    gl_PointSize=clamp(${fall?'(11.+29.*strength)':'(540.-325.*strength)'}/max(1.,-eye.z),1.,${fall?'9.':'80.'});
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`varying float a;void main(){
    float r=length(gl_PointCoord-.5)*2.;
    gl_FragColor=vec4(.89,.95,1.,a*(1.-smoothstep(${fall?'.20':'0.'},1.,r)));
    #include <colorspace_fragment>
   }`
 })
 const points=new T.Points(geo,mat);points.frustumCulled=false;points.renderOrder=3
 if(fall)for(let i=0;i<count;i++){
  positions.setXYZ(i,40*Math.random(),19*Math.random(),40*Math.random())
  alpha.setX(i,.31+Math.random()*.61)
 }
 return {points,positions,alpha}
}

export class Snowpack{
 readonly root=new T.Group()
 private patches:Drift[]=[]
 private flakes=particles(2600,true)
 private spray=particles(400,false)
 private clouds=Array.from({length:400},()=>({v:new T.Vector3(),life:0}))
 private cursor=0
 depth=0
 constructor(){
  this.root.add(this.flakes.points,this.spray.points)
  // Roll plowed snow toward the curb. Leave breaks at crossings, garage and crew.
  for(const b of map.boxes.filter(b=>b.id.startsWith('Curb'))){
   const [x,,z]=b.center,[w,,d]=b.halfExtents
   for(const side of [-1,1])for(const horizontal of [true,false]){
    const l=2*(horizontal?w:d)-8,seed=x*.31+z*1.41+side*23.42
    const cx=horizontal?x-w+4:x+side*(w+.46)+1.95
    const cz=horizontal?z+side*(d+.46)-1.95:z-d+4
    const racks=horizontal?stations.filter(([,sz])=>Math.abs(cz+1.95-sz)<2.3):[]
    this.patches.push(new Drift(cx,cz,horizontal,l,3.9,Math.ceil(l/.38),26,(s,t)=>{
     let gap=horizontal&&Math.abs(cz+1.95-13)<1?smoothstep(Math.abs(cx+s+90),2,5):1
     if(horizontal&&z>0)gap=Math.min(gap,smoothstep(Math.abs(cx+s-54),5.4,7))
     if(horizontal&&z<0&&z>-90)gap=Math.min(gap,smoothstep(Math.abs(cx+s-176),5.4,7))
     if(!horizontal&&x>130)gap=Math.min(gap,smoothstep(Math.abs(cz+s-24),5,7))
     for(const [sx] of racks)gap=Math.min(gap,smoothstep(Math.abs(cx+s-sx),4.55,6.35))
     const edge=smoothstep(Math.min(s,l-s),0,3)*smoothstep(Math.min(t,3.9-t),0,.54)
     const centre=1.95+.28*swell(s+seed,0)
     const crest=1.05+.5*swell(s*.6+seed,t)+.15*swell(s*1.38,t*2)+.03*swell(s*4,t*4)
     return gap*edge*(.075+crest*bell((t-centre)/1.12))-.025
    }))
   }
  }
  // Unplowed side street, with intermittent deeper windrows and a pair of old ruts.
  // Northbound main demonstration, plus an older outer route.
  for(const start of [-80,-108,10,134]){
   const north=start===-80,len=north?67:start===134?94:96
   for(let i=0;i<4;i++){
    const x=start+i*len/4
    this.patches.push(new Drift(north?129:x,north?x:84,!north,len/4,north?18:12,Math.ceil(len/.11),north?164:110,(s,t)=>{
     const a=s+x
     const edge=smoothstep(Math.min(a-start,start+len-a),0,5)*smoothstep(Math.min(t,(north?18:12)-t),0,1.3)
     const old=bell((Math.abs(t-(north?13.1:2.95)+.22*Math.sin(a*.15))-1.06)/.32)
     const pile=north?.27*bell((a+55+.56*t)/6)+.10*bell((a+30-1.1*t)/3):.27*bell((a-start-37-1.2*t)/6)+.17*bell((a-start-73+.7*t)/4)
     return edge*(.235+.053*swell(a*.72,t)+.012*swell(a*3,t*3)+pile-.14*old)-.014
    }))
   }
  }
  for(const p of this.patches)this.root.add(p.mesh)
 }
 reset(){
  for(const p of this.patches)p.clear()
  for(const c of this.clouds)c.life=0
  this.spray.alpha.array.fill(0);this.spray.alpha.needsUpdate=true
  this.depth=0
 }
 advance(dt:number){
  this.depth=0
  this.flakes.points.material.uniforms.time.value+=dt
  const {positions,alpha}=this.spray
  for(let i=0;i<this.clouds.length;i++){
   const c=this.clouds[i]
   if(c.life<=0)continue
   c.life-=dt;c.v.y-=4.5*dt
   positions.setXYZ(i,positions.getX(i)+c.v.x*dt,positions.getY(i)+c.v.y*dt,positions.getZ(i)+c.v.z*dt)
   alpha.setX(i,Math.max(0,c.life)*.85)
  }
  positions.needsUpdate=alpha.needsUpdate=true
 }
 sample(p:T.Vector3,right:T.Vector3,v:T.Vector3,hub:number,paired:boolean,speed:number){
  let h=0,packed=0
  const offsets=paired?[-rig.rearTireCenterSpacing/2,rig.rearTireCenterSpacing/2]:[0]
  for(const offset of offsets){
   const x=p.x+right.x*offset,z=p.z+right.z*offset
   for(const patch of this.patches){
    const q=patch.contact(x,z,false)
    if(!q)continue
    // Compress just behind the leading contact so a tire still feels untouched powder ahead.
    if(speed>.18)patch.contact(x-v.x*.17/speed,z-v.z*.17/speed,true)
    h+=q.height/offsets.length;packed+=q.compact/offsets.length
    if(speed>1.4&&Math.random()<Math.min(1,speed*.1)*Math.min(1,q.height*6)*(1-q.compact*.82)){
     const i=this.cursor++%this.clouds.length,c=this.clouds[i]
     const outward=(hub%2?1:-1)*(1.2+Math.random()*Math.min(speed*.48,5))
     this.spray.positions.setXYZ(i,x,p.y+Math.min(.34,q.height)+.05,z)
     c.v.copy(right).multiplyScalar(outward).addScaledVector(v,-.36*Math.random())
     c.v.y=.65+Math.random()*Math.min(2.6,speed*.22)
     c.life=.57+Math.random()*.38
    }
    break
   }
  }
  this.depth=Math.max(this.depth,h)
  // Packed tracks offer easier travel. Deep fresh snow resists movement in either direction.
  const coverage=smoothstep(h,.012,.12)
  return {grip:1-coverage*(.33+.23*smoothstep(h,.12,.64)+packed*.08),
          resistance:coverage*Math.min(9,h*8+h*h*6)*(1-packed*.55)}
 }
 flush(){for(const p of this.patches)p.flush()}
}
