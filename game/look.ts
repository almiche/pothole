declare const cityParts:string[]
import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// Use broad window-shaped reflection sources. The probe never changes the sky geometry.
function studio(renderer:T.WebGLRenderer) {
 const room=new T.Scene()
 room.background=new T.Color(0x283454)
 const strip=(x:number,y:number,z:number,w:number,h:number,color:number,energy:number)=>{
  const card=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
   color:new T.Color(color).multiplyScalar(energy),side:T.DoubleSide}))
  card.position.set(x,y,z)
  card.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),card.position.clone().normalize().negate())
  room.add(card)
 }
 strip(3,5,3,7,1.8,0xfff6eb,5)
 strip(-5,2,0,2,5,0x9accff,3.6)
 strip(0,4,-5,8,1.1,0xffe6d4,4)
 strip(5,1,-1,1.4,4.5,0xd3edff,4.3)
 strip(-1,1,6,1.8,5,0xc4eaff,3)
 const generator=new T.PMREMGenerator(renderer)
 const probe=generator.fromScene(room,.025,.1,18,{size:128})
 generator.dispose()
 for(const o of room.children)if(o instanceof T.Mesh){o.material.dispose();o.geometry.dispose()}
 return probe
}

export type Audit={vertices:number,badNormals:number,missing:number,glazing:number,paint:number}
let heroProbe:T.Texture|undefined
export const audits:Record<string,Audit>={}
const loader=new GLTFLoader()
async function download(url:string) {
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),60000)
 try {
  const response=await fetch(url,{signal:controller.signal})
  if(!response.ok)throw Error(url+' returned '+response.status)
  return await response.arrayBuffer()
 } finally {clearTimeout(timer)}
}

async function model(name:string) {
 const url='./'+name+'.glb'
 const version=/^(hatch|van|police-)/.test(name)?'fleet3':'arcade2'
 for(let attempt=0;attempt<3;attempt++){
  try {
   let data:ArrayBuffer
   if(attempt===1 && name==='montreal' && cityParts.length>0){
    // Some connections return HTTP 200 with an empty body for large files.
    const parts=await Promise.all(cityParts.map(download))
    data=await new Blob(parts).arrayBuffer()
   }else{
    data=await download(url+(attempt===0?'?v='+version:attempt===1?'':'?retry='+Date.now()))
   }
   const header=new DataView(data)
   if(data.byteLength<20 || header.getUint32(0,true)!==0x46546c67 ||
      header.getUint32(8,true)!==data.byteLength)throw Error('Incomplete '+name)
   return await loader.parseAsync(data,'./')
  }catch(error){
   if(attempt===2)throw error
   console.warn('Retrying '+name,error)
   const label=document.querySelector('#load b')
   if(label)label.textContent='RETRYING '+name.toUpperCase()+'…'
  }
 }
 throw Error('Could not load '+name)
}

export async function load(name:string) {
 const result=await model(name)
 const root=result.scene;root.animations=result.animations
 const report=audits[name]={vertices:0,badNormals:0,missing:0,glazing:0,paint:0}
 const handled=new Set<T.Material>()
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const {position:p,normal:n}=o.geometry.attributes
  report.vertices+=p.count
  if(!n) report.missing+=p.count
  else for(let i=0;i<n.count;i++){
   const d=n.getX(i)**2+n.getY(i)**2+n.getZ(i)**2
   if(!(d>.97 && d<1.03))report.badNormals++
  }
  // Never weld seams or recompute split normals over joined glTF primitives.
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!(m instanceof T.MeshStandardMaterial)||handled.has(m))continue
   handled.add(m)
   if(heroProbe && !/montreal|citizens|residents|crew/.test(name)){
    m.envMap=heroProbe;m.envMapIntensity=.47
   }
   if(name.startsWith('montreal')){
    if(m.name==='sidewalk')m.color.setHex(0xabb7c2)
    // Preserve road maps and sign textures. Keep the environment lookup on hero materials.
    continue
   }
   if(/smoked safety glass|smokedglass|fleet_glass|windscreen|windshield|tinted glass|glazing • sky kick/i.test(m.name)){
    if(!m.map&&!m.vertexColors&&m.color.getHex()===0xffffff)m.color.setHex(/sky kick/i.test(m.name)?0x527993:0x14344b)
    m.roughness=.19;m.metalness=.31;m.envMapIntensity=1.38;report.glazing++
   }else if(/clearcoat|fleet_indigo|lacquer|porcelain roof|orange zest|midnight|enamel|body paint/i.test(m.name)){
    m.roughness=.33;m.metalness=.23;m.envMapIntensity=.73;report.paint++
    if(m instanceof T.MeshPhysicalMaterial){m.clearcoat=.28;m.clearcoatRoughness=.23}
   }else if(/vulcanised|tyre|rubber/i.test(m.name)){m.roughness=.74;m.metalness=.02}
   else if(/skin|cheek|freckle|cotton|jersey|canvas/i.test(m.name)){m.roughness=.72;m.metalness=0}
  }
 })
 return root
}

// One screen-space contour on depth breaks. Shallow joints, paint, snow and glass
// reflections cannot create the concentric outlines of a per-part shell.
export function install(renderer:T.WebGLRenderer,scene:T.Scene,lite=false) {
 const probe=studio(renderer)
 const inspection=location.pathname.endsWith('study.html')
 if(inspection)scene.environment=probe.texture
 else heroProbe=probe.texture
 scene.environmentIntensity=.51
 const rim=new T.DirectionalLight(0xffbe82,.86);rim.position.set(4,4,-7);scene.add(rim)
 const hdr=inspection&&renderer.extensions.has('EXT_color_buffer_float')
 const target=new T.WebGLRenderTarget(1,1,{
  type:hdr?T.HalfFloatType:T.UnsignedByteType,colorSpace:hdr?T.LinearSRGBColorSpace:T.SRGBColorSpace,
  samples:lite?0:Math.min(4,renderer.capabilities.maxSamples),
  depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
 })
 const size=new T.Vector2()
 const uniforms={rgb:{value:target.texture},zMap:{value:target.depthTexture},pixel:{value:new T.Vector2()},
  near:{value:0},far:{value:0},amount:{value:.83}}
 const material=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 tc; void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
  varying vec2 tc;
  uniform sampler2D rgb,zMap;
  uniform vec2 pixel;
  uniform float near,far,amount;
  float distanceAt(vec2 p){
   float z=texture2D(zMap,p).x;
   return near*far/(far-z*(far-near));
  }
  void main(){
   float z=distanceAt(tc);
   vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
   float edge=max(max(distanceAt(tc+x),distanceAt(tc-x)),max(distanceAt(tc+y),distanceAt(tc-y)))-z;
   float tolerance=max(.11,z*.035);
   float ink=amount*smoothstep(tolerance,2.4*tolerance,edge)*(1.-smoothstep(12.,32.,z));
   vec3 c=texture2D(rgb,tc).rgb;
   // A soft shoulder preserves bright work lights without greying the midtones.
   vec3 excess=max(c-.74,vec3(0.));
   c=min(c,vec3(.74))+.26*excess/(excess+.26);
   gl_FragColor=vec4(mix(c,vec3(.002,.002,.006),ink),1.);
   #include <colorspace_fragment>
  }`})
 const pass=new FullScreenQuad(material)
 return {
  rim,
  render(cam:T.PerspectiveCamera,ink=.83){
   renderer.getDrawingBufferSize(size)
   target.setSize(size.x,size.y)
   uniforms.pixel.value.set(1/size.x,1/size.y).multiplyScalar(Math.min(1.65,Math.max(.95,size.y/640)))
   uniforms.near.value=cam.near;uniforms.far.value=cam.far;uniforms.amount.value=ink
   renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(null)
   pass.render(renderer)
  },
  dispose(){scene.environment=null;scene.remove(rim);pass.dispose();material.dispose();target.dispose();probe.dispose()}
 }
}
