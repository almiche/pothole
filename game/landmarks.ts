import * as T from 'three'
import {site,paint,pi,V,type Solid} from './architecture'

export function skyline(scene:T.Scene,solid:Solid){
 const ivory=0xe6e5db,steel=0x425769,cold=0xeaf6ff
 const caps:T.Group[]=[]
 // East end. Offset the stadium from the downtown tower cluster.
 {
  const {box,line,ball,put,finish}=site(scene,'Parc olympique',351,-103)
  ball(0,12,0,98,39,121,ivory)
  ball(0,22.8,0,78,21,99,0x97bec5)
  const hoop=new T.TorusGeometry(1,.061,8,72)
  const turn=new T.Quaternion().setFromAxisAngle(new V(1,0,0),pi/2)
  for(const [h,r,c] of [[12,47,steel],[18,46,ivory],[24,41,steel],[27,38,ivory]]){
   put(hoop,c,new V(0,h,0),new V(r,r*1.26,18),turn)
  }
  for(let i=0;i<56;i++){
   const a=i*pi/28,x=Math.cos(a),z=Math.sin(a)
   line([51*x,3,62*z],[43*x,23,54*z],1.8,ivory)
   line([43*x,23,54*z],[22*x,32,27*z],1,ivory)
  }
  for(const s of [-1,1]){
   line([s*13,0,-62],[s*4,107,-22],9,ivory)
   line([s*7,0,-68],[s*3,107,-27],5,steel)
   line([s*7,0,-68],[s*4,107,-29],3,ivory)
  }
  for(let j=0;j<=9;j++)line([0,103,-22],[25*Math.cos(j*pi/9),30,26*Math.sin(j*pi/9)],.32,ivory)
  box(0,105,-24,18,8,18,ivory);box(0,106,-24,18.5,3,18.4,steel)
  box(0,109.4,-24,18,.9,18,cold,true)
  ball(0,1,85,61,34,47,0x9fb6bf)
  for(let j=-5;j<=5;j++){
   const h=18*Math.sqrt(1-(j/6)**2)
   line([5*j,1,63],[5*j,h,85],1.19,ivory);line([5*j,h,85],[5*j,1,107],1.19,ivory)
  }
  caps.push(finish())
 }
 {
  const {box,ball,put,finish}=site(scene,'Mont Royal',-67,-337)
  ball(0,-25,0,392,205,180,0x315f56);ball(134,-31,-48,287,191,181,0x416f67)
  put(new T.SphereGeometry(.5,32,16),cold,new V(0,-43,0),new V(397,254,188),undefined,true)
  box(0,93,0,2,36,2,0xfff6c9);box(0,101,0,18,2,2,0xfff6c9)
  caps.push(finish())
 }
 {
  const {box,finish}=site(scene,'Place Ville Marie',-156,-51)
  for(const d of [true,false]){
   const w=d?36:13,l=d?13:36
   solid(new V(-156,60,-51),new V(w,120,l))
   box(0,60,0,w,120,l,0x396276)
   for(let f=1;f<=40;f++)box(0,3*f,0,w+.31,.53,l+.31,0x92afb7)
   for(let j=-6;j<=6;j++)box(d?j*2.9:0,60,d?0:j*2.9,d?.17:w+.41,120,d?l+.41:.17,ivory)
   box(0,120.47,0,w+.51,.51,l+.51,cold,true)
  }
  box(0,122,0,13,4,13,steel);box(0,124.5,0,6,1,6,0xffeab3)
  caps.push(finish())
 }
 {
  const {box,line,put,panel,finish}=site(scene,'Fleuve et Vieux-Port',0,172)
  // Jacques Cartier Bridge, Biosphère, Habitat 67 and the canal mill.
  box(196,18,67,15,2,167,0x467773)
  for(const x of [190,202]){
   for(let i=0;i<=16;i++){
    const z=i*10-13,h=26+Math.max(0,26-Math.abs(i-8)*6)
    line([x,19,z],[x,h,z],.89,0x318178)
    if(i){line([x,h,z],[x,19,z-10],.8,0x417875);line([x,h,z],[x,26+Math.max(0,26-Math.abs(i-9)*6),z-10],1,0x417875)}
    if(i%4===0)box(x,9,z,4,18,5,ivory)
   }
  }
  const globe=new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(29,5)),new T.LineBasicMaterial({color:0xd7edf1}))
  globe.position.set(127,28,15);scene.add(globe);globe.position.z+=172
  box(127,9,15,25,18,23,steel)
  for(let j=0;j<9;j++)for(let i=0;i<12-j;i++){
   const x=i*9+j*4-78
   box(x,2+j*4,6+(j%3)*5,8.9,3.96,12,ivory)
   box(x,2+j*4,-.1+(j%3)*5,6,2,.4,steel)
  }
  for(let k=0;k<8;k++)put(new T.CylinderGeometry(4,4,41,16),ivory,new V(-164+k*8,20,0),new V(1,1,1))
  for(let j=0;j<4;j++)line([-156+j*14,40,0],[-156+j*14,57,0],.8,steel)
  panel(paint(1024,256,c=>{c.clearRect(0,0,1024,256);c.font='bold 174px Arial';c.fillStyle='#ff3029';c.fillText('FARINE DU PORT',10,196,1004)}),-136,51,0,60,16,pi)
  box(-199,21,0,15,42,16,0xa4563a);box(-199,44,0,18,5,18,steel)
  const clock=paint(256,256,c=>{
   c.fillStyle='white';c.fillRect(0,0,256,256);c.strokeStyle='#243342';c.lineWidth=14
   c.beginPath();c.arc(128,128,113,0,2*pi);c.stroke()
   c.beginPath();c.moveTo(128,29);c.lineTo(128,128);c.lineTo(200,158);c.stroke()
  })
  panel(clock,-199,34,-8.1,12,12,pi);box(-199,46.88,0,18,.8,18,cold,true)
  caps.push(finish())
 }
 return (winter:boolean)=>caps.forEach(g=>g.visible=winter)
}
