import * as T from 'three'

// Keep small batches together. Split dense sets so Three can reject whole
// neighbourhoods before submitting instances to the GPU.
export function blocks(parent:T.Object3D,shape:T.BufferGeometry,mat:T.Material,poses:T.Matrix4[],colors:T.Color[]){
 const cells=new Map<string,number[]>()
 for(const [i,p] of poses.entries()){
  const [x,z]=[p.elements[12],p.elements[14]]
  const key=poses.length<48?'all':Math.floor(x/64)+','+Math.floor(z/64)
  if(!cells.has(key))cells.set(key,[])
  cells.get(key)!.push(i)
 }
 for(const ids of cells.values()){
  const mesh=new T.InstancedMesh(shape,mat,ids.length)
  ids.forEach((id,i)=>{mesh.setMatrixAt(i,poses[id]);mesh.setColorAt(i,colors[id])})
  mesh.computeBoundingSphere()
  parent.add(mesh)
 }
}

export function instanceCounts(scene:T.Scene,cam:T.Camera){
 const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 let total=0,submitted=0,batches=0
 scene.traverseVisible(m=>{
  if(m instanceof T.InstancedMesh){
   total+=m.count
   if(view.intersectsObject(m)){submitted+=m.count;batches++}
  }
 })
 return {total,submitted,batches}
}
