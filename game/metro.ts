import {site,paint,V,pi,type Solid} from './architecture'
import * as T from 'three'

export function roundel(c:CanvasRenderingContext2D,x:number,y:number,s:number){
 c.save();c.translate(x,y);c.scale(s/256,s/256)
 c.fillStyle='#0054a3';c.fillRect(0,0,256,256)
 c.strokeStyle='white';c.lineWidth=19;c.beginPath();c.arc(128,128,94,0,2*pi);c.stroke()
 c.fillStyle='white';c.fillRect(111,62,34,74)
 c.beginPath();c.moveTo(66,124);c.lineTo(190,124);c.lineTo(128,194);c.fill();c.restore()
}
export const stations=['Square_Victoria_OACI','Bonaventure','McGill','Place_des_Arts']
export function metro(scene:T.Scene,solid:Solid){
 const icon=paint(256,256,c=>roundel(c,0,0,256))
 const ink=0x182b38,iron=0x266256,silver=0xb7c6ce
 const snow=stations.map((name,i)=>{
  const [x,z,angle]=[[32,69,0],[-19,20,pi],[14.7,-108,0],[139,-108,0]][i]
  const {box,ball,line,panel,finish}=site(scene,name,x,z,angle)
  const sx=i===0?4.65:i===3?-5.2:4.52,sz=i===0?5.5:5.13
  line([sx,0,sz],[sx,4,sz],.17,ink)
  box(sx,4.04,sz,1.27,1.27,1.27,0x0054a3)
  for(let k=0;k<4;k++)panel(icon,sx+.64*Math.sin(k*pi/2),4.04,sz+.64*Math.cos(k*pi/2),1.26,1.26,k*pi/2)
  box(sx,4.75,sz,1.29,.15,1.29,0xedf7ff,true)
  const board=paint(1024,128,c=>{
   c.fillStyle='#10171d';c.fillRect(0,0,1024,128);roundel(c,4,4,120)
   c.fillStyle=i<2?'#f58829':'#00ab5e';c.fillRect(135,108,889,12)
   c.font='bold 84px Arial';c.fillStyle='white'
   c.fillText(['Square-Victoria–OACI','Bonaventure','McGill','Place-des-Arts'][i],154,85,848)
  })
  if(i===0){
   solid(new V(x,1.1,z),new V(4,2,6.1))
   // The historic portal opens to the sky. Stepped coping hides the shallow
   // recess where the solid plaza under the station meets the stair mesh.
   box(0,.014,0,4,.023,6.12,ink)
   box(0,.083,3.39,3.58,.165,.75,0x978d83)
   box(0,.24,3.17,3.58,.16,.45,0xb1a89e)
   for(let k=0;k<11;k++){
    const y=.41-k*.035
    box(0,y,2.86-k*.38,3.47,.046,.38,new T.Color(0xb3b5ae).multiplyScalar((1-k/11)**2).getHex())
   }
   for(const s of [-1,1]){
    const u=s*1.88
    box(u,.23,0,.34,.46,6.1,0xaaa396)
    box(u,1.36,0,.11,.12,6.1,iron)
    box(u,1.46,0,.11,.095,6.1,0xe8f5ff,true)
    for(let j=0;j<10;j++){
     const v=-2.72+j*.6
     line([u,.43,v-.3],[u,1.37,v-.3],.062,iron)
     line([u,.49,v],[u,1.36,v-.25],.052,iron)
     line([u,.49,v],[u,1.36,v+.25],.052,iron)
     ball(u,.95,v,.12,.42,.23,iron)
    }
    const stalk=new T.CatmullRomCurve3([new V(u,.2,2.92),new V(u,3,2.92),new V(u*1.07,4.73,2.94),new V(u*1.06,5.53,3.3),new V(u,5.38,3.75)])
    const points=stalk.getPoints(24)
    for(let n=0;n<24;n++)line(points[n].toArray(),points[n+1].toArray(),.128,iron)
    ball(u,5.11,3.74,.46,.69,.46,0xff5327)
    ball(u,.89,2.93,.32,1.69,.32,iron)
    line([u,2.47,2.94],[s*1.26,3.5,2.94],.1,iron)
    line([s*1.54,1.2,2.92],[s*1.54,.52,-1.53],.076,iron)
   }
   box(0,.67,-3,3.95,1.28,.19,iron)
   box(0,3.58,2.96,3.81,.64,.16,iron)
   panel(paint(768,128,c=>{
    c.fillStyle='#ffe39c';c.fillRect(0,0,768,128);c.fillStyle='#235145'
    c.font='bold 85px Georgia';c.fillText('MÉTROPOLITAIN',13,94,740)
   }),0,3.58,3.05,3.57,.5)
   panel(board,0,1.18,-3.11,3.82,.51,pi)
  }else{
   const h=i===3?13:i===1?5.1:4.43
   solid(new V(x,h*.5,z),new V(10,h,6))
   box(0,h/2,0,10,h,6,i===1?0x726555:0x33576a)
   for(let j=0;j<12;j++){
    const u=(j-5.5)*.81
    box(u,h*.5,3.035,.803,h-.12,.06,[0x3a647a,0x426377,0x30495b,0x557284][j%4])
    box(u-.39,h*.5,3.099,.058,h,.086,ink)
   }
   for(const s of [-1,1]){
    for(let j=0;j<7;j++){
     box(s*5.05,h/2,(j-3)*.85,.1,h,.75,j%3?0x42768a:0x213e55)
     box(s*5.11,h/2,(j-3)*.85+.4,.12,h,.089,ink)
    }
    line([s*4.7,0,3.47],[s*4.7,3.9,3.47],.32,silver)
   }
   for(let j=-2;j<=2;j++){
    const u=j*1.2
    box(u,1.43,3.169,1.18,2.85,.14,silver)
    box(u,1.52,3.25,1.04,2.4,.05,0x173949)
    box(u,1,3.3,1.03,.063,.05,0xf7c653)
   }
   box(0,3.39,3.24,7.34,.95,.3,ink);panel(board,0,3.38,3.398,7.27,.89)
   box(0,4.05,3.58,11.3,.37,2.3,i===1?0x958e84:silver)
   box(0,3.85,4.31,10.66,.053,.15,0xfff0ad)
   box(0,4.32,3.58,11.3,.17,2.3,0xecf6ff,true)
   box(0,h+.14,0,10.21,.28,6.22,0xedf7ff,true)
   if(i===3)for(let k=1;k<=3;k++)box(0,k*4.31,0,10.4,.24,6.42,silver)
   if(i===2)box(0,h+.07,0,10.35,.19,6.33,ink)
  }
  return finish()
 })
 return (cold:boolean)=>snow.forEach(g=>g.visible=cold)
}
