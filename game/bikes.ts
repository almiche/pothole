import * as T from 'three'

// Local +X is the front wheel. Each batch shares geometry across the fleet.
// Only the nearby moving riders need fresh matrices each frame.
const pi=Math.PI,V=T.Vector3,up=new V(0,1,0)
const black=0x121b2a,metal=0xc3d1d7,ruby=0xe41e41,white=0xfffbeb
const colors=[0xff5726,0x1676ce,0xf5d437,0x16bd96,0xbc4ea5,0x3f55a3,0xd83852]
const skin=[0xb46d44,0xf2b082,0x723b2a,0xed9567,0x9c5235]
const rubber=new T.TorusGeometry(.317,.029,7,30)
const rim=new T.TorusGeometry(.288,.012,5,30)
const oval=new T.SphereGeometry(1,12,8)
const rod=new T.CylinderGeometry(1,1,1,8)
const cube=new T.BoxGeometry()
const paint=new T.MeshLambertMaterial()
const shade=new T.MeshBasicMaterial({transparent:true,opacity:.36,depthWrite:false})
const textCanvas=document.createElement('canvas')
textCanvas.width=512;textCanvas.height=198
const pen=textCanvas.getContext('2d')!
pen.fillStyle='#fffaf3';pen.fillRect(0,0,512,198)
pen.font='italic 1000 168px Arial';pen.fillStyle='#101c2b';pen.fillText('BI',48,158)
pen.fillStyle='#e4243c';pen.fillText('X',211,158);pen.fillStyle='#101c2b';pen.fillText('I',337,158)
pen.fillStyle='#e4243c';pen.beginPath();pen.arc(431,138,20,0,pi*2);pen.fill()
const label=new T.CanvasTexture(textCanvas);label.colorSpace=T.SRGBColorSpace;label.anisotropy=4
const sign=new T.MeshBasicMaterial({map:label})

export function fleet(parent:T.Group,count:number,dynamic:boolean){
 const origin=new T.Matrix4(),node=new T.Object3D(),color=new T.Color()
 const batches:T.InstancedMesh[]=[]
 function batch(shape:T.BufferGeometry,n:number,material:T.Material=paint){
  const part=new T.InstancedMesh(shape,material,count*n)
  part.count=0;part.frustumCulled=!dynamic
  if(dynamic)part.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(part);batches.push(part)
  return (c:number)=>{
   node.updateMatrix()
   part.setMatrixAt(part.count,node.matrix.premultiply(origin))
   part.setColorAt(part.count++,color.setHex(c))
  }
 }
 const tire=batch(rubber,2),ring=batch(rim,2),line=batch(rod,60),solid=batch(cube,15)
 const sphere=batch(oval,32),logo=batch(new T.PlaneGeometry(),3,sign),shadow=batch(oval,1,shade)
 function place(x:number,y:number,z:number,yaw:number,lean=0){
  origin.makeRotationFromEuler(new T.Euler(lean,yaw,0,'YXZ')).setPosition(x,y,z)
 }
 function form(draw:(c:number)=>void,c:number,x:number,y:number,z:number,w:number,h:number,d:number,angle=0,yaw=0){
  node.position.set(x,y,z);node.scale.set(w,h,d);node.rotation.set(0,yaw,angle);draw(c)
 }
 function ball(c:number,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
  form(sphere,c,x,y,z,w,h,d,angle)
 }
 function bar(c:number,r:number,x:number,y:number,z:number,X:number,Y:number,Z:number){
  node.position.set((x+X)*.5,(y+Y)*.5,(z+Z)*.5)
  const dir=axis.set(X-x,Y-y,Z-z)
  node.scale.set(r,dir.length(),r);node.quaternion.setFromUnitVectors(up,dir.normalize());line(c)
 }
 const axis=new V()
 function bike(id:number,distance:number,road:boolean,detail:boolean){
  const accent=road?colors[id%colors.length]:metal
  form(shadow,black,0,.022,0,1,.012,.27)
  for(const x of [-.54,.54]){
   form(tire,black,x,.35,0,1,1,road?.74:1.24)
   form(ring,road?metal:0x8699ad,x,.35,0,1,1,1)
   if(detail)for(let i=0;i<5;i++){
    const a=i*pi/5-distance/.346,dx=Math.cos(a)*.29,dy=Math.sin(a)*.29
    bar(0x8997a0,.006,x+dx,.35+dy,0,x-dx,.35-dy,0)
   }
   ball(black,x,.35,0,.042,.042,.063)
  }
  bar(accent,.027,-.54,.35,0,-.18,.88,0)
  bar(accent,.032,-.54,.35,0,-.04,.32,0)
  bar(accent,.036,-.04,.32,0,-.2,.93,0)
  bar(accent,road?.037:.083,-.04,.32,0,.42,.79,0)
  if(road)bar(accent,.027,-.17,.82,0,.41,.83,0)
  bar(black,.027,-.18,.86,0,-.21,1,0)
  ball(black,-.19,.985,0,.135,.048,.1)
  bar(accent,.034,.54,.35,0,.38,.96,0)
  ball(black,-.04,.32,0,.102,.102,.046)
  if(road){
   bar(black,.021,.38,.94,0,.52,.97,0);bar(black,.021,.52,.97,-.22,.52,.97,.22)
   for(const s of [-.21,.21]){
    bar(black,.023,.52,1,s,.59,.89,s)
    bar(black,.023,.59,.89,s,.52,.8,s)
    bar(black,.023,.52,.8,s,.38,.8,s)
   }
   bar(white,.041,.046,.535,0,.18,.666,0)
  }else{
   // Step-through frame, rear wheel skirt, basket and swept handlebars.
   ball(ruby,-.536,.535,0,.334,.19,.058)
   form(solid,black,-.55,.73,0,.49,.042,.16)
   bar(black,.035,.395,.86,0,.33,1.12,0)
   bar(black,.029,.33,1.12,-.29,.33,1.12,.29)
   for(const s of [-1,1]){
    form(logo,0xffffff,-.54,.552,s*.061,.394,.142,1,0,s<0?pi:0)
    bar(black,.021,.48,1.12,s*.21,.52,.92,s*.18)
    bar(black,.021,.81,1.12,s*.21,.79,.92,s*.18)
    bar(black,.021,.48,1.12,s*.21,.81,1.12,s*.21)
   }
   form(solid,black,.65,.93,0,.34,.06,.39)
   form(solid,0x324154,.8,1.02,0,.05,.21,.42)
   form(solid,0xfff6ba,.83,1.02,0,.035,.065,.17)
   form(solid,ruby,-.845,.69,0,.076,.056,.083)
  }
 }
 function rider(id:number,distance:number,road:boolean,cold:boolean,detail:boolean,team:number){
  const phase=distance/(road?.99:.73)+id*1.83
  const coat=colors[(road?team:id)%colors.length],face=skin[id%skin.length]
  const pants=road?0x14243b:0x214062,helmet=road?(id%3?white:coat):colors[(id+3)%colors.length]
  const bob=Math.cos(phase*2)*.013,shoulder=road?.244:.023,sy=(road?1.399:1.59)+bob
  const hx=shoulder+(road?.169:.082),hy=sy+(road?.171:.21)
  ball(pants,-.18,1.063,0,.175,.124,.165)
  ball(coat,(shoulder-.18)/2,(sy+1.08)/2,0,cold?.188:.15,road?.342:.355,.199,road?-.91:-.37)
  ball(coat,shoulder,sy,0,.139,.145,.221)
  if(!road){
   ball(black,-.282,1.34,0,.122,.209,.154,-.29)
   form(solid,0xffc946,-.402,1.36,0,.024,.042,.194,-.3)
  }
  bar(face,.068,shoulder,sy,0,hx,hy,0)
  ball(face,hx,hy,0,.163,.192,.159)
  ball(face,hx+.153,hy-.019,0,.044,.038,.046)
  ball(helmet,hx-.015,hy+.126,0,road?.224:.188,.119,.19)
  if(detail){
   ball(black,hx-.012,hy+.064,0,.191,.033,.186)
   for(const z of [-.075,.075])ball(black,hx-.03,hy+.228,z,.107,.013,.021)
   ball(0x27374b,hx+.075,hy+.023,0,.118,.054,.166)
   ball(0x72d7e7,hx+.162,hy+.034,0,.035,.018,.103)
  }
  for(const side of [-1,1]){
   const z=side*.112,elbowX=road?.33:.037,elbowY=road?1.167:1.278
   bar(coat,.073,shoulder,sy,side*.167,elbowX,elbowY,side*.25)
   bar(cold?coat:face,.054,elbowX,elbowY,side*.25,road?.52:.33,road?1:1.12,side*.222)
   ball(black,road?.52:.33,road?1:1.12,side*.222,.064,.057,.062)
   // Two equal leg segments constrained by the hip and the rotating pedal.
   const px=-.04+.176*side*Math.cos(phase),py=.32-.176*side*Math.sin(phase)
   const dx=px-.04+.18,dy=py+.09-1.065
   const k=Math.sqrt(Math.max(0,.445**2/(dx*dx+dy*dy)-.25))
   const x=-.18+dx*.5-dy*k,y=1.065+dy*.5+dx*k
   bar(metal,.019,-.04,.32,z,px,py,z)
   bar(pants,.091,-.18,1.065,z,x,y,z)
   ball(pants,x,y,z,.085,.084,.089)
   bar(road&&!cold?face:pants,.061,x,y,z,px-.04,py+.09,z)
   ball(road?white:black,px+.008,py+.052,z,.127,.052,.076)
  }
 }
 function docks(seed:number,cold:boolean){
  place(0,0,0,0)
  form(solid,0x344052,0,.071,0,8.4,.122,1.84)
  for(let i=0;i<8;i++){
   const x=i*.94-2.79
   const full=(i+seed)%4!==0
   place(x,0,.59,0)
   form(solid,black,0,.43,0,.3,.7,.3)
   form(solid,metal,0,.81,0,.32,.2,.33)
   form(solid,full?0xea3043:0x24f293,0,.841,-.18,.136,.046,.023)
   if(full){place(x,.13,-.07,-pi/2);bike(i,0,false,false)}
  }
  place(-3.78,0,0,0)
  form(solid,black,0,1.24,0,.61,2.25,.54)
  form(solid,ruby,0,2.42,0,1.14,.51,.72)
  form(solid,0x98e6ef,0,1.55,-.285,.433,.56,.04)
  for(const s of [-1,1]){
   form(logo,0xffffff,0,2.42,.365*s,1.06,.417,1,0,s>0?0:pi)
   form(logo,0xffffff,.58*s,2.42,0,.7,.31,1,0,s*pi/2)
  }
  form(solid,cold?white:0x293654,0,2.739,0,1.31,.125,.92,.075)
  if(cold)for(let i=0;i<9;i++)ball(0xe3f5ff,.24+i*.93,.155,.82,.62,.165,.29)
 }
 function finish(){
  for(const b of batches){
   if(b.count>b.instanceMatrix.count)throw Error('Bike instance capacity')
   b.visible=b.count>0;b.instanceMatrix.needsUpdate=true
   if(b.instanceColor)b.instanceColor.needsUpdate=true
  }
 }
 return {place,bike,rider,docks,finish,clear(){for(const b of batches)b.count=0}}
}
