import {duration,chapters,flightAt} from './flight.js'
import {createAudio} from './audio.js'
import './flight.css'

const clockLabel=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')
const svg=path=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>'
const play=svg('<path fill="currentColor" d="M7 4L20 12 7 20Z"/>')
const pause=svg('<path stroke-width="4" d="M8 5V19M16 5V19"/>')

export function director(canvas,camera){
  const game=document.getElementById('game')
  const deck=document.createElement('section')
  document.body.classList.add('theater')
  canvas.setAttribute('aria-label','Rubcraft FPV flight. Press Space to play or pause.')
  document.title='Rubcraft · FPV Flight'
  deck.className='flight-deck'
  deck.innerHTML=`
    <div class="fly-info"><span>Rubcraft <i></i> FPV flight</span><strong></strong></div>
    <div class="fly-line">
      <button class="fly-run" title="Play (Space)" aria-label="Play">${play}</button>
      <time>00:00</time>
      <div class="track">
        <div class="segments"></div>
        <input aria-label="Flight position" type="range" min="0" max="${duration}" value="0" step=".05">
      </div>
      <time>${clockLabel(duration)}</time>
      <button class="fly-effect" aria-pressed="true" title="Motion blur (B)">${svg('<path d="M2 8H8M1 12H6M4 16H8"/><circle cx="15" cy="12" r="6"/>')}<span>Motion blur</span></button>
      <button class="fly-size" title="Fullscreen (F)" aria-label="Fullscreen">${svg('<path d="M3 9V4H9M15 4H21V9M21 15V20H15M9 20H3V15"/>')}</button>
      <button class="fly-exit" title="Return to game (Esc)" aria-label="Return to game">${svg('<path d="M6 6L18 18M6 18L18 6"/>')}</button>
    </div>
    <nav class="fly-chapters" aria-label="Flight chapters"></nav>`
  game.append(deck)
  const el=sel=>deck.querySelector(sel)
  const toggle=el('.fly-run'),seek=el('input'),blur=el('.fly-effect')
  const audio=createAudio({filmDuration:duration})
  let t=0,last=null,running=false,reset=true,enabled=true,id=-1,timer,ready=false
  const segments=[],buttons=[]
  chapters.forEach(({name,start,end},i)=>{
    const segment=document.createElement('span')
    segment.style.flex=String(end-start)
    el('.segments').append(segment)
    segments.push(segment)
    const b=document.createElement('button')
    b.innerHTML='<small>'+String(i+1).padStart(2,'0')+'</small> '+name
    b.title=clockLabel(start)+' · '+name
    b.onclick=()=>jump(start)
    el('nav').append(b)
    buttons.push(b)
  })
  function wake(){
    deck.classList.remove('quiet')
    game.style.cursor=''
    clearTimeout(timer)
    if(running)timer=setTimeout(()=>{
      deck.classList.add('quiet')
      game.style.cursor='none'
    },1900)
  }
  function jump(seconds){
    t=Math.min(duration,Math.max(0,seconds))
    last=null
    reset=true
    wake()
  }
  function setPlaying(on){
    running=on
    if(on&&t===duration)jump(0)
    if(on){if(!audio.enabled)audio.toggle();audio.start(t)}
    else if(audio.enabled)audio.toggle()
    toggle.innerHTML=on?pause:play
    toggle.title=(on?'Pause':t===duration?'Replay':'Play')+' (Space)'
    toggle.setAttribute('aria-label',on?'Pause':'Play')
    last=null
    wake()
  }
  toggle.onclick=()=>setPlaying(!running)
  seek.oninput=()=>jump(+seek.value)
  blur.onclick=()=>{
    enabled=!enabled
    blur.setAttribute('aria-pressed',String(enabled))
    wake()
  }
  el('.fly-size').onclick=()=>{
    if(document.fullscreenElement)document.exitFullscreen()
    else game.requestFullscreen?.().catch(()=>{})
  }
  if(!game.requestFullscreen)el('.fly-size').hidden=true
  function leave(){
    const url=new URL(location.href)
    url.searchParams.delete('fpv')
    url.hash=''
    if(document.body.hasAttribute('data-flight'))url.searchParams.set('play','1')
    location.replace(url.href)
  }
  el('.fly-exit').onclick=leave
  game.addEventListener('pointermove',wake)
  deck.addEventListener('focusin',wake)
  canvas.onclick=()=>setPlaying(!running)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&running)setPlaying(false)
  })
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(e.code==='Space'){if(!e.repeat)setPlaying(!running)}
    else if(e.code==='ArrowRight')jump(t+5)
    else if(e.code==='ArrowLeft')jump(t-5)
    else if(e.code==='KeyF')el('.fly-size').click()
    else if(e.code==='KeyB')blur.click()
    else if(e.code==='Escape')leave()
    else if(e.code==='Home')jump(0)
    else if(e.code==='End')jump(duration)
    else if(/^Digit[1-8]$/.test(e.code))jump(chapters[Number(e.code[5])-1].start)
    else return
    e.preventDefault()
  })
  return ms=>{
    // Hold on the opening frame until the game has rendered its first pass.
    if(!ready)ready=!document.getElementById('boot')
    const dt=ready&&running&&last!==null?(ms-last)/1000:0
    last=ms
    const before=t
    t=Math.min(duration,t+dt)
    if(t===duration&&running)setPlaying(false)
    const p=flightAt(t)
    if(p.id!==id){
      id=p.id
      el('strong').textContent=chapters[id].name
      buttons.forEach((b,j)=>b.setAttribute('aria-current',j===id?'true':'false'))
      if(el('nav').scrollWidth>el('nav').clientWidth)
        el('nav').scrollLeft=buttons[id].offsetLeft-el('nav').clientWidth/3
    }
    if(!deck.classList.contains('quiet')){
      el('time').textContent=clockLabel(t)
      seek.value=t
      segments.forEach((seg,j)=>{
        const {start,end}=chapters[j]
        seg.style.setProperty('--progress',Math.max(0,Math.min(1,(t-start)/(end-start)))*100+'%')
      })
    }
    camera.position.set(p.x,p.y,p.z)
    camera.rotation.set(p.pitch,p.yaw,p.roll,'YXZ')
    camera.fov=p.fov
    camera.updateProjectionMatrix()
    if(running)audio.update(t,camera.position,false,false)
    const state={time:t,dt:t-before,reset,enabled}
    reset=false
    return state
  }
}
