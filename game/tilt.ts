// Input is local and opt-in. Calibrate in the orientation the player is holding.
export function tilt(display:(axis:number)=>void){
 const toggle=document.getElementById('tilt')!,center=document.getElementById('neutral')!
 let live=false,request=0,angle=0,zero:number|undefined,last=0,timer=0
 let start=0,axis=0
 const readings:number[]=[]
 const paint=(value:number)=>{axis=value;display(value)}
 function stop(label='Enable tilt'){
  request++;live=false;clearTimeout(timer)
  window.removeEventListener('deviceorientation',sample)
  center.hidden=true;toggle.textContent=label;paint(0)
 }
 function watch(ms:number){
  clearTimeout(timer)
  timer=window.setTimeout(()=>stop('Tilt lost · Retry'),ms)
 }
 function calibrate(){
  if(!live)return
  angle=screen.orientation.angle;readings.length=0;zero=undefined
  paint(0);toggle.textContent='Hold still…';watch(3400)
 }
 function sample(event:DeviceOrientationEvent){
  const {beta,gamma}=event
  if(!live||beta===null||gamma===null||!Number.isFinite(beta+gamma))return
  if(screen.orientation.angle!==angle){stop();return}
  const r=Math.PI/180,b=beta*r,a=angle*r
  const side=Math.cos(b)*Math.sin(gamma*r)*Math.cos(a)+Math.sin(b)*Math.sin(a)
  const x=Math.asin(Math.max(-1,Math.min(1,side)))/r,now=performance.now()
  if(zero===undefined){
   if(readings.length&&Math.abs(readings[0]-x)>3)readings.length=0
   if(!readings.length)start=now
   readings.push(x)
   if(now-start<400||readings.length<5)return
   zero=readings.reduce((v,n)=>v+n,0)/readings.length;readings.length=0
   toggle.textContent='Tilt on';center.hidden=false
  }else{
   const d=x-zero
   // A relaxed grip absorbs hand tremor. Reserve hard lock for a deliberate lean.
   const lean=Math.min(1,Math.max(0,(Math.abs(d)-5)/29))
   const target=Math.sign(d)*lean*(.52+.48*lean)
   paint(axis+(target-axis)*(1-Math.exp(-(now-last)/(target*axis<=0?65:105))))
  }
  last=now;watch(1600)
 }
 toggle.onclick=async()=>{
  if(live){stop();return}
  const orientation=window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {requestPermission?:()=>Promise<string>}
  if(!window.isSecureContext||!orientation||!Number.isFinite(screen.orientation?.angle)){stop('Tilt unavailable');return}
  const token=++request
  try{
   const granted=orientation.requestPermission?await orientation.requestPermission():'granted'
   if(token!==request)return
   if(granted!=='granted'){stop('Tilt denied');return}
   live=true;calibrate()
   window.addEventListener('deviceorientation',sample)
  }catch{if(token===request)stop('Tilt denied')}
 }
 center.onclick=calibrate
 screen.orientation?.addEventListener('change',()=>stop())
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 window.addEventListener('blur',()=>{if(live)stop()})
 return {stop}
}
