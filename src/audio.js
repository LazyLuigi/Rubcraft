import {weather} from './storm.js'
import {soundtrack,flightMusic} from './soundtrack.js'

// The audio graph is created by a user gesture. All voices share a short,
// stereo noise buffer, with independent playback offsets and filters.
export function createAudio({onTitle,volume=.45,filmDuration}={}) {
  let context, output, noise, wind, leaves, falls, spray
  let shower, squall, music
  let enabled = true
  let nextGust = 0, nextWave = 0, nextBird = 0, nextStep = 0
  const random = (a, b) => a + Math.random() * (b - a)

  function filteredNoise(type, frequency, q, loop = false) {
    const source = context.createBufferSource()
    source.buffer = noise
    source.loop = loop
    const filter = context.createBiquadFilter()
    filter.type = type
    filter.frequency.value = frequency
    filter.Q.value = q
    source.connect(filter)
    return {source, filter}
  }

  function ambience(type, frequency, q) {
    const {source, filter} = filteredNoise(type, frequency, q, true)
    const gain = context.createGain()
    gain.gain.value = 0
    filter.connect(gain).connect(output)
    source.start(0, random(0, noise.duration))
    return gain.gain
  }

  function start(filmTime) {
    if (!enabled) return
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext
      if (!Audio) { enabled = false; return }
      context = new Audio()
      output = context.createGain()
      output.gain.value = 0
      output.connect(context.destination)
      noise = context.createBuffer(2, context.sampleRate * 4, context.sampleRate)
      for (let channel = 0; channel < 2; channel++) {
        const data = noise.getChannelData(channel)
        for (let i = 0; i < data.length; i++) data[i] = random(-1, 1)
      }
      wind = ambience('lowpass', 385, -3)
      leaves = ambience('bandpass', 2150, .83)
      falls = ambience('lowpass', 1360, -2)
      spray = ambience('bandpass', 3860, .87)
      nextBird = context.currentTime + random(3, 8)
      nextWave = context.currentTime + .5
      output.gain.setTargetAtTime(.56, context.currentTime, .14)
      if(onTitle)music=soundtrack(context,output,onTitle,volume)
      if(filmDuration)music=flightMusic(context,output,filmDuration)
    }
    if (context.state === 'suspended' || context.state === 'interrupted') {
      context.resume().catch(() => {}) // A later gesture can retry.
    }
    if(onTitle&&!document.hidden)music?.start()
    if(filmDuration&&Number.isFinite(filmTime))music.update(filmTime)
  }

  function toggle() {
    enabled = !enabled
    if (enabled) start()
    else music?.pause()
    if (context) output.gain.setTargetAtTime(enabled ? .56 : 0, context.currentTime, .027)
    return enabled
  }

  function envelope(node, when, attack, duration, level) {
    const gain = context.createGain()
    gain.gain.setValueAtTime(0, when)
    gain.gain.linearRampToValueAtTime(level, when + attack)
    gain.gain.exponentialRampToValueAtTime(.00001, when + duration)
    node.connect(gain).connect(output)
  }

  function rustle(when, frequency, volume, duration, attack = .008) {
    const {source, filter} = filteredNoise('bandpass', frequency, .85)
    envelope(filter, when, attack, duration, volume)
    source.start(when, random(0, noise.duration - duration), duration)
  }

  function tone(when, from, to, volume, duration, pan = 0, peak = 0) {
    const osc = context.createOscillator()
    osc.frequency.setValueAtTime(from, when)
    if (peak) osc.frequency.exponentialRampToValueAtTime(peak, when + duration * .29)
    osc.frequency.exponentialRampToValueAtTime(to, when + duration)
    let node = osc
    if (pan && context.createStereoPanner) {
      node = context.createStereoPanner()
      node.pan.value = pan
      osc.connect(node)
    }
    envelope(node, when, duration * (peak ? .21 : .064), duration, volume)
    osc.start(when)
    osc.stop(when + duration)
  }

  function birdsong(now) {
    const base = random(1740, 2620), pan = random(-.8, .8)
    const count = Math.floor(random(2, 5))
    for (let i = 0; i < count; i++) {
      const f = base * random(.91, 1.1)
      const length = random(.104, .224)
      tone(now, f, f * random(.72, 1.08), random(.006, .013), length, pan, f * random(1.13, 1.59))
      now += length * random(.86, 1.73)
    }
  }

  function play(name) {
    if (!enabled || !context || context.state !== 'running') return
    const now = context.currentTime
    if (name === 'break') {
      tone(now, 177, 52, .083, .17)
      rustle(now, 560, .34, .27)
      for (let i = 0; i < 5; i++) {
        rustle(now + random(.012, .13), random(960, 3480), .097, random(.044, .115), .002)
      }
    } else if (name === 'place') {
      tone(now, random(183, 219), 64, .1, .155)
      tone(now, 413, 219, .028, .077)
      rustle(now, 850, .198, .099, .002)
    } else if (name === 'jump') {
      rustle(now, 468, .132, .254, .049)
      rustle(now, 1832, .043, .172)
    } else if (name === 'select') {
      tone(now, 627, 338, .037, .059)
      rustle(now, 2400, .042, .037, .002)
    }
  }

  function update(time, position, walking, swimming) {
    if (!enabled || !context || context.state !== 'running') return
    music?.update(time)
    const now = context.currentTime
    if (now >= nextGust) {
      const {x, y, z} = position
      const distance = Math.min(
        Math.hypot(x + 17.6, y, z + 19.8),
        Math.hypot(x + 11.9, y, z + 19.8),
        Math.hypot(x - 10.7, y, z + 7.8) * 1.75,
      )
      const near = 1 / (1 + (distance / 9) ** 2)
      const gust = .49 + .24 * Math.sin(time * .57) + .21 * Math.sin(time * 1.36) + random(0, .06)
      const {rain, snow} = weather
      wind.setTargetAtTime(.023 + .041 * gust + snow * .118, now, .56)
      // Start storm voices on the first crossing and keep the release soft
      // on exiting a storm or jumping to a different flight chapter.
      if (snow > .01) squall ??= ambience('bandpass', 765, 3.8)
      squall?.setTargetAtTime(.047 * snow * (.35 + gust), now, .37)
      if (rain > .01) {
        shower ??= ambience('bandpass', 2770, .45)
        for (let i = 0; i < 4; i++) {
          rustle(now + random(0, .18), random(1300, 6200), random(.006, .023) * rain,
            random(.016, .063), .002)
        }
      }
      shower?.setTargetAtTime(.062 * rain, now, .23)
      leaves.setTargetAtTime(.003 + .013 * gust, now, .29)
      falls.setTargetAtTime(.089 * near, now, .25)
      spray.setTargetAtTime(.018 * near, now, .22)
      nextGust = now + .18
    }
    if (now >= nextWave) {
      const volume = swimming ? .085 : .038 / (1 + (position.y / 5) ** 2)
      rustle(now, random(480, 880), volume, 1.47, .32)
      rustle(now + .15, random(1040, 1910), volume * .53, 1.06, .34)
      nextWave = now + random(1.24, 3.91)
    }
    if (now >= nextBird) {
      birdsong(now)
      nextBird = now + random(9, 23)
    }
    if (walking && now >= nextStep) {
      if (swimming) {
        rustle(now, 648, .15, .55, .082)
        rustle(now + .032, 2113, .056, .28, .023)
        tone(now + .087, 312, 683, .016, .102)
      } else {
        tone(now, random(105, 134), 54, .032, .124)
        rustle(now, random(393, 581), .143, .169)
        rustle(now + .028, random(1183, 1658), .052, .197)
      }
      nextStep = now + (swimming ? .64 : .364)
    }
  }

  if(onTitle)document.addEventListener('visibilitychange',()=>{
    if(document.hidden)music?.pause()
    else if(enabled)music?.start()
  })
  function musicVolume(value){
    volume=value
    music?.setVolume(value)
    if(!context&&value>0)start()
  }
  function nextTrack(){
    if(!context)start()
    music?.next()
  }
  return {start, toggle, get enabled() { return enabled }, update, play, musicVolume, nextTrack}
}
