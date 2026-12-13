import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import spec from './citizens.json'

// The production crowd is independent of the two posed shopfront residents.
export function citizen(library:T.Group,seed:number,cold:boolean){
 const actor=clone(library)
 let index=((seed%spec.period)+spec.period)%spec.period
 const pick:Record<string,string>={}
 const palette:Record<string,string>={}
 const choices:Record<string,string[]>=spec.choices, colors:Record<string,string[]>=spec.palette_sRGB
 for(const key of spec.order){
  const options=choices[key]||colors[key]
  const item=options[index%options.length]
  if(key in choices)pick[key]=item
  else palette[key]='#'+item
  index=Math.floor(index/options.length)
 }
 pick.underHat=(spec.underHat as Record<string,string>)[pick.hair]
 const active=new Set(spec.seasons[cold?'Winter':'Summer'].map(t=>t.replace(/\{(\w+)\}/g,(_,key)=>pick[key])))
 for(const key of Object.keys(spec.meshes)){
  const node=actor.getObjectByName(key)
  if(!node)throw Error('Missing citizen part '+key)
  node.visible=active.has(key)
  if(node.visible)node.traverse(o=>{
   if(o instanceof T.Mesh&&palette[o.material.name]){
    o.material=o.material.clone()
    o.material.color.set(palette[o.material.name])
   }
  })
 }
 const sockets=Object.values(spec.sockets).map(n=>actor.getObjectByName(n))
 if(sockets.some(s=>!s))throw Error('Grip or head socket missing')
 const mixer=new T.AnimationMixer(actor)
 mixer.clipAction(library.animations[0]).play()
 return {actor,mixer,sockets}
}
