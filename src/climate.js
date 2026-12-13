import {climate,land,snowline,smooth} from './atlas.js'

// Sample the permanent snow cover on a world-aligned lattice. Cache just
// one footprint, addressed modulo 16. The tags keep teleports and replay
// independent of the order in which the terrain was visited.
const spacing=4, radius=8
const east=new Float64Array(256).fill(NaN),south=new Float64Array(256)
const cover=new Float64Array(256),area={zone:0}
function snowCover(i,k){
  const index=(i&15)*16+(k&15)
  if(east[index]!==i||south[index]!==k){
    const x=i*spacing,z=k*spacing,h=land(x,z,area)
    east[index]=i
    south[index]=k
    cover[index]=area.zone?0:smooth(-2,2,h-snowline(x,z))
  }
  return cover[index]
}

// Each snowy crest influences the air up to 32 m away. A narrow spire can
// sustain a squall on its own. Both weight and slope vanish at the edge.
function mountains(x,z){
  const u=x/spacing,v=z/spacing,i0=Math.floor(u),k0=Math.floor(v)
  let snow=0
  for(let i=i0-radius+1;i<=i0+radius;i++){
    const dx=u-i
    for(let k=k0-radius+1;k<=k0+radius;k++){
      const dz=v-k,w=1-(dx*dx+dz*dz)/(radius*radius)
      if(w>0)snow=Math.max(snow,w*w*snowCover(i,k))
    }
  }
  return snow
}

export function weatherAt(x,y,z,time,state){
  const {air}=state
  climate(x,z,air)
  // Two travelling waves give the squalls a direction without retaining
  // frame history. Clouds thin above the wetlands and the highest peaks.
  const gust=.8+.13*Math.sin(time*.49-x*.024+z*.013)
    +.07*Math.sin(time*1.17-x*.047-z*.023)
  state.marsh=air.y*(1-smooth(20,50,y))
  const cold=(1-air.x-air.y-air.z-air.w)
    *smooth(9,23,y)*(1-smooth(60,90,y))
  state.alpine=cold>0?cold*mountains(x,z):0
  state.rain=state.marsh*gust
  state.snow=state.alpine*gust
  return state
}
