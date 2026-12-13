import * as T from 'three'
import {site,paint,V,pi,type Solid} from './architecture'

// The nine-storey hotel spans the forecourt. Both wings and the bridge
// use the same curtain wall module, with a second rhythm of balcony slabs.
export function humaniti(scene:T.Scene,solid:Solid){
 const {box,line,panel,finish}=site(scene,'Hôtel Humaniti',85,49,pi)
 const metal=0xadc4c9,charcoal=0x243643
 function volume(x:number,start:number,floors:number,w:number,d:number){
  const h=floors*3,mid=start+h/2,n=Math.round(w/1.62)
  solid(new V(85-x,mid,49),new V(w,h,d))
  box(x,mid,0,w,h,d,0x264051)
  for(const s of [-1,1]){
   for(let j=0;j<n;j++){
    const u=x-w/2+w*(j+.5)/n
    box(u,mid,s*(d/2+.04),w/n-.046,h,.085,[0x416174,0x597e8f,0x315468,0x5e8190,0x345060][(j+2*s+5)%5])
    for(let f=1;f<floors;f++)if((j*17+f*31+3*s)%19===0)
     box(u,start+f*3+1.49,s*(d/2+.108),w/n-.14,2.48,.05,0xffcb8e)
   }
   for(let j=0;j<=12;j++)box(x+s*(w/2+.02),mid,d*(j/12-.5),.15,h,.092,metal)
   for(let j=0;j<=n;j+=3)box(x+w*(j/n-.5),mid,s*(d/2+.13),.13,h,.13,metal)
  }
  for(let j=0;j<=floors;j++){
   const y=start+j*3
   box(x,y,0,w+.38,.18,d+.38,j%5===0?metal:charcoal)
   if(!start&&j>12){
    const side=x<0?-1:1
    box(x+side*(w/2-.76),y,0,4.4,.25,d+1.88,0xdbe6e3)
    box(x+side*(w/2+1.29),y+.59,0,.08,.93,d+1.86,0x7297a7)
   }
  }
  box(x,h+start+.2,0,w+.39,.38,d+.35,0xe6f4fe,true)
 }
 volume(-11,0,39,16,21)
 volume(14,0,19,11,21)
 volume(2.75,20,9,11.5,19)
 box(-11,119,-3,11,4,11,0x465960)
 for(const x of [-11,12]){
  const y=x<0?117:57
  box(x,y+.24,5,8,.37,7,0xf2ecdc)
  box(x,y+.47,5,7.3,.16,6.3,0x3acfdb)
  box(x,y+.62,5,7.3,.17,6.3,0xe2efff,true)
 }
 for(const u of [-2.6,8.1])line([u,0,9],[u,20,9],.52,metal)
 box(3,19.84,0,12,.23,18.93,0xe49f58)
 for(let j=0;j<9;j++)box(-2+j*1.22,19.68,0,.102,.1,18,0xffedd4)
 box(-11,4.36,11.95,16.5,.43,3.12,charcoal)
 box(-11,3.39,10.89,15,1.53,.36,charcoal)
 const name=paint(1024,128,c=>{
  c.fillStyle='#202e3a';c.fillRect(0,0,1024,128);c.font='500 81px Arial';c.fillStyle='#fff8e6';c.textAlign='center'
  c.fillText('H Ô T E L   H U M A N I T I',512,93,972)
 })
 panel(name,-11,3.39,11.08,14.97,1.49)
 panel(name,-19.19,5.8,0,14,1.52,-pi/2)
 for(let j=-3;j<=3;j++){
  box(-11+j*1.81,1.32,10.68,1.73,2.61,.19,j%3?0x25516b:0xb7865b)
  box(-11+j*1.81,1.1,10.82,.07,.67,.09,metal)
 }
 return finish()
}
