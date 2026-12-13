import * as T from 'three'

// Distant blocks only exist during the flight. One draw for the whole backdrop.
export function horizon(){
 const blocks=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),8000)
 let n=0
 function box(x:number,y:number,z:number,w:number,h:number,d:number,c:number){
  blocks.setMatrixAt(n,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
  blocks.setColorAt(n++,new T.Color(c))
 }
 box(30,-2,0,2400,2,2400,0x647485)
 box(0,-.74,314,2000,.24,142,0x397795)
 const hues=[0x815853,0x384960,0x728694,0x6f6667,0x4c6073,0xc2a58a]
 for(let i=-13;i<=11;i++)for(let j=-11;j<=10;j++){
  const x=i*60+60,z=j*48-45
  if(Math.abs(i)<=4&&Math.abs(j)<=4||z>220&&z<403||
     Math.abs(x-351)<69&&Math.abs(z+91)<117||z>134&&x>-210&&x<238||
     Math.abs(x+67)<174&&Math.abs(z+337)<86)continue
  const park=Math.sin(i*197+j*163)> .83
  box(x,-.32,z,54,.86,42,park?0x488173:0x89919a)
  const density=.5+.45*Math.cos(.37*x-.77*z)
  for(let k=0;k<6;k++){
   const seed=Math.abs(Math.sin(i*41+j*67+k*99))
   const h=park?2+seed*2:5+(6+37*density*seed)*seed
   const X=x+(k%3-1)*16,Z=z+(k<3?9:-9)
   const tone=park?0x487461:hues[Math.floor(seed*5.999)]
   const w=10+5*density,d=11+6*(1-seed)
   box(X,h/2,Z,w,h,d,tone)
   if(!park)box(X,h,Z,w+.3,.45,d+.3,seed>.66?0x627484:0xadb5b9)
  }
 }
 for(const x of [-330,30,257]){
  box(x,5,313,12,2,195,0x85969b)
  for(let z=222;z<410;z+=24)box(x,2,z,9,6,3,0xb0bcc4)
 }
 blocks.count=n;blocks.computeBoundingSphere()
 return blocks
}
