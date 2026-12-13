import * as THREE from 'three'
import {roundel} from './metro'
import iron from './iron.json'

// Each half-block has one opaque atlas batch and a separate snow cap batch.
// Geometry is authored in local metres, +Z towards the curb.
function paint(){
 const sheet=document.createElement('canvas')
 sheet.width=1024;sheet.height=512
 const c=sheet.getContext('2d')!
 c.fillStyle='white';c.fillRect(0,0,1024,512)
 function rect(x:number,y:number,w:number,h:number,col:string){
  c.fillStyle=col;c.fillRect(x,y,w,h)
 }
 for(let i=0;i<3;i++){
  const X=i*256
  rect(X,0,256,256,'#76626b')
  const height=i===1?32:16
  for(let y=0;y<256;y+=height)for(let j=-1;j<6;j++){
   const w=height*3,x=X+j*w+(y/height%2)*w/2
   const a=Math.max(X,x),b=Math.min(X+256,x+w-1.5)
   if(b>a)rect(a,y,b-a,height-1.5,['#b66550','#b3a5a1','#803d48'][i])
   if(b>a)rect(a,y,b-a,height-2,'rgba(45,23,40,'+(.14+.13*Math.sin(y*7+j*2))+')')
  }
 }
 for(let j=0;j<3;j++){
  const x=j*128,g=c.createLinearGradient(0,256,0,512)
  g.addColorStop(0,['#b14937','#24354e','#d47a42'][j]);g.addColorStop(1,['#ffdc88','#527694','#fff1b3'][j])
  c.fillStyle=g;c.fillRect(x,256,128,256)
  for(const k of [0,104])rect(x+k,256,24,256,'#411d4144')
  rect(x+60,256,8,256,'#222035');rect(x,324,128,9,'#222035')
  for(let k=0;k<5;k++)rect(x+4+k*23,496-(k*41%38),19,60,'#251d3f66')
 }
 function word(s:string,x:number,y:number,size:number,w:number,color='#fff1bb'){
  c.textAlign='center';c.font='900 '+size+'px sans-serif';c.fillStyle=color;c.fillText(s,x,y,w)
 }
 rect(384,256,640,128,'#922937')
 rect(384,262,640,5,'#ffc65c');rect(384,372,640,5,'#ffc65c')
 word('DÉPANNEUR',544,348,76,302)
 rect(704,256,320,128,'#086360');word('BAGELS',864,349,79,290)
 rect(384,384,256,128,'#122139');word('OUVERT',512,466,53,234,'#ffad65')
 rect(640,384,384,128,'#131f2c');roundel(c,640,384,128);word('MÉTRO',896,470,65,232,'white')
 rect(768,0,128,192,'#ab3035');word('DÉP',832,114,95,119);word('7 h – 23 h',832,169,40,115)
 rect(896,0,128,192,'#086360');word('BAGEL',960,114,81,119);word('AU FOUR',960,169,39,115)
 const tex=new THREE.CanvasTexture(sheet);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4
 return tex
}

export function installMontreal(scene:THREE.Scene){
 const material=new THREE.MeshBasicMaterial({map:paint(),vertexColors:true})
 const snow=new THREE.Group(),root=new THREE.Group()
 root.name='Le tournant • Montréal';root.add(snow);scene.add(root)
 const ink=0x15182c,cream=0xe4b68b,petrol=0x20515a,white=0xffffff
 const color=new THREE.Color(),normal=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3()
 const cube=new THREE.BoxGeometry()
 type Point=[number,number,number]
 function chunk(centres:number[],side:number,cold:boolean){
  const origin=new THREE.Vector3()
  const pos:number[]=[],uv:number[]=[],rgb:number[]=[]
  let X=0
  const Z=side===1?-17.38:16.29
  function tri(p:Point,q:Point,r:Point,col:number,light=0){
   origin.set(...p)
   normal.crossVectors(a.set(...q).sub(origin),b.set(...r).sub(origin)).normalize()
   color.setHex(col).multiplyScalar(light||(.65+.28*normal.y-.17*normal.x*side+.08*normal.z))
   for(const v of [p,q,r]){
    pos.push(X+side*v[0],v[1],Z+side*v[2])
    rgb.push(color.r,color.g,color.b);uv.push(.94,.56)
   }
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,col:number,lit=0){
   const p=cube.attributes.position
   function corner(i:number):Point{
    const k=cube.index!.getX(i)
    return [x+w*p.getX(k),y+h*p.getY(k),z+d*p.getZ(k)]
   }
   for(let i=0;i<36;i+=3)tri(corner(i),corner(i+1),corner(i+2),col,lit)
  }
  function panel(x:number,y:number,z:number,w:number,h:number,u:number,v:number,du:number,dv:number,turn=0,light=1){
   for(const [s,t] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    pos.push(X+side*(x+(turn?0:s-.5)*w),y+(t-.5)*h,Z+side*(z-turn*(s-.5)*w))
    rgb.push(light,light,light);uv.push((u+2+s*(du-4))/1024,1-(v+2+(1-t)*(dv-4))/512)
   }
  }
  function model(id:keyof typeof iron,x:number,y:number,z:number){
   const [p,f,c]=iron[id] as [number[],number[],string[]]
   const pt=(i:number):Point=>[x+p[i*3]/1000,y+p[i*3+1]/1000,z+p[i*3+2]/1000]
   for(let i=0;i<f.length;i+=4)tri(pt(f[i]),pt(f[i+1]),pt(f[i+2]),parseInt(c[f[i+3]],16))
  }
  for(X of centres){
   const shop=X===-93||X===-87, i=Math.abs(X)%3
   const top=shop?10.45:10.98+i*.41
   if(cold){
    const planter=i===1?-2.41:2.24
    box(planter,(i===1?7.06:3.61)+.91,1.22,1.75,.19,.43,0xf3f6ff)
    box(0,top+.22,.09,8,.24,.84,0xe3eeff)
    for(const y of [3.61,7.06])box(0,y+.16,.94,6.92,.13,.5,0xe3eeff)
    model('drift',shop?-2.5:2.2,.17,1.32)
    if(!shop)for(let j=0;j<16;j++){
     const t=j*Math.PI/16
     box(1.09*Math.cos(t),.199+3.45*(j+1)/16,.32+1.09*Math.sin(t),.38,.062,.28,0xe8f3ff)
    }
    continue
   }
   box(0,top/2,-.85,7.99,top,1.69,[0x914733,0x968682,0x6a3646][i])
   for(let row=0;row<3;row++)for(let k=0;k<3;k++)
    panel((k-1)*2.66,1.8+row*3.45,0,2.66,3.45,i*256,0,256,256,0,.78)
   for(const x of [-3.85,3.85])box(x,top/2,.06,.28,top,.23,0x67515b)
   for(const y of [top-.38,top])box(0,y,.09,8,.24,.81,ink)
   for(let j=0;j<12;j++)box(-3.63+j*.66,top-.21,.27,.23,.29,.37,cream)
   box(0,.39,.08,7.96,.49,.29,0x453749)
   for(let f=0;f<3;f++){
    const y=.16+f*3.45
    if(f)model('gallery',0,y,0)
    if(f===0&&shop)continue
    if(f>0 && (i+f)%2){
     const x=i===1?-2.41:2.24
     box(x,y+.58,1.22,1.69,.31,.37,0x9b4538)
     for(let j=0;j<6;j++)box(x-.71+j*.28,y+.8+.06*(j%2),1.23,.29,.24,.28,j%3?0x33614b:0xe05150)
    }
    for(let j=0;j<3;j++){
     const x=(j-1)*2.36,door=j===1,w=door?1.28:1.65,h=door?2.68:2.12
     box(x,y+2.81-h/2,.081,w+.22,h+.19,.21,ink)
     panel(x,y+2.81-h/2,.193,w,h,128*((i+j*2+f)%3),256,128,256)
     box(x,y+2.93,.12,w+.45,.23,.39,cream)
     box(x,y+2.81-h,.16,w+.3,.14,.42,0xbe8972)
     if(door)box(x,y+.65,.215,w,1,.12,petrol)
    }
   }
   if(!shop){
    model('colimaçon',0,0,0)
    for(const x of [-3.18,3.18]){
     box(x,1.85,.96,.13,3.55,.13,ink)
     box(x,1.91,.99,.32,.44,.27,0xffce79,1.3)
     box(x,2.18,.99,.45,.13,.41,ink)
    }
   }else{
    box(0,1.88,.12,7.7,3.5,.3,petrol)
    for(let j=0;j<5;j++){
     const x=(j-2)*1.45
     panel(x,1.58,.29,1.32,2.4,j%2?0:256,256,128,256)
     if(j===2){box(x,.72,.32,1.38,.89,.14,petrol);continue}
     for(let k=0;k<3;k++){
      box(x,.6+k*.35,.32,1.34,.057,.09,ink)
      for(let t=0;t<5;t++)box(x-.51+t*.25,.73+k*.35,.33,.17,.22,.08,[petrol,0xc3492f,0xe89738,0x53384a][(j+t+k)%4])
     }
    }
    box(0,3.26,.64,7.96,.99,1.43,ink)
    panel(0,3.24,1.37,7.76,.95,X===-87?384:704,256,320,128)
    panel(1.43,2.15,.39,1.32,.66,384,384,256,128)
    const x=-3.02
    box(x,4.51,1.14,.23,1.53,2.34,ink)
    for(const s of [-1,1])panel(x+s*.12,4.51,1.16,2.24,1.43,X===-87?768:896,0,128,192,s)
   }
   if(X===-54){
    box(-2.9,4.1,1.48,.29,1.02,2.92,ink)
    for(const s of [-1,1])panel(-2.9+s*.15,4.1,1.48,2.84,.94,640,384,384,128,s)
   }
  }
  const g=new THREE.BufferGeometry()
  for(const [name,data,n] of [['position',pos,3],['color',rgb,3],['uv',uv,2]] as const)
   g.setAttribute(name,new THREE.Float32BufferAttribute(data,n))
  g.computeBoundingSphere()
  ;(cold?snow:root).add(new THREE.Mesh(g,material))
 }
 for(const winter of [false,true]){
  chunk([-101,-93],-1,winter)
  chunk([-78,-70,-62,-54],-1,winter)
  chunk([-87,-79,-71,-63],1,winter)
 }
 cube.dispose();snow.visible=false
 return {season(winter:boolean){snow.visible=winter}}
}
