const logo = new URL('./logo.svg', import.meta.url).href

export function mountTitle(onStart: (sound: boolean) => void): void {
  const screen = document.createElement('section')
  screen.id = 'ph-title'
  screen.setAttribute('aria-label', 'Pothole')
  screen.innerHTML = `
    <style>
      #ph-title {
        position:fixed; inset:0; z-index:100; isolation:isolate;
        display:flex; flex-direction:column; align-items:center;
        padding:calc(env(safe-area-inset-top) + 5vh) 0 calc(env(safe-area-inset-bottom) + 5vh);
        background:linear-gradient(#03142199,transparent 39%,transparent 63%,#031421bc);
        user-select:none; -webkit-user-select:none; touch-action:manipulation;
      }
      #ph-title img {
        display:block; width:min(94vw,72vh,580px); aspect-ratio:860/397;
        filter:drop-shadow(0 5px 3px #00122466); pointer-events:none;
      }
      #ph-title .ph-actions {
        margin-top:auto; display:grid; justify-items:center; gap:clamp(14px,2.8vh,24px);
      }
      #ph-title button {
        all:unset; box-sizing:border-box; cursor:pointer; display:flex; align-items:center;
        justify-content:center; gap:12px; border:3px solid #061423; color:#fff8d8;
        background:#12384a; border-radius:40px; height:46px; padding:0 16px;
        font:800 15px/1 system-ui,sans-serif; box-shadow:inset 0 2px #ffffff35,0 3px #061423;
        -webkit-tap-highlight-color:transparent;
      }
      #ph-title .ph-play {
        width:clamp(172px,56vw,268px); height:clamp(56px,8vh,78px);
        border:4px solid #071425; border-radius:18px; transform:skewX(-9deg);
        background:linear-gradient(#ffe863,#ffb90e); color:#081c2b;
        box-shadow:inset 0 4px #fff8ae,inset 0 -4px #ff9411,0 5px #c94712,0 9px #061423,0 14px 16px #03132166;
        font:1000 clamp(27px,4vh,38px)/1 system-ui,sans-serif; letter-spacing:-1px;
      }
      #ph-title button:focus-visible {outline:3px solid white; outline-offset:8px}
      #ph-title button:hover {filter:brightness(1.09)}
      #ph-title button:active {translate:0 4px}
      #ph-title .ph-track {
        display:block; border-radius:16px; width:42px; padding:3px; background:#78909c;
        box-shadow:0 0 0 2px #051725;
      }
      #ph-title .ph-track::before {
        content:""; display:block; width:18px; height:18px; border-radius:50%;
        background:#fffbe3; box-shadow:0 2px 3px #04152588;
      }
      #ph-title [aria-checked=true] .ph-track {background:#02bba6}
      #ph-title [aria-checked=true] .ph-track::before {transform:translateX(18px)}
      @media (orientation:landscape) and (max-height:460px){
        #ph-title img {max-width:78vh; margin-inline: max(3vw,env(safe-area-inset-left))}
        #ph-title .ph-actions {max-width:78vh}
      }
      @media (orientation:landscape) {
        #ph-title {
          justify-content:center; width:100%; padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);
          background:linear-gradient(90deg,#031421ac,transparent 56%);
        }
        #ph-title img,#ph-title .ph-actions {
          align-self:flex-start; width:min(37vw,95vh);
          margin-left:max(3vw,env(safe-area-inset-left));
        }
        #ph-title .ph-actions {margin-top:3vh; gap:clamp(16px,4.8vh,26px)}
        #ph-title .ph-play {width:clamp(150px,23vw,250px)}
      }
    </style>
    <img src="${logo}" alt="Pothole Montréal" draggable="false">
    <div class="ph-actions">
      <button type="button" class="ph-play" aria-label="Play">
        <svg width="24" height="26" viewBox="0 0 24 26" aria-hidden="true"><path fill="currentColor" d="M2 4Q2 0 6 2L22 11Q25 13 22 15L6 24Q2 26 2 22Z"/></svg>
        PLAY
      </button>
      <button type="button" role="switch" aria-checked="true">
        <svg width="18" height="20" viewBox="0 0 18 20" aria-hidden="true"><path fill="currentColor" d="M5 4L17 1V14a3.5 3 0 1 1-2-2.7V6L7 8V16a3.5 3 0 1 1-2-2.7Z"/></svg>
        Music <span class="ph-track"></span>
      </button>
    </div>`
  const play = screen.querySelector<HTMLButtonElement>('.ph-play')!
  const music = screen.querySelector<HTMLButtonElement>('[role=switch]')!
  let sound = true
  function start() {
    window.removeEventListener('keydown', enter, true)
    play.onclick = music.onclick = null
    screen.remove()
    onStart(sound)
  }
  function enter(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.target === music || event.repeat) return
    event.preventDefault()
    event.stopPropagation()
    start()
  }
  music.onclick = () => {
    sound = !sound
    music.setAttribute('aria-checked', String(sound))
  }
  play.onclick = start
  document.body.append(screen)
  window.addEventListener('keydown', enter, true)
}
