import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const ink=0x112035,glass=0x234960,cream=0xfff9e9,blue=0x0872be
function part(g:T.Group,geo:T.BufferGeometry,color:number,x:number,y:number,z:number){
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.47}))
 mesh.position.set(x,y,z);g.add(mesh);return mesh
}
function box(g:T.Group,w:number,h:number,d:number,c:number,x:number,y:number,z:number){
 return part(g,new RoundedBoxGeometry(w,h,d,2,Math.min(.13,h*.19,d*.22)),c,x,y,z)
}
function disk(g:T.Group,r:number,h:number,c:number,y:number,base=r){
 return part(g,new T.CylinderGeometry(r,base,h,48),c,0,y,0)
}
function print(g:T.Group,w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
 const canvas=document.createElement('canvas')
 canvas.width=768;canvas.height=Math.round(768*h/w)
 const c=canvas.getContext('2d')!
 paint(c)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
 g.add(mesh);return mesh
}

export function transit(){
 const bus=new T.Group(),body=new T.Group(),wheels:T.Group[]=[]
 bus.add(body)
 box(body,9.1,2.83,2.54,cream,0,1.85,0)
 box(body,9.15,1.51,2.6,ink,0,2.27,0)
 box(body,9.16,.48,2.6,blue,0,.71,0)
 box(body,5,.29,1.91,0xacc1cb,-1.3,3.32,0)
 box(body,.18,1.28,2.43,glass,4.52,2.19,0)
 box(body,.23,.26,2.55,ink,4.51,.55,0)
 const board=print(body,2.46,.38,c=>{
  c.fillStyle='#0c121c';c.fillRect(0,0,768,120)
  c.fillStyle='#ffcd4c';c.font='bold 83px monospace';c.fillText('24  SHERBROOKE',25,88,718)
 })
 board.position.set(4.616,3.005,0);board.rotation.y=Math.PI/2
 for(const side of [-1,1]){
  box(body,.19,.19,.48,0xffea8a,4.52,1,.85*side)
  box(body,9,.115,.06,blue,0,1.32,side*1.29)
  box(body,9,.08,.062,0x74cb62,0,1.19,side*1.29)
  for(let j=0;j<7;j++)box(body,1.15,1.3,.1,glass,-3.84+1.28*j,2.28,side*1.264)
  for(const x of [3.79,-1.22]){
   box(body,1.26,2.49,.11,ink,x,1.68,side*1.295)
   for(const i of [-1,1])box(body,.476,2.16,.09,glass,x+i*.28,1.69,side*1.32)
  }
  for(const x of [-2.94,2.28]){
   const wheel=new T.Group();bus.add(wheel);wheels.push(wheel)
   wheel.position.set(x,.537,side*1.26)
   for(const [r,d,col] of [[.54,.24,ink],[.34,.27,0x96a9b9],[.19,.29,ink],[.1,.31,cream]]){
    disk(wheel,r,d,col,0).rotation.x=Math.PI/2
   }
   for(let j=0;j<6;j++)part(wheel,new T.SphereGeometry(.032,8,6),ink,.25*Math.cos(j*1.047),.25*Math.sin(j*1.047),side*.135)
  }
 }
 return {bus,body,wheels}
}
export function coffee(){
 const cup=new T.Group(),lid=new T.Group()
 disk(cup,.26,.66,cream,0,.19)
 disk(cup,.25,.32,0xc12d39,-.006,.215)
 disk(cup,.24,.01,0x492329,.33)
 disk(lid,.286,.061,ink,0)
 disk(lid,.251,.046,ink,.04)
 box(lid,.1,.038,.075,cream,0,.066,.18)
 const star=new T.Shape()
 for(let i=0;i<10;i++){
  const a=(i*.4+1)*Math.PI/2,r=i%2?.055:.13
  star.lineTo(Math.cos(a)*r,Math.sin(a)*r)
 }
 part(cup,new T.ShapeGeometry(star),0xffea79,0,0,.255)
 return {cup,lid}
}
export function saucer(){
 const g=new T.Group()
 disk(g,2.42,.46,ink,0,1.55)
 disk(g,1.42,.47,0x6bb1be,.45,2.42)
 disk(g,2.44,.13,0x5dffe0,.22)
 part(g,new T.SphereGeometry(1.19,36,24),0x253769,0,.74,0).scale.y=.86
 for(let j=0;j<14;j++){
  const a=j*Math.PI/7
  part(g,new T.SphereGeometry(.107,12,8),0xffdb32,1.98*Math.sin(a),.49,1.98*Math.cos(a))
 }
 return g
}
export function receipt(yellow:boolean){
 const g=new T.Group()
 const paper=print(g,1.8,1.26,c=>{
  c.fillStyle=yellow?'#ffdf77':'#ffb4c4';c.fillRect(0,0,768,540)
  c.fillStyle='#16263c';c.fillRect(34,30,700,89)
  c.fillStyle='white';c.font='bold 47px sans-serif';c.fillText('MONTRÉAL   /   VOIRIE',62,91)
  c.fillStyle='#16263c';c.font='bold 32px monospace';c.fillText('BON DE TRAVAIL',49,173)
  c.font='bold 80px monospace';c.fillText('Nº 0417',44,260)
  c.font='bold 42px monospace';c.fillText('02 h 14',50,330)
  for(let j=0;j<3;j++)c.fillRect(50,370+j*42,660,3)
  for(let i=0;i<20;i++)c.fillRect(504+i*10,140,2+i%6,101)
  c.font='italic 52px serif';c.fillText('Jo',598,451)
 })
 const stamp=print(g,.99,.29,c=>{
  c.fillStyle='#aa1539';c.fillRect(0,0,768,228)
  c.strokeStyle='white';c.lineWidth=7;c.strokeRect(13,13,742,200)
  c.fillStyle='white';c.font='900 149px sans-serif';c.fillText('TERMINÉ',39,167,685)
 })
 stamp.rotation.z=.17
 return {g,paper,stamp}
}
