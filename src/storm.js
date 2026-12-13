import {Vector4} from 'three/webgpu'
import {uniform} from 'three/tsl'
import {weatherAt} from './climate.js'
import {smooth,mix} from './atlas.js'
import {flightAt,duration} from './flight.js'

// One world sample drives the sun, water, sky, colour grade and ambience.
// Only snow, rain and drifting mist move at the frequency of a gust.
export const weather={air:new Vector4(),rain:0,snow:0,marsh:0,alpine:0,cover:0,sunlight:1}
export const province=uniform(weather.air)
const storm=uniform(new Vector4(0,0,0,1))
export const rain=storm.x,snow=storm.y,cover=storm.z,sunlight=storm.w

// The accelerated crossings can clear a ridge in 0.2 s. A symmetric
// exposure around the flight time keeps light from flashing at the tops.
// Bake just four scalar tracks so a replay and a seek agree exactly.
function flightWeather(){
  const hz=30,count=duration*hz,radius=17
  const state={air:new Vector4()}
  const keys=['alpine','marsh','rain','snow']
  const samples=keys.map(()=>new Float32Array(count+1))
  for(let i=0;i<=count;i++){
    const t=i/hz,{x,y,z}=flightAt(t)
    weatherAt(x,y,z,t,state)
    for(let k=0;k<keys.length;k++) samples[k][i]=state[keys[k]]
  }
  const weights=Array.from({length:radius*2+1},(_,i)=>(1-Math.cos(Math.PI*i/radius))/(2*radius))
  const tracks=samples.map(values=>values.map((_,i)=>{
    let sum=0
    for(let j=0;j<weights.length;j++) sum+=weights[j]*values[Math.max(0,Math.min(count,i+j-radius))]
    return sum
  }))
  return t=>{
    const u=Math.min(count,Math.max(0,t*hz)),i=Math.min(count-1,Math.floor(u))
    for(let k=0;k<keys.length;k++)weather[keys[k]]=mix(tracks[k][i],tracks[k][i+1],u-i)
  }
}
let sampleFlight
export function updateWeather(x,y,z,time,film=false){
  weatherAt(x,y,z,time,weather)
  if(film){
    sampleFlight??=flightWeather()
    sampleFlight(time)
  }
  const severity=weather.alpine+weather.marsh
  weather.cover=smooth(0,1,severity)
  weather.sunlight=1-smooth(0,.94,severity)
  storm.value.set(weather.rain,weather.snow,weather.cover,weather.sunlight)
}
