import * as T from 'three'
import {missions} from './missionPack'
import {saucer,transit} from './cinemaProps'
import {sites} from './repair/surface'
import {sfx} from './music'

// Staged on the road the player leaves, not on a timer in a different district.
export function events(scene:T.Scene,pickup:T.Group){
 const root=new T.Group(),works=new T.Group(),blocks=new T.Group(),ship=saucer()
 const {bus,wheels}=transit()
 const model=pickup.clone();model.visible=true;model.rotation.copy(pickup.rotation)
 works.add(model);works.rotation.y=-Math.PI/2
 const orange=new T.MeshBasicMaterial({color:0xffad0d})
 const light=new T.Mesh(new T.BoxGeometry(1.21,.25,.32),orange)
 light.position.set(0,2.39,-.6);works.add(light)
 const sign=document.createElement('canvas');sign.width=512;sign.height=128
 const c=sign.getContext('2d')!
 c.fillStyle='#ffba17';c.fillRect(0,0,512,128);c.fillStyle='#0b192f';c.font='900 78px sans-serif';c.fillText('VOIRIE',94,92)
 const texture=new T.CanvasTexture(sign);texture.colorSpace=T.SRGBColorSpace
 const plate=new T.Mesh(new T.PlaneGeometry(1.9,.48),new T.MeshBasicMaterial({map:texture}))
 plate.position.set(0,1.29,3.38);works.add(plate)
 const brickGeo=new T.BoxGeometry(.86,.46,.46),brickMat=new T.MeshStandardMaterial({color:0xd44723})
 const bricks=Array.from({length:9},(_,i)=>{
  const mesh=new T.Mesh(brickGeo,brickMat)
  blocks.add(mesh)
  const cargo=mesh.clone()
  cargo.position.set(i%3*.59-.59,1.59+Math.floor(i/3)*.42,2.21)
  cargo.scale.x=.65;works.add(cargo)
  return {mesh,cargo,hit:false}
 })
 const ice=new T.Mesh(new T.PlaneGeometry(22,5),new T.MeshStandardMaterial({color:0x9cdaf7,roughness:.15,transparent:true,opacity:.67}))
 ice.rotation.x=-Math.PI/2
 const glow=new T.PointLight(0x53fbff,31,9)
 root.add(works,blocks,ship,bus,ice,glow);scene.add(root)
 let last=-1,age=0,x=0,z=0,iced=false,hits=0
 function advance(turn:number,p:T.Vector3,dt:number){
  const incident=missions[turn%missions.length].incident
  const target=sites[turn%sites.length]
  if(turn!==last){
   last=turn;age=hits=0
   x=p.x;z=p.z
   bricks.forEach(b=>b.hit=false)
  }
  age+=dt
  works.visible=incident==='bricks'&&age<8
  blocks.visible=incident==='bricks'&&age<10
  ship.visible=glow.visible=incident==='ufo'
  ice.visible=incident==='ice'
  bus.visible=incident==='bus'&&turn>0||turn%missions.length===13
  iced=false
  let hit=false
  if(blocks.visible){
   works.position.set(x+17+age*12,.07,z)
   light.visible=age%1<.55
   for(const [i,b] of bricks.entries()){
    const when=.35+i*.49,t=age-when
    b.cargo.visible=t<0
    b.mesh.visible=!b.hit&&t>=0&&t<5
    if(!b.mesh.visible)continue
    const h=t<.64?1.9-4*t*t:.23+.84*Math.abs(Math.sin((t-.64)*8))*Math.exp(-2*(t-.64))
    b.mesh.position.set(x+13.4+when*12+Math.min(1,t)*3.2,h,z+1.33*Math.sin(4.1*i))
    b.mesh.rotation.set(0,i+Math.min(t,1.4)*4,Math.min(t,1)*Math.PI*2)
    if(b.mesh.position.distanceToSquared(p)<3.75&&h<1.65){
     hit=b.hit=true;hits++;sfx('cone')
    }
   }
  }
  if(ship.visible){
   const a=T.MathUtils.smoothstep(age,0,1.7)
   ship.position.set(target.x+6,1.04+18*(1-a),target.z-4.8)
   ship.rotation.set(.11,Math.min(age,1.8)*4,-.25)
   glow.position.copy(ship.position).y+=1
   if(age>=1.7&&age-dt<1.7)sfx('pothole_hit')
  }
  if(ice.visible){
   ice.position.set(target.x-20,.031,target.z+2.4)
   iced=Math.abs(p.x-ice.position.x)<11&&Math.abs(p.z-ice.position.z)<2.5
  }
  if(bus.visible){
   bus.position.set(-124+age*8%380,.04,target.z-5.9)
   for(const w of wheels)w.rotation.z=-8*age/.537
  }
  return hit
 }
 const moving=[
  {id:-1,p:works.position,angle:-Math.PI/2,speed:12,halfLength:3.39,halfWidth:1.61,object:works},
  {id:-2,p:bus.position,angle:-Math.PI/2,speed:8,halfLength:4.72,halfWidth:1.4,object:bus}
 ]
 return {moving,root,advance,iced:()=>iced,state:()=>({incident:missions[Math.max(0,last)%missions.length].incident,age,hits,ship:ship.visible,bricks:bricks.filter(b=>blocks.visible&&b.mesh.visible).length})}
}
