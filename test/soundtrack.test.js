import test from 'node:test'
import assert from 'node:assert/strict'
import {soundtrack,flightMusic,setSavedTracks} from '../src/soundtrack.js'

function player(t){
  const decks=[]
  const original=globalThis.Audio
  t.after(()=>{if(original)globalThis.Audio=original;else delete globalThis.Audio})
  globalThis.Audio=class {
    duration=240
    paused=true
    currentTime=0
    readyState=4
    play(){this.paused=false;return Promise.resolve()}
    pause(){this.paused=true}
  }
  const context={
    currentTime:0,
    createGain(){
      return {gain:{value:1,setTargetAtTime(v){this.value=v}},connect(to){this.output=to;return to}}
    },
    createMediaElementSource(audio){
      return {connect(node){decks.push({audio,node});return node}}
    }
  }
  return {decks,context}
}

test('Music waits for offline storage or connectivity and retries a failed stream',t=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'navigator')
  const connection={onLine:false}
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:connection})
  t.after(()=>{
    setSavedTracks(false)
    if(original)Object.defineProperty(globalThis,'navigator',original)
    else delete globalThis.navigator
  })
  const {context,decks}=player(t)
  const music=soundtrack(context,{},()=>{},.45)
  music.start()
  assert.ok(decks.every(({audio})=>!audio.src&&audio.paused))
  setSavedTracks(true)
  music.start()
  const {audio}=decks[0]
  assert.match(audio.src,/valleys\.mp3$/)
  assert.equal(audio.paused,false)
  music.pause()
  setSavedTracks(false)
  connection.onLine=true
  audio.error={code:2}
  audio.load=()=>{audio.error=null}
  music.start()
  assert.equal(audio.error,null)
  assert.equal(audio.paused,false)
})

test('Both tracks overlap at constant power and keep their positions on mute',t=>{
  const {context,decks}=player(t)
  let title
  const music=soundtrack(context,{},s=>title=s,.45)
  const [a,b]=decks
  music.start()
  assert.ok(!a.audio.paused&&b.audio.paused)
  for(const [from,to,name] of [[a,b,'Endless Green Valleys 2'],[b,a,'Endless Green Valleys']]){
    from.audio.currentTime=233
    from.audio.ontimeupdate()
    assert.equal(title,name)
    assert.ok(!to.audio.paused)
    assert.equal(to.audio.currentTime,0)
    to.audio.currentTime=3.5
    music.update()
    for(const d of decks)assert.ok(Math.abs(d.node.gain.value**2-.5)<1e-8)
    music.pause()
    assert.ok(decks.every(d=>d.audio.paused))
    music.start()
    assert.equal(to.audio.currentTime,3.5)
    to.audio.currentTime=7
    music.update()
    assert.ok(from.audio.paused&&!to.audio.paused)
  }
  music.setVolume(.14)
  assert.equal(a.node.output.gain.value,.14)
  assert.equal(a.node.output,b.node.output)
})

test('Changing tracks again during a fade returns to the playing song without restarting it',t=>{
  const {context,decks}=player(t)
  const music=soundtrack(context,{},()=>{},.45)
  music.start()
  decks[0].audio.currentTime=52
  music.next()
  decks[1].audio.currentTime=.75
  music.update()
  music.next()
  assert.equal(decks[0].audio.currentTime,52)
  decks[0].audio.currentTime=54
  music.update()
  assert.ok(!decks[0].audio.paused&&decks[1].audio.paused)
})

test('The FPV score follows the playhead through edits, pauses, seeks and replays',t=>{
  const {context,decks}=player(t)
  for(const duration of [140,120]){
    const film=flightMusic(context,{},duration)
    const [a,b]=decks.slice(-2)
    assert.equal(a.audio.src,b.audio.src)
    assert.match(a.audio.src,/valleys-2\.mp3$/)
    const seek=time=>film.update(time*duration/140)
    seek(0)
    assert.ok(!a.audio.paused&&b.audio.paused)
    seek(34.65)
    assert.ok(Math.abs(a.node.gain.value-b.node.gain.value)<1e-6)
    seek(91)
    assert.ok(a.audio.paused&&!b.audio.paused)
    assert.ok(Math.abs(b.audio.currentTime-177.9)<1e-6)
    film.pause()
    assert.ok(a.audio.paused&&b.audio.paused)
    seek(130)
    assert.ok(Math.abs(a.audio.currentTime-245.9)<1e-6)
    seek(140)
    assert.ok(a.audio.paused&&b.audio.paused)
    seek(0)
    assert.equal(a.audio.currentTime,0)
  }
})
