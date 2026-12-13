// Stream the two recordings instead of decoding eight minutes of stereo PCM
// into the heap. Each has a separate gain for the overlap, under Sound On/Off.
const tracks=[
  ['Endless Green Valleys','/music/endless-green-valleys.mp3'],
  ['Endless Green Valleys 2','/music/endless-green-valleys-2.mp3']
]
const overlap=7
let savedTracks=false
export function setSavedTracks(saved) {
  savedTracks=saved
}

function deck(context,output,[title,url],value){
  const audio=new Audio()
  audio.preload='metadata'
  const embedded=url.startsWith('data:')
  if(!embedded)audio.crossOrigin='anonymous'
  function prepare(){
    if(!embedded && !savedTracks && navigator.onLine===false) return false
    if(!audio.src) audio.src=url
    else if(audio.error) audio.load()
    return true
  }
  prepare()
  const fader=context.createGain()
  fader.gain.value=value
  context.createMediaElementSource(audio).connect(fader).connect(output)
  return {audio,gain:fader.gain,title,prepare}
}

export function soundtrack(context,output,onTitle,volume){
  const music=context.createGain()
  music.gain.value=volume
  music.connect(output)
  let selected=0,blend=0,transition=null,playing=false
  const decks=tracks.map((track,i)=>{
    const source=deck(context,music,track,i===0?1:0)
    const {audio}=source
    audio.ontimeupdate=()=>{
      if(playing&&selected===i&&!transition&&audio.duration-audio.currentTime<=overlap)next(overlap)
    }
    audio.onended=()=>{
      if(playing&&selected===i)next(overlap)
    }
    return source
  })

  function play(i){
    const {audio,prepare}=decks[i]
    if(!prepare()) return
    if(audio.paused)audio.play().catch(()=>{
      // A blocked media element can be retried on the next gesture. Keep
      // the audible deck if the new one cannot start.
      if(playing&&selected===i&&transition&&audio.paused){
        selected=1-i
        onTitle(decks[selected].title)
        blend=selected
        decks[selected].gain.setTargetAtTime(1,context.currentTime,.025)
        decks[i].gain.setTargetAtTime(0,context.currentTime,.025)
        transition=null
      }
    })
  }
  function start(){
    playing=true
    play(selected)
    if(transition&&!decks[1-selected].audio.ended)play(1-selected)
  }
  function pause(){
    playing=false
    for(const {audio} of decks)audio.pause()
  }
  function next(seconds=1.5){
    selected=1-selected
    const {audio,title}=decks[selected]
    if(!transition||audio.ended)audio.currentTime=0
    onTitle(title)
    transition={from:blend,start:audio.currentTime,seconds}
    if(playing)play(selected)
  }
  function update(){
    if(!transition||!playing)return
    // Measure the fade on the incoming recording. Buffering and pausing
    // therefore cannot fade out the current song early.
    const t=Math.max(0,Math.min(1,(decks[selected].audio.currentTime-transition.start)/transition.seconds))
    blend=transition.from+(selected-transition.from)*t
    const angle=blend*Math.PI/2
    decks[0].gain.setTargetAtTime(Math.cos(angle),context.currentTime,.025)
    decks[1].gain.setTargetAtTime(Math.sin(angle),context.currentTime,.025)
    if(t===1){
      transition=null
      decks[1-selected].audio.pause()
    }
  }
  function setVolume(value){
    music.gain.setTargetAtTime(value,context.currentTime,.04)
  }
  return {start,pause,next,update,setVolume}
}

// The interactive FPV player follows the same three musical phrases as
// the exported film. Use two readers on the same recording for the edits.
export function flightMusic(context,output,duration){
  const speed=140/duration
  const decks=[deck(context,output,tracks[1],0),deck(context,output,tracks[1],0)]
  for(const {audio} of decks)audio.playbackRate=speed
  const ease=t=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,t)))
  function cue(source,at,level){
    const {audio,gain}=source
    if(level===0){
      if(!audio.paused)audio.pause()
      source.active=false
    }else{
      if(!source.active&&!source.prepare())return
      if(!source.active||(!audio.seeking&&Math.abs(audio.currentTime-at)>.4&&audio.readyState>=2)){
        audio.currentTime=at
      }
      if(!source.active){
        source.active=true
        audio.play().catch(()=>{})
      }
    }
    if(level!==source.level){
      gain.setTargetAtTime(level*.8,context.currentTime,.02)
      source.level=level
    }
  }
  function update(seconds){
    const t=seconds*speed
    const first=ease((t-32.75)/3.8)*Math.PI/2
    const last=ease((t-123.15)/1.3)*Math.PI/2
    const outro=ease((140-t)/2.55)
    cue(decks[0],t+(last>0?115.9:0),first<Math.PI/2?Math.cos(first):Math.sin(last)*outro)
    cue(decks[1],t+86.9,last<Math.PI/2?Math.sin(first)*Math.cos(last):0)
  }
  function pause(){
    for(const source of decks)cue(source,0,0)
  }
  return {update,pause}
}
