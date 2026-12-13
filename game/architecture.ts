import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const wall=new T.MeshLambertMaterial({vertexColors:true})
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(.5,24,14),column=new T.CylinderGeometry(.5,.5,1,16)
const card=new T.PlaneGeometry()
export const V=T.Vector3,pi=Math.PI
export type Solid=(p:T.Vector3,size:T.Vector3)=>void
export function paint(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
 const image=document.createElement('canvas');image.width=w;image.height=h
 draw(image.getContext('2d')!)
 const map=new T.CanvasTexture(image);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshBasicMaterial({map,alphaTest:.45})
}
// Author in local metres with +Z facing the street. Bake each landmark into
// one opaque draw plus independent glazing signs and a seasonal cap.
export function site(scene:T.Scene,name:string,x:number,z:number,yaw=0){
 const root=new T.Group(),parts:T.BufferGeometry[][]=[[],[]]
 root.name=name;scene.add(root);root.position.set(x,.16,z);root.rotation.y=yaw
 const snow=new T.Group();root.add(snow);snow.visible=false
 function put(base:T.BufferGeometry,col:number,p:T.Vector3,s:T.Vector3,q=new T.Quaternion(),cold=false){
  const g=base.clone().applyMatrix4(new T.Matrix4().compose(p,q,s))
  const c=new T.Color(col),buf=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<buf.length;i+=3)c.toArray(buf,i)
  g.setAttribute('color',new T.BufferAttribute(buf,3));parts[+cold].push(g)
 }
 function box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,cold=false){
  put(cube,c,new V(x,y,z),new V(w,h,d),undefined,cold)
 }
 function ball(x:number,y:number,z:number,w:number,h:number,d:number,c:number){
  put(sphere,c,new V(x,y,z),new V(w,h,d))
 }
 function line(a:number[],b:number[],width:number,c:number){
  const v=new V(...a),end=new V(...b),axis=end.clone().sub(v)
  put(column,c,v.lerp(end,.5),new V(width,axis.length(),width),new T.Quaternion().setFromUnitVectors(new V(0,1,0),axis.normalize()))
 }
 function panel(m:T.Material,x:number,y:number,z:number,w:number,h:number,turn=0){
  const sign=new T.Mesh(card,m);sign.position.set(x,y,z);sign.scale.set(w,h,1);sign.rotation.y=turn;root.add(sign)
 }
 function finish(){
  for(const [i,list] of parts.entries())if(list.length){
   const g=mergeGeometries(list);(i?snow:root).add(new T.Mesh(g,wall));list.forEach(p=>p.dispose())
  }
  return snow
 }
 return {root,box,ball,line,panel,put,finish}
}
