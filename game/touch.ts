export function controls(powder:()=>void){
 const buttons=document.querySelectorAll<HTMLButtonElement>('[data-pad]')
 const down=new Map<number,string>()
 const wheel=document.getElementById('steer')!
 let axis=0,id=-1
 function steer(e:PointerEvent){
  if(id!==e.pointerId)return
  const r=wheel.getBoundingClientRect()
  axis=Math.min(1,Math.max(-1,(e.clientX-r.x-r.width*.5)/(r.width*.38)))
  if(Math.abs(axis)<.1)axis=0
  wheel.style.setProperty('--turn',String(axis))
 }
 wheel.onpointerdown=e=>{e.preventDefault();id=e.pointerId;wheel.setPointerCapture(id);steer(e)}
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
