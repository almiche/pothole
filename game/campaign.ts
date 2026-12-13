import {missions} from './missionPack'
type Stats = {coverage:number, flatness:number, compaction:number, time:number, respect:number}
type Goal = [keyof Stats, number]
type Call = [string,string,string,string,Goal]
const sites = ['Marché','Bagels','Métro','Dépanneur']
const calls: Call[] = [
 ['Premier départ','Lise','Deux coups de sonnette… Rémi, c’est-tu toi?','Lise needs a smooth first bus run. The night crew already stamped this job DONE.',['coverage',70]],
 ['Deuxième nuit','Lise','Ton trou a un p’tit frère. Même sourire, même étampe.','Another fresh cut. The order says 2:14 a.m., two hours before Lise called.',['time',10]],
 ['Jamais deux sans trois','Lise','Y écrit « fini ». Ça doit être ma patience.','Lise saw the foreman stamp the hole as his crew cut it. Jo’s number is on the form.',['compaction',65]],
 ['La copie rose','Jo','Deux factures pour la même job. Pis c’est moi qui signe en dormant?','Jo works days. Her pink copy and the yellow office copy bill the same repair twice.',['flatness',60]],
 ['Deux portes','Sam','Mon frigo a monté trois étages. Moi, j’suis encore en bas.','Sam and Mina shared a handcart. Detour filmed the wait and cut both deliveries.',['coverage',80]],
 ['Detour en direct','Mina','Y attend que j’échappe mon lait. On va le faire attendre.','A sponsor pays Detour for every spill on camera. Mina wants the uncut footage.',['flatness',65]],
 ['Avant la coupure','Detour','J’ai coupé le bout où ça roulait bien. Là, j’vous passe la totale.','Detour drops the sponsor. Inès spots a snowflake on a July bill in the reflection.',['compaction',75]],
 ['Première bordée','Sam','Ma roue vire encore. Le reste du vélo a pris congé.','Sam checks his delivery log. The first ice complaint came before the first snow.',['time',12]],
 ['Arrêt sur glace','Jo','Le verglas, d’habitude, ça laisse pas des traces de pinceau.','The Salt Baron’s forecast lists tomorrow’s icy streets by invoice number.',['coverage',85]],
 ['Au tarif d’été','Mina','Du déglaçage en juillet? J’étais en gougounes!','Mina finds the same snowflake on a lift rental. The Fixer owns both companies.',['flatness',68]],
 ['Quatre roues en l’air','Étienne','Mon lift est loué à deux places. J’aimerais ça voir ça.','The Baron hands over his ledger. Inès tests the projector. One light stays on after blackout.',['compaction',78]],
 ['Nid d’OVNI','Lise','Le gars dans le trou vient de mettre ses quatre flashers.','A visitor from orbit asks Lise about parking. His landing receipt postdates the repair bill.',['coverage',88]],
 ['L’heure juste','Jo','Laisse mon nom. Barre donc mon numéro de téléphone.','Jo matches the hotel clock to the receipt and signs. The foreman sends his route to every driver.',['flatness',70]],
 ['La ville se réveille','Lise','J’vous ai gardé le banc du fond. Toute la rangée.','Inès gives up her opening song to project the double bills at the vote. Rémi agrees to show every grade.',['compaction',80]]
]
// Side requests share the current work order. They never gate the next turn.
const extras: Record<number,Call> = {
 4:['La douzaine','Mina','J’ai commandé des œufs, pas douze omelettes!','Steady the egg cart.',['flatness',65]],
 7:['En rappel','Detour','Même le bout où tu recules, j’le garde.','Win back the audience.',['respect',60]],
 10:['Les traces','Sam','Mon voisin cherche encore la roue de son panier.','Cover the cart track.',['coverage',85]],
 12:['Stationnement validé','Pilote','Deux piasses, ça me donne combien de siècles?','Beat the parking meter.',['time',15]]
}
function goalText([key,n]:Goal){
 return key==='time' ? 'Leave '+n+'s or more' : key[0].toUpperCase()+key.slice(1)+' ≥ '+n+(key==='respect'?'':'%')
}
function grade(s:Stats){
 return s.time<=0?'Time up':s.coverage>=80 && s.flatness>=63 && s.compaction>=75?'Smooth':'Rough'
}
const css = `
:host{all:initial;color:#fff6df;font:700 15px/1.35 Arial,sans-serif}
*{box-sizing:border-box}
button{cursor:pointer;font:900 14px Arial;color:inherit;background:#203947;border:1px solid #54818b;border-radius:8px;min-height:44px;padding:0 16px;touch-action:manipulation}
button:focus-visible{outline:3px solid white;outline-offset:2px}
dialog{position:fixed;margin:auto;width:min(460px,100vw - var(--left,14px) - var(--right,14px));max-height:calc(100dvh - 2 * max(var(--top,12px),var(--bottom,16px)));padding:0;border:2px solid #08131d;border-radius:16px;color:inherit;background:#102337;box-shadow:0 8px #08131d}
dialog[open]{display:flex;flex-direction:column}
dialog::backdrop{background:#04111ec9}
main{overflow:auto;overscroll-behavior:contain;padding:20px;touch-action:pan-y;border-top:5px solid #ddfb67}
small{display:block;font-size:12px;color:#87ede0;letter-spacing:.06em;text-transform:uppercase}
h2{font:italic 1000 27px/1.05 Arial;margin:9px 0}
p{margin:8px 0;font-weight:500}
strong{color:#e5fc70}
section{background:#091926;border-left:3px solid #ffd047;padding:9px 12px;margin-top:12px}
nav{display:flex;gap:10px;padding:10px 18px 14px;background:#0c1c2a}
#accept{background:#ddfb67;color:#102337;flex:1}
#radio{position:fixed;z-index:3;left:50%;transform:translateX(-50%);bottom:calc(var(--bottom,14px) + 116px);width:min(310px,100vw - 36px);background:#091926f2;border-left:4px solid #ddfb67;padding:9px 50px 9px 12px;border-radius:9px;font-size:13px;pointer-events:none}
#radio button{position:absolute;right:0;top:0;width:44px;font-size:22px;background:transparent;border:0;pointer-events:auto}
@media(orientation:portrait){#radio{bottom:calc(var(--bottom,14px) + 222px)}}
@media(orientation:landscape) and (max-height:540px){#radio{width:min(300px,48vw);font-size:12px;padding-block:5px}}
@media(max-height:350px){#radio{bottom:calc(var(--bottom,14px) + 64px);width:min(216px,38vw);font-size:11px}}
@media(max-height:490px){dialog{width:min(600px,100vw - 2 * max(var(--left,14px),var(--right,14px)));font-size:13px}main{padding:6px 12px}h2{font-size:21px;margin:4px 0}p{margin:4px 0}section{margin-top:6px;padding:6px 10px}nav{padding:4px 14px}}
`
export function createCampaign(){
 const host=document.createElement('div')
 const root=host.attachShadow({mode:'open'})
 root.innerHTML=`<style>${css}</style>
 <div hidden id="radio" role="status"><span></span><button aria-label="Dismiss radio">×</button></div>
 <dialog aria-labelledby="title"><main></main><nav><button id="skip">Skip · Esc</button><button id="accept" autofocus>Accept ↵</button></nav></dialog>`
 document.body.append(host)
 const modal=root.querySelector('dialog')!
 const main=root.querySelector('main')!
 const radio=root.querySelector<HTMLElement>('#radio')!
 const options=document.getElementById('options')
 const revisit=document.createElement('button')
 revisit.textContent='Briefing · I'
 revisit.hidden=true
 if(options) options.append(revisit)
 else {
  revisit.style.cssText='position:fixed;right:var(--right,14px);top:var(--top,10px);z-index:3;min-height:44px'
  document.body.append(revisit)
 }
 let current=0,timer=0
 const key='pothole.double-jaune.v1'
 type Entry={turn:number,score:Stats,star:boolean,side:boolean}
 let log:Entry[]=[]
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'[]')
  if(Array.isArray(saved))log=saved.slice(0,calls.length).filter(e=>e?.score&&Number.isInteger(e.turn)&&e.turn>=0)
 }catch{}
 function dismiss(){
  clearTimeout(timer)
  radio.hidden=true
 }
 function close(){
  dismiss()
  if(modal.open)modal.close()
  revisit.blur()
 }
 function card(turn:number){
  const [,caller,,,goal]=calls[turn%calls.length]
  const title=missions[turn%missions.length].title
  return {title,caller,goal:goalText(goal)}
 }
 function start(turn:number){
  close()
  current=turn
  revisit.hidden=false
  const {caller,goal}=card(turn)
  radio.querySelector('span')!.innerHTML=`<small>${caller} · ${sites[turn%4]}</small>${missions[turn%missions.length].radio}<br><strong>★ ${goal}</strong>`
  radio.hidden=false
  timer=window.setTimeout(dismiss,3400)
 }
 function brief(turn:number){
  dismiss()
  current=turn
  revisit.hidden=false
  if(options)options.hidden=true
  const i=turn%calls.length,lap=Math.floor(turn/calls.length)
  const {title,goal}=card(turn)
  const [,,,story]=calls[i],extra=extras[i]
  const last=log.find(e=>e.turn===turn-1)
  const results=log.filter(e=>e.turn<turn&&Math.floor(e.turn/14)===Math.floor((turn-1)/14))
  const summary=last?`<small>Last · ${grade(last.score)} ${last.star?'★':'☆'} · ♥ ${Number(last.score.respect)} · ★ ${results.filter(e=>e.star).length}/14 · Side ${results.filter(e=>e.side).length}/4${last.side?' ✓':''}</small>`:''
  const finale=i===0&&lap>0
  main.innerHTML=`${summary}
  <small>Le double jaune · ${lap?'Replay '+lap+' · ':''}${i+1}/14 · ${sites[turn%4]}</small>
  ${finale?'<h2>Dossier fermé</h2><p>Jo shows both copies. The vote is suspended. The foreman gets a broom. Lise punches Rémi’s transfer twice. « T’as grandi, toi. »</p>':''}
  <h2 id="title">${title}</h2>
  <strong lang="fr-CA">${missions[i].radio}</strong>
  <p>${story}</p>
  ${missions[i].objective}${missions[i].chase?' · Patrol on your tail!':''}<br><strong>★ Optional · ${goal}</strong>
  ${extra?`<section><small>Side call · ${extra[0]}</small><span lang="fr-CA">${extra[1]} · « ${extra[2]} »</span><br>${extra[3]} <strong>${goalText(extra[4])}</strong></section>`:''}`
  if(!modal.open)modal.showModal()
  main.scrollTop=0
 }
 function complete(turn:number,score:Stats){
  dismiss()
  const i=turn%calls.length
  const met=([k,n]:Goal)=>score.time>0&&score.coverage>=55&&score.compaction>=45&&score[k]>=n
  const old=log.find(e=>e.turn===turn)
  log=log.filter(e=>e.turn<turn&&e.turn>turn-calls.length)
  log.push({turn,score:{...score},star:old?.star||met(calls[i][4]),side:old?.side||!!extras[i]&&met(extras[i][4])})
  try{localStorage.setItem(key,JSON.stringify(log))}catch{}
 }
 revisit.onclick=()=>brief(current)
 root.querySelectorAll('button').forEach(b=>b.onclick=close)
 window.addEventListener('keydown',e=>{
  if(document.querySelector("#workshop[open],#roadsideOffer[open]")||document.body.classList.contains("cinema")||revisit.hidden||e.metaKey||e.ctrlKey||e.altKey)return
  if(modal.open){
   e.stopImmediatePropagation()
   if(['Escape','Enter','Space','KeyI'].includes(e.code)){
    e.preventDefault()
    if(!e.repeat)close()
   }
  }else if(e.code==='KeyI'&&!document.body.matches('.working,.starting')){
   e.preventDefault()
   e.stopImmediatePropagation()
   if(!e.repeat)brief(current)
  }else if(!radio.hidden)dismiss()
 },true)
 window.addEventListener('pointerdown',e=>{
  if(!radio.hidden&&!e.composedPath().includes(host))dismiss()
 },true)
 return {start,brief,paused:()=>modal.open,card,complete}
}
