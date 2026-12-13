import * as T from 'three'

const V=T.Vector3
// Coordinates match the arterial centrelines in world.json and the three
// shorter links through the raised blocks. Only junctions connect roads.
const nodes:T.Vector3[]=[],edges:[number,number][]=[]
function road(points:number[][]){
 let prev=-1
 for(const [x,z] of points){
  let i=nodes.findIndex(n=>n.x===x&&n.z===z)
  if(i<0)i=nodes.push(new V(x,0,z))-1
  if(prev>=0)edges.push([prev,i])
  prev=i
 }
}
for(const z of [-180,-90,0,90]){
 const xs=[-120,0,120,240]
 if(z>=0)xs.push(54)
 if(z===-90||z===0)xs.push(176)
 road(xs.sort((a,b)=>a-b).map(x=>[x,z]))
}
for(const x of [-120,0,120,240])road((x>=120?[-180,-90,0,24,90]:[-180,-90,0,90]).map(z=>[x,z]))
road([[54,0],[54,90]]);road([[176,-90],[176,0]]);road([[120,24],[240,24]])
const cost=nodes.map((_,i)=>nodes.map((_,j)=>i===j?0:Infinity))
const next=nodes.map(()=>nodes.map((_,j)=>j))
for(const [i,j] of edges)cost[i][j]=cost[j][i]=nodes[i].distanceTo(nodes[j])
for(const k of nodes.keys())for(const i of nodes.keys())for(const j of nodes.keys()){
 const d=cost[i][k]+cost[k][j]
 if(d<cost[i][j]){cost[i][j]=d;next[i][j]=next[i][k]}
}
function snap(p:T.Vector3){
 const point=new V(),origin=new V()
 let best=Infinity,ends=edges[0]
 for(const edge of edges){
  const [i,j]=edge
  new T.Line3(nodes[i],nodes[j]).closestPointToPoint(p,true,point)
  const d=point.distanceToSquared(p)
  if(d<best){best=d;ends=edge;origin.copy(point)}
 }
 return {ends,origin}
}
export function streets(p:T.Vector3,front:T.Vector3,target:T.Vector3){
 const a=snap(p),b=snap(target)
 if(a.ends===b.ends)return [a.origin,b.origin]
 let best=Infinity,path:T.Vector3[]=[]
 for(const start of a.ends)for(const end of b.ends){
  const to=nodes[start].clone().sub(a.origin)
  const d=to.length()+cost[start][end]+nodes[end].distanceTo(b.origin)+(to.dot(front)<-6?48:0)
  if(d>=best)continue
  best=d;path=[a.origin,nodes[start]]
  for(let i=start;i!==end;){i=next[i][end];path.push(nodes[i])}
  path.push(b.origin)
 }
 return path
}
export function guidance(root:T.Group){
 const beam=new T.CylinderGeometry(1.1,1.1,5.8,36,1,true)
 const colors=new T.MeshBasicMaterial({color:0x43ff99,transparent:true,depthWrite:false,opacity:.22,side:T.DoubleSide})
 const edge=new T.MeshBasicMaterial({color:0x6bff86})
 const ring=new T.TorusGeometry(1.1,.055,8,40)
 function beacon(){
  const g=new T.Group(),shell=new T.Mesh(beam,colors)
  shell.position.y=2.92;g.add(shell)
  for(const y of [.09,5.8]){
   const hoop=new T.Mesh(ring,edge)
   hoop.rotation.x=Math.PI/2;hoop.position.y=y;g.add(hoop)
  }
  const point=new T.Mesh(new T.ConeGeometry(.4,.62,5),edge)
  point.rotation.z=Math.PI;point.position.y=3.22;g.add(point)
  g.position.set(1.9,0,.98)
  return g
 }
 const shape=new T.Shape()
 shape.moveTo(-1,-.71);shape.lineTo(0,.16);shape.lineTo(1,-.71)
 shape.lineTo(1,.03);shape.lineTo(0,.91);shape.lineTo(-1,.03);shape.closePath()
 const geom=new T.ShapeGeometry(shape).rotateX(-Math.PI/2)
 const arrows=new T.InstancedMesh(geom,edge,12)
 const shadow=new T.InstancedMesh(geom,new T.MeshBasicMaterial({color:0x07352e}),12)
 for(const m of [arrows,shadow]){m.frustumCulled=false;m.visible=false;root.add(m)}
 const pose=new T.Object3D()
 function route(p:T.Vector3,front:T.Vector3,target:T.Vector3|undefined,time:number){
  colors.opacity=.19+.04*Math.sin(time*4)
  arrows.visible=shadow.visible=!!target
  if(!target)return
  const route=streets(p,front,target)
  const path=new T.CurvePath<T.Vector3>()
  for(let i=1;i<route.length;i++)if(!route[i].equals(route[i-1]))path.add(new T.LineCurve3(route[i-1],route[i]))
  const len=path.getLength()
  let count=0
  for(let d=6;d<len-1&&count<12;d+=5.5){
   const point=path.getPoint(d/len),ahead=path.getPoint(Math.min(1,(d+2.8)/len))
   pose.position.copy(point);const sideRoad=(point.x===54||point.x===176||point.z===24)
   pose.position.y=sideRoad?.28:.104
   pose.rotation.y=Math.atan2(point.x-ahead.x,point.z-ahead.z)
   for(const m of [shadow,arrows]){
    pose.scale.setScalar((m===shadow?1.16:1)*(.92+.075*Math.sin(time*5-count)))
    pose.updateMatrix();m.setMatrixAt(count,pose.matrix);pose.position.y+=.022
   }
   count++
  }
  for(const m of [arrows,shadow]){m.count=count;m.instanceMatrix.needsUpdate=true}
  if(len>1)return {direction:path.getPoint(Math.min(1,14/len)).sub(route[0]),distance:len}
 }
 return {beacon,route}
}
