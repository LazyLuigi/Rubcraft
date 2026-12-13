import {critters} from './critters.js'
import {hash,lava} from './atlas.js'
import {cell,center,level,S} from './terrain.js'

// Repeated entries are weights. The local surface matters even inside one
// climate: a pool in the marsh attracts a different swarm from a dry bank.
const marsh=['fly','fly','fly','fly','dragonfly','firefly','dragonfly']
const water=['dragonfly','dragonfly','firefly','fly','butterfly']
const flowers=['bee','bee','bee','butterfly','butterfly','grasshopper','beetle']
const habitats={
  'Cherry Blossom Valley':flowers,
  'Wildflower Meadows':flowers,
  'Pink Blossom Orchards':['bee','bee','butterfly','bee','butterfly','beetle'],
  'Amber Woods':['firefly','firefly','moth','butterfly','beetle','grasshopper'],
  'Fir Forest':['moth','firefly','beetle','beetle','bee','grasshopper'],
  'Frostbound Peaks':['moth','moth','beetle'],
  'Granite Highlands':['grasshopper','moth','lizard','beetle','butterfly'],
  'Misty Marshes':marsh,
  'Jade Waters':water,
  'Golden Dunes':['scorpion','lizard','lizard','beetle','scorpion','moth'],
  'Ocher Canyons':['lizard','scorpion','lizard','grasshopper','moth'],
  'Scorched Lands':['beetle','scorpion','moth','firefly','lizard']
}
const {sin,cos,min,max,hypot,floor}=Math
const pitch=7*S,radius=26
const groups={fly:5,firefly:3,bee:2,butterfly:2,dragonfly:1,moth:1}

// Keep the entire loop on a terrace. A one-block ledge is enough for a
// beetle, while a lizard needs room to turn its tail without clipping.
function space(world,x,y,z,body,hover,sky){
  let free=sky?1.25:world.clearing(x,z,1.65)
  const foot=level(y-.01)
  for(let i=cell(x-free);i<=cell(x+free);i++){
    const dx=max(0,Math.abs(center(i)-x)-S*.5)
    for(let k=cell(z-free);k<=cell(z+free);k++){
      const dz=max(0,Math.abs(center(k)-z)-S*.5)
      if(dx*dx+dz*dz>=free*free)continue
      if(!world.inRange(i,k)||world.read(i,foot+1,k)>=0||world.read(i,foot+2,k)>=0){
        free=hypot(dx,dz)
        continue
      }
      const block=world.read(i,foot,k)
      if((!hover&&block<0)||block===13)free=hypot(dx,dz)
    }
  }
  return free-body
}

export function colony(world,i,k,sky=false){
  const dice=seed=>hash(i,k,seed+(sky?7000:0))
  for(let n=0;n<5;n++){
    const x=center(i*7+1+floor(5*dice(100+n)))
    const z=center(k*7+1+floor(5*dice(150+n)))
    if(!world.inRange(cell(x),cell(z)))continue
    // The hand-built mill is independent of the procedural foundations.
    if(!sky&&x>5&&x<25&&z>-23&&z< -4)continue
    const h=sky?world.islandTop(x,z):world.ground(x,z)
    if(!Number.isFinite(h))continue
    const region=world.biome(x,z),wet=h<0
    if(!sky&&region==='Scorched Lands'&&lava(x,z))continue
    const choices=sky?flowers:region==='Misty Marshes'?marsh:wet?water:habitats[region]
    let kind=choices[floor(dice(240)*choices.length)]
    if(!sky&&!wet&&h<1.2&&dice(251)<.48&&
       (world.ground(x+2,z)<0||world.ground(x-2,z)<0||world.ground(x,z+2)<0||world.ground(x,z-2)<0))kind='crab'
    const model=critters[kind],hover=model.mode==='hover'
    const scale=1+(.44*dice(301)),body=model.size*scale*.51
    const free=space(world,x,wet?0:h,z,body,hover,sky)
    if(free<.1)continue
    if(sky&&world.support(x,h,z,free+body,2)>h+.01)continue
    const count=hover?min(groups[kind]+floor(dice(355)*2),1+floor(free/(body*1.6))):1
    const members=[]
    for(let j=0;j<count;j++){
      const seed=dice(410+j)
      const r=free*(.42+.54*dice(500+j))
      const speed=(kind==='lizard'?1.72:kind==='dragonfly'?1.5:hover?.93:.48)*(.74+seed*.56)
      const base=max(0,h)+(hover?(kind==='dragonfly'?.58:.88)+.71*dice(600+j):0)
      members.push({model,kind,x,z,base,hover,r,speed,seed,scale:scale*(1-.18*dice(700+j)),offset:j*6.283/count})
    }
    return {x,z,region,kind,sky,members}
  }
  return null
}

// Phase is a function of global time and the fixed home, so backtracking
// and film seeks never have to replay a simulation from the start.
function pose(a,time){
  const t=time+a.seed*35
  const dart=a.hover?1.8:2.6
  const pulse=sin(t*dart+a.seed)
  const cycle=t+(.92/dart)*pulse
  const angle=a.offset+cycle*a.speed/max(.28,a.r)
  const s=sin(angle),c=cos(angle)
  const reach=a.hover?a.r*(.82+.18*sin(t*1.52)):a.r
  a.px=a.x+reach*s
  a.pz=a.z+reach*.74*c
  a.py=a.base
  a.yaw=Math.atan2(c,-.74*s)
  a.move=.54+.46*cos(t*dart+a.seed)
  a.phase=cycle*a.speed*6.283/max(.24,a.model.size*.75)
  a.age=time
  if(a.hover)a.py+=.19*sin(t*2.7)+.09*sin(angle*2.1)+.055*cos(t*6.4)
}

export function smallWildlife(world){
  const homes=new Map()
  let cx=Infinity,cz=Infinity,revision=world.editRevision
  function load(x,z){
    if(revision!==world.editRevision){
      revision=world.editRevision
      homes.clear()
    }else if(hypot(x-cx,z-cz)<2.8)return
    cx=x;cz=z
    for(const [key,c] of homes)if(hypot(c.x-x,c.z-z)>radius+9)homes.delete(key)
    const reach=radius+6
    for(let i=floor((x-reach)/pitch);i<=floor((x+reach)/pitch);i++){
      for(let k=floor((z-reach)/pitch);k<=floor((z+reach)/pitch);k++){
        const key=i*65536+k,u=(i+.5)*pitch,v=(k+.5)*pitch
        if(homes.has(key)||hypot(u-x,v-z)>reach)continue
        const local=colony(world,i,k)
        const sky=world.islandTop&&colony(world,i,k,true)
        homes.set(key,{x:u,z:v,local,sky})
      }
    }
  }
  function visit(group,time,camera,visible,draw){
    if(!group)return
    const dx=group.x-camera.x,dz=group.z-camera.z
    const horizontal=dx*dx+dz*dz
    if(horizontal>=radius*radius)return
    for(const a of group.members){
      const dy=a.base-camera.y,d2=dx*dx+dy*dy+dz*dz
      if(d2>=radius*radius||!visible(a.x,a.base,a.z,a.r+a.model.size+.6))continue
      pose(a,time)
      const edge=d2<=(radius-6)**2?1:(radius-Math.sqrt(d2))/6
      // Only a group whose orbit can reach the eye needs the near fade.
      const near=horizontal>(a.r+.93)**2?1:
        max(0,min(1,(hypot(a.px-camera.x,a.py-camera.y,a.pz-camera.z)-.33)/.6))
      if(near>0)draw(a,edge*near)
    }
  }
  function update(time,camera,visible,draw){
    load(camera.x,camera.z)
    for(const c of homes.values()){
      visit(c.local,time,camera,visible,draw)
      visit(c.sky,time,camera,visible,draw)
    }
  }
  return {update,homes}
}
