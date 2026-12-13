// Capture two frames of the actual scene, keeping one live WebGL view throughout.
export function panels(){
 const strip=document.createElement('div')
 strip.id='spread'
 strip.innerHTML='<div><canvas></canvas><strong>SKRRRT!</strong></div><div><canvas></canvas><strong>HOP!</strong></div>'
 strip.hidden=true;document.body.append(strip)
 const frames=[...strip.querySelectorAll('canvas')]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let saved=0
 function reset(){
  if(!saved&&strip.hidden)return
  strip.hidden=true;saved=0
  for(const canvas of frames)canvas.parentElement!.hidden=true
 }
 function capture(source:HTMLCanvasElement,age:number){
  if(reduced.matches||age<0||age>2.84){reset();return}
  if(saved===0&&age>.18||saved===1&&age>.87){
   const panel=frames[saved],aspect=innerWidth/innerHeight
   const wide=aspect>1
   const w=wide?Math.min(source.height*.8,source.width):source.width
   const h=wide?source.height:Math.min(source.width*.96,source.height)
   panel.width=Math.min(w,768);panel.height=panel.width*h/w
   panel.getContext('2d')!.drawImage(source,(source.width-w)/2,(source.height-h)/2,w,h,0,0,panel.width,panel.height)
   saved++
  }
  strip.hidden=age<.61
  frames.forEach((canvas,i)=>canvas.parentElement!.hidden=i>=saved||age<(i===0?.61:1.31))
 }
 return {reset,capture}
}
