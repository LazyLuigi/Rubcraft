import {crossings} from './crossings.js'

// The close passes use landmark coordinates, with the entrance facing +Z.
// Convert each camera and aim point to world space before fitting the entire
// flight. A chapter marker is a bookmark, never a camera reset.
const shots=[
  ['Cherry Blossom Valley',0,[0,0,0,0],[
    [0,0,3.55,12,    0,1.45,-8,0,60],
    [2.4,.46,2.52,9.3,    4,1.42,-8,-5,60],
    [4.6,2.2,1.12,5.9,    9,1.37,-7,-13,65],
    [6.8,6.95,.78,2.6,    13,1.93,-7.8,8,72],
    [8.8,10.76,1.33,-2.61,    13,2.15,-7.8,19,75],
    [10.3,14.4,2.73,-3.44,    13,2.48,-7.8,12,74],
    [12,19.7,5.4,-3.65,    12.6,3,-11.8,20,70],
    [14,24.5,12.2,-11.2,    13,4.2,-11.4,25,65],
    [16,17.2,18.1,-19.5,    10,7.4,-5.7,23,60]
  ]],
  ['Cloud Pagoda',16,[355.2,48.3,-124.8,2],[
    [0,24,22,-18,    0,9,0,6,56],
    [2,25,15,2,    0,8,0,15,61],
    [4.2,12,10,16,    0,7,0,22,68],
    [6,0,12,16,    0,9,0,15,66],
    [8.1,-10,20,10,    0,13,0,4,63],
    [9.6,-13,21,0,    -3,7,-5,-16,68],
    [10.9,-10,11,-9,    -6,-12,-15,-24,77],
    [12,-6,-10,-14,    1,-36,-21,-17,83],
    [13.3,1.5,-36,-20,    7,-47,-26,12,82],
    [14.2,7,-43,-28.3,    10,-47,-42,14,77],
    [15,9,-45.9,-36,    10,-47,-50,0,72]
  ]],
  ['Fogbound Lighthouse',30,[240,.87,-9.6,2],[
    [0,-17.5,1.7,-23,    -16,1.2,-13,0,71],
    [1.8,-16,1,-14,    -10,1.2,-5,9,75],
    [3.3,-11.2,.48,-6,    -4,1.52,2,17,76],
    [5,-9.5,1.5,5.6,    0,4.7,2,19,72],
    [6.8,-4,4.6,10.2,    0,8.5,0,22,68],
    [8.5,6.1,9.6,9.3,    0,12.41,0,24,65],
    [10.5,10,14.83,-1,    0,14.4,0,16,60],
    [12.4,3.5,18.3,-10.6,    0,14,0,11,57],
    [14,-6.8,21,-12.1,    0,12,0,2,54]
  ]],
  ['Turquoise Palace',44.6,[-240,9.38,-9.6,2],[
    [0,16,17,-15,    0,6,0,3,54],
    [2.1,17,13,-1,    0,7,0,13,57],
    [4.2,10.8,10.5,11,    0,7.3,0,18,61],
    [6,1,7.8,17.4,    0,5,0,15,62],
    [8,-6.2,4.1,16.3,    0,3.8,0,0,67],
    [9.9,-6.7,1.8,11.4,    0,2.5,1,-16,71],
    [11.6,-2.7,1.51,8.2,    0,2.3,1,-13,72],
    [12.9,0,2.22,5.2,    0,2.38,-5,2,75],
    [14,.12,2.15,2,    .7,2.32,-6,-6,77]
  ]],
  ['Red Arch Aqueduct',61,[201.6,34.98,-336,0],[
    [0,0,2.12,1.88,    0,2,-11,1,77],
    [1.3,0,2.08,-5.75,    4,1.6,-15,-12,76],
    [3,6,3,-14,    15,0,-13,-26,73],
    [4.8,16.4,5,-12.4,    19,0,-1,-32,69],
    [6.6,20.7,9,0,    5,4,6,-22,64],
    [8.5,13,13,12,    0,5,0,-18,62],
    [10.3,3,11.7,16.2,    0,6,0,-12,62],
    [11.5,.4,8.35,10.6,    0,6.53,0,5,66],
    [12.6,0,6.85,4,    0,6.8,-8,3,72],
    [13.7,0,6.85,-3.2,    0,6.4,-13,0,75],
    [15,0,5.6,-15,    -1,2.8,-26,8,76]
  ]],
  ['Ember Gate',79,[86.4,12.58,336,2],[
    [0,-27,22,36,    0,5,5,8,64],
    [2.3,-14,11,28,    2,3,6,-14,69],
    [4.1,3,4,23,    1,4,4,22,73],
    [6.2,5.9,1.6,15,    0,4,0,21,72],
    [7.6,1.7,1.35,10,    0,2.4,0,8,72],
    [8.65,0,1.9,5,    0,2,-5,-4,76],
    [9.55,0,1.92,-1.7,    0,2.45,-12,0,80],
    [10.7,0,3.2,-10,    -9,5,-20,18,77],
    [12.2,-6.2,10,-16,    -16,9,-9,25,73],
    [14,-15,19,-9,    -15,11,5,7,68]
  ]],
  ['Dawn Portal',94.2,[220.8,57.9,-278.4,1],[
    [0,-26,-13,-5,    0,-4,0,10,64],
    [2.1,-21,-7,11,    0,0,0,21,68],
    [4,-11,2,19,    0,4,0,23,70],
    [6.1,4,9,19,    0,6,0,18,65],
    [8,11,12,12,    0,6.3,0,4,61],
    [9.65,7,9.8,11,    0,6.8,0,-17,65],
    [11,1.14,8.64,8,    0,8.38,0,-9,70],
    [12.05,0,9.03,4,    0,9,-6,0,74],
    [13,0,9,-2,    0,8.9,-9,0,76],
    [14.1,0,8.8,-11,    0,3,-24,-74,79],
    [15,0,7,-20,    0,-1,-34,-169,80],
    [16,0,2,-31,    0,-9,-46,-257,79]
  ]],
  ['Back to the Falls',109.8,[0,0,0,0],[
    [0,-18,48,-31,    -15,18,-15,4,79],
    [1.65,-16,27,-24,    -13,5,-12,7,78],
    [2.8,-14.5,10.9,-18.5,    -11,1.3,-12.5,-12,79],
    [3.86,-12.8,3.15,-14.83,    -5,1.3,-10,-25,77],
    [5.4,-6,1.22,-9.3,    6,1.7,-6,-12,73],
    [6.95,1.1,.83,-5.4,    11,2.7,-9,14,70],
    [8.9,6.7,1.7,1.2,    12.1,3.1,-8.4,18,68],
    [10.8,6.14,3,7,    6.7,2.88,-9.3,7,64],
    [13.3,2.76,3.91,11,    2.4,1.93,-8.45,3,61],
    [16,0,3.55,12,    0,1.45,-8,0,60]
  ]]
]

const railDuration=120
const departures=[9,25.9,37.5,50.65,69.65,87.05,104,railDuration]
const rad=Math.PI/180
const frames=[]
function insert(t,x,y,z,yaw,pitch,roll,fov) {
  const prior=frames.at(-1)
  if(prior){
    yaw+=2*Math.PI*Math.round((prior[4]-yaw)/(2*Math.PI))
    roll+=2*Math.PI*Math.round((prior[6]-roll)/(2*Math.PI))
  }
  frames.push([t,x,y,z,yaw,pitch,roll,fov])
}
shots.forEach(([,start,[cx,cy,cz,turn],keys],id)=>{
  const c=Math.cos(turn*Math.PI/2),s=Math.sin(turn*Math.PI/2)
  const scale=(departures[id]-start)/keys.at(-1)[0]
  for(const [t,x,y,z,u,v,w,bank,fov] of keys){
    const yaw=Math.atan2(x-u,z-w)+turn*Math.PI/2
    const pitch=Math.atan2(v-y,Math.hypot(x-u,z-w))
    insert(start+t*scale,cx+x*c+z*s,cy+y,cz+z*c-x*s,yaw,pitch,bank*rad,fov)
  }
  for(const [t,x,y,z,heading,pitch,bank,fov] of crossings[id]??[])
    insert(t,x,y,z,-heading*rad,pitch*rad,bank*rad,fov)
})

// Monotone cubic interpolation, with one shared tangent at each knot.
// That includes both ends of each speed ramp and all camera rotations.
const slopes=frames.map((p,i)=>p.map((_,j)=>{
  const a=frames[i-1],b=frames[i+1]
  if(!a||!b)return 0
  const left=(p[j]-a[j])/(p[0]-a[0]),right=(b[j]-p[j])/(b[0]-p[0])
  if(left*right<=0)return 0
  return 2*left*right/(left+right)
}))

// Fit a continuous camera rail once, independent of display refresh rate.
// Round the path a little, but let the gaze anticipate each bend over a
// longer interval. Sampling both sides avoids the lag of a chase camera.
const hz=60,count=railDuration*hz
function makeRail(){
  const raw=Array.from({length:7},()=>new Float64Array(count+1))
  let index=0
  for(let n=0;n<=count;n++){
    const t=n/hz
    while(index<frames.length-2&&frames[index+1][0]<t)index++
    const a=frames[index],b=frames[index+1],h=b[0]-a[0],u=(t-a[0])/h,q=1-u
    for(let j=1;j<=7;j++){
      raw[j-1][n]=(1+2*u)*q*q*a[j]+u*u*(1+2*q)*b[j]+h*u*q*(q*slopes[index][j]-u*slopes[index+1][j])
    }
  }
  function soften(values,sigma,lead=0){
    const radius=Math.ceil(sigma*hz*3.5)
    const weights=Array.from({length:2*radius+1},(_,i)=>Math.exp(-.5*((i-radius)/hz/sigma)**2))
    const total=weights.reduce((s,w)=>s+w)
    return values.map((value,n)=>{
      const start=n-radius+lead
      let sum=0
      for(let k=0;k<weights.length;k++)sum+=weights[k]*values[Math.max(0,Math.min(count,start+k))]
      // Keep the framing and the full stop at the two ends of the loop.
      const u=Math.min(1,n/hz,(count-n)/hz)
      return value+(sum/total-value)*u*u*(3-2*u)
    })
  }
  const [x,y,z,heading,tilt,bank,lens]=raw
  const yaw=soften(heading,.345,3)
  const pitch=soften(tilt,.375,3)
  const roll=soften(bank,.365).map((a,i)=>{
    // Couple banking to turn rate, retaining the pilot's deliberate roll.
    const delta=yaw[Math.min(count,i+12)]-yaw[Math.max(0,i-12)]
    const turn=Math.tanh(delta/(24*rad))*9*rad
    const weight=Math.min(1,i/hz,(count-i)/hz)
    const window=Math.max(0,Math.min(1,(i/hz-100)*.6,(107-i/hz)*.6))
    const stunt=window*window*(3-2*window)
    const unwind=i/hz>103.5?-2*Math.PI:0
    return a+(1-stunt)*weight*(turn-.44*(a-unwind))
  })
  const fov=soften(lens,.65).map(a=>60+(a-60)*.52)
  return [soften(x,.185),soften(y,.17),soften(z,.185),yaw,pitch,roll,fov]
}
const rail=makeRail()
function sampleRail(t,id){
  const i=Math.min(count-1,Math.floor(t*hz)),u=t*hz-i
  const sample=values=>{
    if(u===1)return values[i+1]
    const a=values[i],b=values[i+1]
    const v=i?(b-values[i-1])*.5:0,w=i<count-1?(values[i+2]-a)*.5:0
    return a+u*(v+u*(3*(b-a)-2*v-w+u*(v+w-2*(b-a))))
  }
  return {x:sample(rail[0]),y:sample(rail[1]),z:sample(rail[2]),yaw:sample(rail[3]),
    pitch:sample(rail[4]),roll:sample(rail[5]),fov:sample(rail[6]),id}
}

// Keep the authored rail, including its framing, banking and clearance.
// Only its playback clock slows down, and only between landmarks.
export function createFlight(search){
  const cruise=new URLSearchParams(search).get('cruise')==='100'?1:.7
  const snap=t=>Math.round(t*20)/20 // Match the scrubber's 50 ms steps.
  let delay=0
  const chapters=shots.map(([name,at],id)=>{
    const start=snap(at+delay),depart=snap(departures[id]+delay)
    const arrival=shots[id+1]?.[1]??railDuration
    // Two symmetric speed ramps of ~0.6 s together spend the equivalent
    // of one ramp at full speed. Round cumulative time to avoid drift.
    const travel=arrival-departures[id]
    if(travel)delay+=(travel-.6)*(1/cruise-1)
    return {name,start,depart,end:snap(arrival+delay)}
  })
  const duration=chapters.at(-1).end
  function flightAt(time){
    const t=Math.max(0,Math.min(duration,time))
    const id=chapters.findLastIndex(c=>c.start<=t)
    const {start,depart,end}=chapters[id]
    if(cruise===1)return sampleRail(t,id)
    if(t===duration)return sampleRail(railDuration,id)
    if(t<=depart)return sampleRail(shots[id][1]+(t-start),id)

    // Integrate a smoothstep speed from 1 to cruise at both ends.
    // Solve the ramp length after snapping so the plateau is exactly
    // 70% and speed and acceleration join the close passes continuously.
    const from=departures[id],to=shots[id+1][1]
    const ramp=(to-from-cruise*(end-depart))/(1-cruise)
    const nearDeparture=t-depart<end-t
    const dt=nearDeparture?t-depart:end-t
    const u=Math.min(1,dt/ramp)
    const travelled=cruise*dt+(1-cruise)*ramp*u*(1-u*u*(1-.5*u))
    return sampleRail(nearDeparture?from+travelled:to-travelled,id)
  }
  return {chapters,duration,flightAt}
}

export const {chapters,duration,flightAt}=createFlight(globalThis.location?.search)
