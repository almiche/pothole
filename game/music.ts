// Fetch the opening cue during loading. Unlock the graph in the Play gesture.
let ctx:AudioContext|undefined, bus:GainNode|undefined, analyser:AnalyserNode|undefined
let enabled=false,last='roam_mix',cold=false,atWork=false,speedNow=0,quiet=false
const raw=new Map<string,Promise<ArrayBuffer>>()
const buffers=new Map<string,Promise<AudioBuffer>>()
const loops=new Map<string,{src:AudioBufferSourceNode,vol:GainNode}>()
const starting=new Set<string>()
function bytes(id:string){
 if(!raw.has(id))raw.set(id,fetch('./'+id+'.wav').then(r=>{
  if(!r.ok)throw Error('Missing track '+id)
  return r.arrayBuffer()
 }))
 return raw.get(id)!
}
export function warmMusic(){
 for(const id of ['roam_mix','dually_idle','pickup_start'])void bytes(id).catch(()=>raw.delete(id))
}
async function decoded(id:string){
 if(!ctx)throw Error('Audio is not initialized')
 if(!buffers.has(id))buffers.set(id,bytes(id).then(data=>ctx!.decodeAudioData(data)).catch(e=>{
  buffers.delete(id);raw.delete(id);throw e
 }))
 return buffers.get(id)!
}
function levels(){
 if(!ctx||!enabled)return
 const street=cold?'winter_block':'summer_block'
 const loaded=loops.has(last)
 for(const [id,{src,vol}] of loops){
  if(id==='dually_idle')src.playbackRate.setTargetAtTime(1+Math.min(1.45,speedNow/33),ctx.currentTime,.09)
  const level=id===last?(id==='fast_mix'?.48:.57):id==='siren_sedan'&&pursued?.25:id===street?.21:id==='dually_idle'&&!atWork?.16:0
  if(!loaded&&id.endsWith('_mix'))continue
  vol.gain.setTargetAtTime(level,ctx.currentTime,.12)
 }
}
async function loop(id:string){
 if(!ctx||!bus||loops.has(id)||starting.has(id))return
 starting.add(id)
 try{
  const clip=await decoded(id)
  const src=ctx.createBufferSource(),vol=ctx.createGain()
  src.buffer=clip;src.loop=true;vol.gain.value=0;src.connect(vol).connect(bus);src.start()
  loops.set(id,{src,vol});levels()
 }catch(e){console.warn(e)}finally{starting.delete(id)}
}
export function sfx(id:string){
 if(!enabled||!ctx)return
 void decoded(id).then(clip=>{
  if(!enabled||!ctx||!bus)return
  const source=ctx.createBufferSource(),vol=ctx.createGain()
  source.buffer=clip;vol.gain.value=.31;source.connect(vol).connect(bus);source.start()
 }).catch(e=>console.warn(e))
}
function wake(){
 if(enabled&&ctx&&ctx.state!=='running'&&!document.hidden)void ctx.resume()
}
document.addEventListener('visibilitychange',()=>{
 if(!ctx)return
 if(document.hidden)void ctx.suspend()
 else wake()
})
window.addEventListener('pointerdown',wake,true)
window.addEventListener('keydown',wake,true)
export function enableAudio(on:boolean){
 enabled=on
 if(on){
  if(!ctx){
   ctx=new AudioContext()
   bus=ctx.createGain()
   const limiter=ctx.createDynamicsCompressor()
   limiter.threshold.value=-5;limiter.knee.value=5;limiter.ratio.value=6
   analyser=ctx.createAnalyser();bus.connect(limiter).connect(analyser).connect(ctx.destination)
  }
  wake()
  const unlock=ctx.createBufferSource()
  unlock.buffer=ctx.createBuffer(1,1,ctx.sampleRate);unlock.connect(ctx.destination);unlock.start()
  void loop(last);void loop('dually_idle');void loop(cold?'winter_block':'summer_block')
  sfx('pickup_start')
 }else if(ctx)void ctx.suspend()
 document.getElementById('sound')!.textContent=enabled?'Music on':'Music off'
 document.getElementById('sound')!.setAttribute('aria-pressed',String(enabled))
}
export function toggle(){enableAudio(!enabled)}
export function effectsContext(){return enabled?ctx:undefined}
export function audioStats(){
 const pcm=new Float32Array(2048);analyser?.getFloatTimeDomainData(pcm)
 return {state:ctx?.state,enabled,last,gain:loops.get(last)?.vol.gain.value,rms:Math.sqrt(pcm.reduce((a,v)=>a+v*v,0)/pcm.length)}
}
let counter=0,pursued=false
export function sound(dt:number,working:boolean,speed:number,winter:boolean,sliding=false,chasing=false){
 counter+=dt;if(counter<.07)return
 counter=0;speedNow=speed;cold=winter;atWork=working
 if(!enabled||!ctx)return
 pursued=chasing
 if(pursued)void loop('siren_sedan')
 last=working?'work_mix':(chasing||speed>(last==='fast_mix'?32:38)?'fast_mix':'roam_mix')
 void loop(last);void loop(cold?'winter_block':'summer_block')
 if(sliding&&!quiet)sfx('skid')
 quiet=sliding;levels()
}
