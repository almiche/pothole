// iOS WebKit can start a page gesture between separate pointer-capture regions.
// Keep individual taps, pointer capture and vertical scrolling in menus intact.
export function fitGame(){
 const view=window.visualViewport
 const prevent=(e:Event)=>{
  if(e.cancelable&&(!view||view.scale<=1.01))e.preventDefault()
 }
 for(const type of ['gesturestart','gesturechange','dblclick']){
  document.addEventListener(type,prevent,{passive:false,capture:true})
 }
 document.addEventListener('touchmove',e=>{
  if(e.touches.length>1)prevent(e)
 },{passive:false,capture:true})
 if(!view)return
 function fit(){
  if(!view)return
  const scale=view.scale
  // A transformed body becomes the containing block for the fixed HUD.
  // Fit both HUD and canvas to the visible rectangle until Safari zooms out.
  const zoom=scale>1.01
  document.body.style.transform=zoom?'translate('+view.offsetLeft+'px,'+view.offsetTop+'px) scale('+(1/scale)+')':''
 }
 document.body.style.transformOrigin='0 0'
 view.addEventListener('resize',fit)
 view.addEventListener('scroll',fit)
 window.addEventListener('pageshow',fit)
 fit()
}
