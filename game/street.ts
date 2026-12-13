import {blocks} from './blocks'
import * as T from 'three'
import map from './world.json'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Static street furniture is batched by material and geometry. Local +Z faces the street.
const pi=Math.PI
type Batch={shape:T.BufferGeometry,mat:T.Material,poses:T.Matrix4[],colors:T.Color[],season:number}
type Solid=(p:T.Vector3,size:T.Vector3)=>unknown
const shops=[
 ['CAFÉ LUNE','#9b3544','#ffbe68','CAFÉ'],['LES BAGELS','#076864','#ffd584','BAGEL'],
 ['DÉPANNEUR','#b23e2a','#ffad50','DÉP'],['FLEURISTE','#275672','#ffc0a2','FLEURS'],
 ['CHEZ LOULOU','#ae5a21','#ffca63','RESTO'],['DISQUES 45','#59325b','#ff997c','45'],
 ['LE FOURNIL','#9e382d','#ffd188','PAIN'],['LIBRAIRIE','#1b555e','#f2c782','LIVRES']
]
function texture(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d')!)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
function facade(i:number){
 const [title,base,warm]=shops[i]
 return texture(768,384,c=>{
  const rect=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  rect(0,0,768,384,base)
  const g=c.createLinearGradient(0,122,0,380)
  g.addColorStop(0,'#7e4039');g.addColorStop(.4,warm);g.addColorStop(.76,'#df7950');g.addColorStop(1,'#422436')
  c.fillStyle=g;c.fillRect(16,120,736,234)
  for(let k=0;k<9;k++){
   const x=28+82*k,y=235+Math.sin(k*17+i)*22
   rect(x,y,62,104,'#774143')
   for(let j=0;j<4;j++){
    rect(x,y+j*22,62,4,'#391f30')
    for(let n=0;n<6;n++)rect(x+2+n*10,y+6+j*22,7,14-((k+j*n)%6),['#a24a37','#d87f48','#f6b257','#57333a'][(k+n+j+i)%4])
   }
   if(k%2===0){
    rect(x+18,115,3,63,'#321c28')
    c.fillStyle='#fff1b7';c.beginPath();c.arc(x+20,185,13,0,pi*2);c.fill()
    rect(x,166,40,15,'#452431')
   }
  }
  if(i%3===0){
   for(let n=0;n<4;n++){
    const x=[64,221,480,650][n]
    rect(x,233,76,91,'#874b43')
    for(let d=0;d<4;d++){rect(x+4,306-17*d,68,4,'#321f32');rect(x+4,301-17*d,50,3,'#f2ad66')}
   }
  }else if(i%3===1){
   rect(37,220,238,90,'#194048');rect(478,210,232,99,'#163b45')
   c.font='italic bold 32px sans-serif';c.fillStyle='#ffd98f';c.fillText('OUVERT',78,270)
   for(let x=498;x<690;x+=33){c.beginPath();c.arc(x,259+12*Math.sin(x),11,0,pi*2);c.fill()}
  }else{
   for(let x=33;x<734;x+=66){
    rect(x,237,51,72,'#652b31')
    c.fillStyle='#e19a5d';c.beginPath();c.arc(x+25,265,20,0,pi*2);c.fill()
   }
  }
  // Residents inside the lit display window.
  for(const x of [128+i*13,502+i*19]){
   c.fillStyle='#472736';c.beginPath();c.arc(x,249,19,0,pi*2);c.fill()
   c.beginPath();c.ellipse(x,312,34,46,0,0,2*pi);c.fill()
   rect(x-21,236,44,9,'#682d31')
  }
  rect(5,309,750,12,'#422838');rect(5,321,750,35,'#6a3431')
  for(const x of [10,166,313,445,600,746])rect(x,108,12,259,'#152335')
  rect(313,351,135,28,'#192235');rect(412,249,6,51,'#ffeab6')
  for(const y of [8,80])rect(9,y,750,3,'#ffdb8d')
  c.font='bold 62px sans-serif';c.fillStyle='#fff5d0';c.textAlign='center';c.fillText(title,384,67,715)
 })
}
export function dress(scene:T.Scene,solid:Solid){
 const root=new T.Group();scene.add(root)
 const batches:Batch[]=[]
 function batch(shape:T.BufferGeometry,mat:T.Material,season=0){
  const b:Batch={shape,mat,season,poses:[],colors:[]};batches.push(b);return b
 }
 const flat=new T.MeshLambertMaterial(),lit=new T.MeshBasicMaterial()
 const cube=new T.BoxGeometry(),round=new RoundedBoxGeometry(1,1,1,1,.1)
 const box=batch(cube,flat),soft=batch(round,flat),bulb=batch(new T.SphereGeometry(.5,18,12),lit)
 const lightbox=batch(cube,lit),post=batch(new T.CylinderGeometry(.43,.5,1,20),flat)
 const leaves=batch(new T.SphereGeometry(.5,24,18),flat,1),frost=batch(round,flat,2),tuft=batch(new T.SphereGeometry(.5,9,7),flat,2)
 const pane=new T.PlaneGeometry()
 const store=shops.map((_,i)=>batch(pane,new T.MeshBasicMaterial({map:facade(i)})))
 const blade=shops.map(([,,color,word])=>batch(pane,new T.MeshBasicMaterial({map:texture(256,256,c=>{
  c.fillStyle='#251b2a';c.beginPath();c.arc(128,128,119,0,2*pi);c.fill()
  c.strokeStyle=color;c.lineWidth=11;c.beginPath();c.arc(128,128,112,0,2*pi);c.stroke()
  c.font='900 66px sans-serif';c.textAlign='center';c.fillStyle='#fff1bb';c.fillText(word,128,152,197)
  c.font='40px serif';c.fillText('✦',128,81);c.fillText('•',128,205)
 }),alphaTest:.4,side:T.FrontSide})))
 const radial=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.16,'rgba(255,255,255,.65)')
  g.addColorStop(.46,'rgba(255,255,255,.21)');g.addColorStop(1,'rgba(255,255,255,0)')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const pool=batch(pane,new T.MeshBasicMaterial({map:radial,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.21}))
 const shadow=batch(pane,new T.MeshBasicMaterial({map:radial,transparent:true,depthWrite:false,opacity:.78}))
 const halo=batch(pane,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 v;void main(){
   v=uv-.5;vec4 eye=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
   eye.xy+=position.xy*length(instanceMatrix[0].xyz);eye.z+=.15;
   gl_Position=projectionMatrix*eye;}`,
  fragmentShader:`varying vec2 v;void main(){
   float f=max(0.,1.-2.*length(v));gl_FragColor=vec4(1.,.86,.67,.5*f*f*f);}`
 }))
 let origin=new T.Matrix4()
 const tmp=new T.Object3D()
 function frame(x:number,z:number,yaw=0){origin.makeRotationY(yaw).setPosition(x,0,z)}
 function put(b:Batch,x:number,y:number,z:number,w:number,h:number,d:number,col:string|number=0xffffff,rx=0,ry=0,rz=0){
  tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix()
  b.poses.push(new T.Matrix4().multiplyMatrices(origin,tmp.matrix));b.colors.push(new T.Color(col))
 }
 function block(x:number,y:number,z:number,w:number,h:number,d:number){
  const v=new T.Vector3(x,y,z).applyMatrix4(origin)
  solid(v,Math.abs(origin.elements[0])>.5?new T.Vector3(w,h,d):new T.Vector3(d,h,w))
 }
 const ink=0x172439,metal=0x2a4354,milk=0xffedb6
 const lamps:T.Vector3[]=[]
 function lamp(){
  put(post,0,3.52,0,.16,6.94,.16,ink);put(post,0,.64,0,.38,1.25,.38,metal)
  for(const h of [1.19,5.01,6.83])put(post,0,h,0,.254,.13,.254,0xc6843e)
  put(post,0,6.83,1.08,.13,2.4,.13,ink,pi/2)
  put(post,0,6.33,.83,.087,1.88,.087,metal,1.04)
  put(soft,0,6.81,2.22,.61,.25,1.25,ink)
  put(bulb,0,6.63,2.22,.56,.16,1.05,0xffefac)
  put(halo,0,6.52,2.22,3.75,3.75,1)
  put(pool,0,.098,2.76,12,12,1,0xffebc5,-pi/2)
  put(shadow,0,.172,0,2,2,1,0x1b1932,-pi/2)
  put(box,0,4.27,-.54,.092,1.94,.83,0x9b2e38)
  for(let j=0;j<3;j++)put(lightbox,0,4.65-j*.32,-.54,.105,.12,.49-j*.11,milk,.14)
  lamps.push(new T.Vector3(0,5.25,2.4).applyMatrix4(origin))
  block(0,3.42,0,.2,6.84,.2)
 }
 function tree(seed:number){
  put(soft,0,.49,0,1.48,.71,1.48,0x6c3541);put(soft,0,.85,0,1.59,.18,1.59,ink)
  put(frost,0,.96,0,1.55,.16,1.55,0xe2f0ff)
  put(post,0,2.51,0,.32,3.5,.32,0x473241)
  for(let i=0;i<5;i++){
   const a=i*2.4+seed
   const x=Math.cos(a),z=Math.sin(a)
   put(post,x*.54,3.75+.15*i,z*.54,.15,2.41,.15,0x4d3541,z*.57,0,-x*.57)
   for(let q=0;q<3;q++){
    const palette=seed%4===0?[0xb95247,0xdc7560,0xa44354]:[0x275e55,0x4d8b58,0x719951]
    put(leaves,x*(1.46-q*.56),4.4+.58*q+Math.cos(i)*.43,z*(1.46-q*.56),2.52,2.24+.4*q,2.42,palette[q])
   }
   for(let j=0;j<4;j++){
    const f=j*.21+.59
    put(tuft,x*f,3.86+.15*i+j*.36,z*f,.51,.21,.49,0xf4f9ff)
   }
  }
  for(let i=0;i<17;i++){
   const x=Math.cos(i*1.5)*.2,z=Math.sin(i*1.5)*.2
   put(bulb,x,1.12+i*.16,z,.081,.082,.081,milk)
  }
  put(shadow,0,.168,0,5,5,1,0x1c2337,-pi/2)
  block(0,1.6,0,.78,3.2,.78)
 }
 function bench(){
  for(const x of [-.85,.85])put(box,x,.51,0,.12,.75,.63,ink)
  for(let i=0;i<4;i++)put(box,0,.86,i*.16-.23,2.28,.09,.14,0xb35d41)
  for(let j=0;j<3;j++)put(box,0,.99+j*.16,-.33,2.28,.14,.085,0xda8451)
  put(frost,0,.95,0,2.25,.1,.58,0xe1e9ff)
  put(post,1.81,.84,0,.64,1.36,.64,metal);put(post,1.81,1.51,0,.69,.16,.69,ink)
  put(shadow,.4,.173,0,6,2.65,1,0x141931,-pi/2)
 }
 function arcade(x:number,z:number,yaw:number,count:number,start:number,depth=5,upper=true){
  frame(x,z,yaw)
  for(let j=0;j<count;j++){
   const u=(j-(count-1)/2)*8,i=(j+start)%8,col=shops[i][1]
   const floors=upper?1+(i*7)%3:0,top=4.54+3.16*floors
   put(box,u,top/2,-depth/2,7.99,top,depth,[0x925451,0xc18a69,0x704152,0x3c5965][i%4])
   block(u,top/2,-depth/2,7.95,top,depth)
   put(box,u,2.19,.031,7.95,4.22,.15,ink)
   put(store[i],u,2.23,.13,7.79,3.99,1)
   for(const q of [-3.89,3.89])put(box,u+q,2.23,.18,.2,4.31,.22,metal)
   for(let k=0;k<13;k++){
    const color=k%2?0xffdaa2:col
    put(box,u-3.6+k*.6,3.12,.785,.61,.118,1.48,color,.38)
    put(soft,u-3.6+k*.6,2.79,1.45,.61,.295,.134,color)
   }
   put(frost,u,3.22,.774,7.83,.13,1.42,0xeef5ff,.38)
   put(box,u,4.42,.14,8.05,.25,.61,ink)
   if(j%2===0){
   put(box,u-2.88,4.5,1.32,.11,.12,2.68,ink)
   put(blade[i],u-2.88,3.69,1.97,1.49,1.49,1,0xffffff,0,-pi/2)
   put(blade[i],u-2.867,3.69,1.97,1.49,1.49,1,0xffffff,0,pi/2)
   }
   put(pool,u,.185,1.34,9,6,1,0xffd9b3,-pi/2)
   for(let f=0;f<floors;f++){
    const y=6.11+3.16*f
    for(const q of [-2.54,0,2.54]){
     const litWindow=(i+f+Math.round(q))%3!==0
     put(box,u+q,y,.068,1.63,2.19,.22,ink)
     put(lightbox,u+q,y,.19,1.41,1.96,.035,litWindow?i%2?0xffcc86:0xffae68:0x284163)
     put(box,u+q,y,.225,.087,2.06,.08,ink)
     put(box,u+q,y+.39,.23,1.45,.1,.08,ink)
     put(box,u+q,y-1.13,.18,1.95,.18,.52,0xc78f79)
    }
   }
   put(box,u,top,.035,8.04,.28,.88,ink)
   put(frost,u,top+.18,.03,8.056,.21,.85,0xf2f6ff)
  }
 }
 // Build frontages along existing sidewalks. Keep park entries, ramps and metro stairs open.
 arcade(106.4,-46,pi/2,7,0,6)
 arcade(133.8,-47,-pi/2,4,3,1.5,false)
 arcade(133.8,-22,-pi/2,2,6);arcade(133.8,-71,-pi/2,2,2)
 arcade(-38,16.8,pi,2,3,6);arcade(-27,-16.8,0,4,0)
 arcade(86,-17.1,0,4,3,2,false)
 arcade(84,16.85,pi,5,1,5);arcade(133.8,55,-pi/2,5,3)
 arcade(106.4,-137,pi/2,6,6)
 arcade(154,-76.2,pi,3,2);arcade(205,-76.2,pi,5,2)
 arcade(154,-16.9,0,3,4);arcade(205,-16.9,0,5,4)
 arcade(-76,78.3,0,5,6);arcade(86,78.3,0,5,0)
 // Open the Shopify forecourt to Viger. Keep a truck-width central aisle.
 frame(-36,75)
 for(let j=-6;j<=6;j++)for(let k=-1;k<=1;k++)
  put(box,j*2.85,.153,k*2.9,2.83,.013,2.88,(j+k)%2?0xa4a7ac:0x979da4)
 for(const s of [-1,1]){
  frame(-36+s*14.6,73.4);bench()
  frame(-36+s*17.4,76.5);tree(3)
  put(box,0,.32,0,2.42,.36,2.42,0x354654)
  put(frost,0,.56,0,2.43,.12,2.43,0xecf5ff)
 }
 // Compressed downtown blocks. Local Z points out through the storefront.
 function lettering(text:string,y:number,width:number,base='#172a3b',height=.94){
  const face=batch(pane,new T.MeshBasicMaterial({map:texture(1024,128,c=>{
   c.fillStyle=base;c.fillRect(0,0,1024,128)
   c.fillStyle='#faf9ef';c.textAlign='center';c.font='bold 86px Arial';c.fillText(text,512,95,967)
  })}))
  put(face,0,y,.31,width,height,1)
 }
 function podium(w:number,h:number,depth:number,color:number){
  put(box,0,h/2,-depth/2,w,h,depth,color)
  block(0,h/2,-depth/2,w,h,depth)
  put(box,0,h,.02,w+.32,.34,.6,ink)
  put(frost,0,h+.21,.02,w+.32,.16,.6,0xe7f1ff)
 }
 // Viger. A suspended multicolour glass screen above recessed entry bays.
 frame(181,78.35,0)
 podium(54,15,6,0x193145)
 const spectrum=[0x20a689,0xf8cd32,0xf37c24,0xd34152,0xa72c72,0x5f6099,0x46b5c8,0x91c97d]
 for(let i=0;i<27;i++){
  const x=i*2-26
  for(let k=0;k<5;k++){
   const hue=spectrum[(Math.floor((i+2*k)/3)+k*3)%8]
   put(box,x,5.68+2.04*k,.12+.06*k,1.93,1.96,.2,hue)
   put(lightbox,x-.81,5.68+2.04*k,.23+.06*k,.065,1.88,.03,0xb1d2d9)
  }
  put(box,x,2,.02,1.89,3.95,.12,i%4?0x31596a:0x9fb7b8)
  if(i%3===0)put(post,x,2.24,.56,.36,4.48,.36,0xb9c5c9)
 }
 put(box,0,4.42,1,54,.34,2.39,0xd7e2e4)
 lettering('PALAIS DES CONGRÈS',3.73,13,'#162d3e',1.17)
 // René-Lévesque. A glazed commercial podium with stepped green curtain walls.
 frame(38,-16.85,0)
 podium(51,8,5,0x294c50)
 for(let i=-11;i<=11;i++){
  put(box,i*2.2,3.45,.12,2.08,6.65,.16,i%3?0x345968:0x62828d)
  put(box,i*2.2-1.07,3.5,.22,.13,6.8,.23,0xb2b7af)
 }
 for(let n=0;n<3;n++){
  const w=39-n*5,z=-3-n*2
  put(box,0,14+12*n,z-5,w,12,10,0x286267)
  for(let j=0;j<4;j++)put(box,0,8.35+n*12+j*3,z,w,.49,.27,0xa4c2bd)
  for(let j=0;j<=18;j++)put(box,(j/18-.5)*w,14+12*n,z,.12,12,.25,0x88ada4)
 }
 lettering('ÉDIFICE JEAN-LESAGE',7.36,11)
 // De Bleury. Pale carved stone opposite closely spaced dark vertical mullions.
 for(const side of [-1,1]){
  frame(side*9.42,-48,-side*pi/2)
  podium(50,19,4,side===1?0xc5c0af:0x162636)
  for(let i=0;i<18;i++){
   const x=(i-8.5)*2.74
   put(box,x,2.4,.1,2.45,4.44,.15,0x274458)
   if(side<0){
    put(box,x,11.67,.1,2.57,13.7,.16,i%3?0x2b495e:0x415d6b)
    put(box,x-1.31,10,.21,.089,17.7,.19,0x9ba7ac)
   }else for(let j=0;j<4;j++){
    put(box,x,6.8+3.29*j,.095,1.52,2.27,.24,0x294153)
    put(box,x,5.69+3.29*j,.26,1.83,.22,.48,0xe0dac9)
   }
  }
  put(box,0,5.08,.46,50,.28,1.08,side<0?ink:0x958878)
  if(side>0)lettering('ESPACE DANSE',4.29,8.75)
 }
 // Sainte-Catherine. Closely spaced retail bays and grey paving at the crossing.
 arcade(-57,-76,pi,10,4,3);arcade(54,-76,pi,9,3,3)
 for(const x of [-61,52]){
  frame(x,-80.09,0)
  for(let i=-12;i<=12;i++){
   put(box,3.1*i,.031,-.6,3.06,.04,1.1,i%3===0?0x77838a:0x899498)
   if(i%3===0)put(post,3.1*i,.61,0,.15,1.08,.15,ink)
  }
 }
 for(const [x,z,yaw,label] of [[-7,80,pi,'AV. VIGER O.'],[131,-14,pi/2,'RUE DE BLEURY'],[-7,-78,0,'STE-CATHERINE O.'],[-8,14,pi/2,'RENÉ-LÉVESQUE O.']] as const){
  frame(x,z,yaw);put(post,0,1.97,0,.107,3.82,.107,ink)
  lettering(label,3.43,3.27,'#114459',.55)
 }
 // Narrower connecting streets cross the raised blocks. Local -Z runs
 // from the start of the approach to the far curb.
 function link(x:number,z:number,yaw:number,length:number,width:number){
  frame(x,z,yaw)
  put(box,0,.163,-length/2,width,.02,length,0x414452)
  put(frost,0,.178,-length/2,width,.01,length,0x8392a4)
  for(const side of [-1,1]){
   put(box,side*(width/2-.33),.19,-length/2,.094,.01,length,0xe2dccd)
   for(let j=0;j<7;j++)put(box,(j-3)*1.21,.2,side===1?-1.53:-length+1.53,.64,.01,2.45,0xe1e0d6)
  }
  for(let j=6;j<length-4;j+=5.3)put(box,0,.19,-j,.15,.012,2.5,0xe6bb52)
 }
 link(176,-12.8,0,67.5,10)
 link(54,82.1,0,69.3,10)
 link(129.9,24,-pi/2,101.2,9.6)
 // Paired street blades at the corners, readable in both driving directions.
 for(const [x,z,across,along] of [
  [-120,0,'RENÉ-LÉVESQUE O.','PEEL'],[0,0,'RENÉ-LÉVESQUE O.','ROBERT-BOURASSA'],
  [120,0,'RENÉ-LÉVESQUE O.','DE BLEURY'],[240,0,'RENÉ-LÉVESQUE O.','SAINT-URBAIN'],
  [0,-90,'SAINTE-CATHERINE O.','ROBERT-BOURASSA'],[120,-90,'SAINTE-CATHERINE O.','DE BLEURY'],
  [176,-90,'SAINTE-CATHERINE O.','JEANNE-MANCE'],[240,-90,'SAINTE-CATHERINE O.','SAINT-URBAIN'],
  [0,-180,'DE MAISONNEUVE O.','ROBERT-BOURASSA'],[120,-180,'DE MAISONNEUVE O.','DE BLEURY'],
  [120,24,'DE LA GAUCHETIÈRE O.','DE BLEURY'],[120,90,'VIGER O.','DE BLEURY'],
  [54,90,'VIGER O.','DU SQUARE-VICTORIA'],[0,90,'VIGER O.','ROBERT-BOURASSA']
 ] as const){
  const px=x+(x===54||x===176||x===0?6.45:10.6),pz=z+(z===90?-8.55:z===0?13.55:z===24?5.6:10.6)
  frame(px,pz);put(post,0,1.83,0,.098,3.65,.098,ink)
  for(let i=0;i<4;i++){
   frame(px,pz,i*pi/2)
   lettering(i%2?across:along,i%2?3.64:3.05,3.72,'#184254',.55)
  }
 }
 // Across Viger, the southern blocks and service garage face the avenue.
 for(const x of [-59,58,180]){
  arcade(x,101.9,pi,11,Math.abs(x)%7,5)
  for(let j=-2;j<=2;j++){
   frame(x+18*j,99,pi);lamp()
   frame(x+18*j+6,99,pi);if(j%2)bench();else tree(j+3)
  }
 }
 frame(-101,-103,0)
 podium(16,5.6,3,0x163c4a)
 for(const x of [-4,4]){
  put(box,x,2,.06,6.92,3.85,.14,ink)
  for(let k=0;k<10;k++)put(box,x,.38+k*.34,.19,6.68,.31,.12,k===7?0x91c9de:0x6b8394)
 }
 lettering('GARAGE  •  MTL',4.77,10,'#073b40',1.4)
 // The GLB sidewalk is actually the entire block. A separate apron of scoring,
 // granite edging and curb joints keeps the walk distinct from building setbacks.
 const walkWidth=3.2
 const flags=batch(pane,new T.MeshLambertMaterial({map:texture(512,512,c=>{
  c.fillStyle='#adafb0';c.fillRect(0,0,512,512)
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   c.fillStyle=['#bcbdbb','#c6c5c0','#c1c1bc','#c5c5c3'][i*2+j]
   c.fillRect(i*256+1,j*256+1,254,254)
   c.strokeStyle='#a1a4a3';c.lineWidth=2
   c.strokeRect(i*256+2,j*256+2,252,252)
  }
  for(let i=0;i<6500;i++){
   c.fillStyle=i%2?'#353d4524':'#ffffff44'
   c.fillRect(i*83%512,Math.floor(Math.sin(i*7)*253)+256,1.6,1.6)
  }
 })}))
 function cleared(x:number,z:number){
  return (z>78&&z<84&&Math.abs(x+36)<11)||(Math.abs(x+19)<6&&z>10&&z<19)||(Math.abs(x-15)<6&&z< -96&&z> -111)||
   (Math.abs(x-176)<7&&z<0&&z>-88)||(Math.abs(x-54)<8&&z>0&&z<90)||
   (x>120&&x<240&&Math.abs(z-24)<7)||(Math.abs(x-139)<7&&z< -96&&z> -112)
 }
 // Fixtures along both sides of every block.
 for(const b of map.boxes.filter(b=>b.id.startsWith('Curb'))){
  const [x,,z]=b.center,[w,,d]=b.halfExtents
  for(const sign of [-1,1])for(const streetX of [true,false]){
   const half=streetX?w:d
   const length=2*half-(streetX?0:2*walkWidth)
   const count=Math.round(length/walkWidth),pitch=length/count
   frame(streetX?x:x+sign*w,streetX?z+sign*d:z,streetX?(sign>0?0:pi):sign*pi/2)
   for(let j=0;j<count;j++){
    const u=(j+.5)*pitch-length/2
    put(flags,u,.156,-walkWidth/2,pitch,walkWidth,1,0xffffff,-pi/2)
   }
   for(let j=0;j<count*2;j++){
    put(box,(j+.5)*half/count-half,.084,0,half/count-.017,.166,.22,0xc6c9c8)
   }
   put(box,0,.155,-walkWidth,length,.009,.11,0x6d767c)
   const reach=half-6
   const slots=Math.round(reach*2/19)
   for(let j=0;j<=slots;j++){
    const along=(j/slots*2-1)*reach
    const px=streetX?x+along:x+sign*(w-.42),pz=streetX?z+sign*(d-.42):z+along
    if(cleared(px,pz))continue
    if(Math.abs(px+90)<3&&Math.abs(pz-12)<2)continue
    frame(px,pz,streetX?(sign>0?0:pi):sign*pi/2)
    lamp()
    if(j===slots)continue
    const a=along+reach/slots
    const tx=streetX?x+a:x+sign*(w-.94),tz=streetX?z+sign*(d-.94):z+a
    if(cleared(tx,tz))continue
    if((Math.abs(tx-130)<4&&tz>-64&&tz< -30)||(tz> -104&&tz< -96&&tx< -10))continue
    frame(tx,tz,streetX?(sign>0?0:pi):sign*pi/2)
    if(j%3===1)bench();else tree(Math.abs(Math.floor(tx+tz)))
   }
  }
 }
 // Signals over the main crossings and small hydrants beside the curb.
 function signal(x:number,z:number,yaw:number){
  frame(x,z,yaw)
  put(post,0,3.76,0,.21,7.42,.21,ink)
  put(post,2.67,7.07,0,.14,5.43,.14,ink,0,0,pi/2)
  put(soft,5.23,6.29,0,.72,1.99,.48,ink)
  put(soft,5.23,6.29,.22,.65,1.9,.12,0xba752b)
  for(let n=0;n<3;n++){
   put(bulb,5.23,6.86-n*.56,.32,.45,.45,.18,n===2?0x8fffb2:0x361e32)
   put(soft,5.23,7.13-n*.56,.45,.61,.075,.41,ink)
  }
  block(0,3.57,0,.22,7.14,.22)
 }
 signal(109,-77,0);signal(131,-16,pi)
 for(const x of [-9,107,228])signal(x,-14,-pi/2)
 for(const x of [-81,-35,31,75,160]){
  frame(x,14.35)
  put(post,0,.68,0,.45,1.03,.45,0xc42d27)
  put(post,0,1.08,0,.51,.13,.51,0xffaf34)
  put(soft,0,1.27,0,.43,.32,.43,0xe33b30)
  put(post,0,.8,0,.22,.71,.22,0xc42d27,0,0,pi/2)
 }
 // Strings of bulbs sag between tall supports. Alternate amber and warm white.
 function garland(x:number,z:number,yaw:number,span:number,seed:number){
  frame(x,z,yaw)
  for(const s of [-1,1])put(post,s*span/2,4,0,.12,8,.12,ink)
  for(let n=0;n<36;n++){
   const t=n/36-.5,h=6.38+t*t*6.5+.32*Math.cos(seed)
   put(box,(t+1/72)*span,h+.18*t,0,span/36+.04,.039,.04,ink,0,0,Math.atan(13*t/span))
   put(bulb,t*span,h-.104,0,.142,.197,.142,n%3?milk:0xff9347)
   put(halo,t*span,h-.1,0,.84,.84,1)
  }
 }
 for(const z of [-24,-43,-64,-114,-134,-155])garland(120,z,0,21,z)
 for(const x of [-96,-67,-37,6,148,178,214])garland(x,0,pi/2,27,x)
 const summer=new T.Group(),winter=new T.Group()
 root.add(summer,winter)
 for(const b of batches){
  blocks(b.season===1?summer:b.season===2?winter:root,b.shape,b.mat,b.poses,b.colors)
 }
 const sky=new T.Mesh(new T.SphereGeometry(350,32,18),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{cold:{value:0}},
  vertexShader:`varying vec3 dir;void main(){dir=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;uniform float cold;void main(){
   float h=normalize(dir).y;vec3 horizon=mix(vec3(.70,.82,.9),vec3(.68,.76,.87),cold);
   vec3 zenith=mix(vec3(.088,.295,.56),vec3(.048,.083,.245),cold);
   gl_FragColor=vec4(mix(horizon,zenith,smoothstep(-.02,.48,h)),1.);
   #include <colorspace_fragment>
  }`
 }))
 sky.renderOrder=-100;scene.add(sky)
 const warm=[0,1,2,3].map(()=>new T.PointLight(0xffebcd,36,11,1.65))
 scene.add(...warm)
 return {
  season(cold:boolean){
   winter.visible=cold;summer.visible=!cold
   sky.material.uniforms.cold.value=Number(cold)
   scene.fog=new T.FogExp2(cold?0xb4c6de:0xb7cce0,cold?.0076:.006)
  },
  follow(pos:T.Vector3,camera:T.Vector3){
   sky.position.copy(camera)
   lamps.sort((a,b)=>a.distanceToSquared(pos)-b.distanceToSquared(pos))
   for(let i=0;i<warm.length;i++)warm[i].position.copy(lamps[i])
  }
 }
}
