import {tilt} from './tilt'
export function controls(powder:()=>void){
 const buttons=document.querySelectorAll<HTMLButtonElement>('[data-pad]')
 const down=new Map<number,string>()
 const wheel=document.getElementById('steer')!
 let axis=0,id=-1,origin=0
 const motion=tilt(value=>{
  if(id>=0)return
  axis=value;wheel.style.setProperty('--turn',String(axis))
 })
 function steer(e:PointerEvent){
  if(id!==e.pointerId)return
  const r=wheel.getBoundingClientRect()
  axis=Math.min(1,Math.max(-1,(e.clientX-origin)/(r.width*.34)))
  if(Math.abs(axis)<.1)axis=0
  wheel.style.setProperty('--turn',String(axis))
 }
 wheel.onpointerdown=e=>{
  if(id>=0)return
  e.preventDefault();motion.stop();id=e.pointerId;wheel.setPointerCapture(id)
  const box=wheel.getBoundingClientRect(),center=box.x+box.width*.5
  // Start a relative drag on the thumb pad. Tap either arrow for instant steering.
  origin=Math.abs(e.clientX-center)<box.width*.21?e.clientX:center
  steer(e)
 }
 wheel.onpointermove=steer
 const center=()=>{id=-1;axis=0;wheel.style.setProperty('--turn','0')}
 wheel.onlostpointercapture=wheel.onpointerup=wheel.onpointercancel=e=>{if(e.pointerId===id)center()}
 const active=(code:string)=>{for(const v of down.values())if(v===code)return true;return false}
 function show(){buttons.forEach(t=>t.classList.toggle('pressed',active(t.dataset.pad!)))}
 for(const t of buttons){
  t.onpointerdown=e=>{e.preventDefault();t.setPointerCapture(e.pointerId);down.set(e.pointerId,t.dataset.pad!);show()}
  t.onpointermove=e=>{
   if(!t.hasPointerCapture(e.pointerId))return
   const key=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-pad]')?.dataset.pad
   if(key)down.set(e.pointerId,key);else down.delete(e.pointerId)
   show()
  }
  t.onlostpointercapture=t.onpointerup=t.onpointercancel=e=>{down.delete(e.pointerId);show()}
 }
 const clear=()=>{center();down.clear();show()}
 addEventListener('blur',clear)
 document.addEventListener('visibilitychange',clear)
 document.getElementById('powder')!.onclick=()=>{clear();powder()}
 document.addEventListener('contextmenu',e=>e.preventDefault())
 return {active,axis:()=>axis,clear}
}
