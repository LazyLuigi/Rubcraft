// Fields are sampled in absolute metres. Every octave is independent of the
// order regions are visited, including in the negative quadrants.
export function hash(x,z,seed=7381) {
  let n=Math.imul(x,0x1f1f1f1f)^Math.imul(z,0x596cd147)^Math.imul(seed,0x9e3779b1)
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
}

export const mix=(a,b,t)=>a+(b-a)*t
export const clamp01=v=>Math.min(1,Math.max(0,v))
const ease=t=>t*t*(3-2*t)
export const smooth=(a,b,x)=>ease(clamp01((x-a)/(b-a)))
function noise(x,z,scale,seed){
  const u=(x*.8-z*.6)/scale,v=(x*.6+z*.8)/scale
  const i=Math.floor(u),k=Math.floor(v)
  const t=ease(u-i)
  return mix(mix(hash(i,k,seed),hash(i+1,k,seed),t),
    mix(hash(i,k+1,seed),hash(i+1,k+1,seed),t),ease(v-k))
}
const field=(x,z,s,f)=>2*noise(x,z,s,f)-1

// A chain of real summits frames the source valley. These ridges continue into
// the same terrain the player mines and walks on, including the distant snow.
const summits=[
  [-63,-105,33,1.63],[-43,-104,20,1.17],[-24,-82,15,1.43],[-17,-108,19,1.14],
  [5,-116,28.6,.94],[14,-114,23,1.37],[22,-118,25,1.14],
  [-11,-113,23,1.05],[-18,-106,19,1],[9,-118,25,1.6],[32,-106,23,1.27],
  [18,-63,16,2.1],[22,-68,24.5,3.8],[25,-68,19.5,2.3],[29,-73,25,3.16],[32,-82,30,3.28],
  [36,-82,25,2.28],[38,-85,30,1.85],[43,-83,30,1.4],[45,-70,22,1.63],[54,-85,29,1.63],
  [63,-99,35,1.82],[77,-111,40,1.74],[87,-114,40,1.35],[96,-110,40,1.05],
  [68,-107,40,1.29],[82,-116,45,1.62],[95,-117,37,1.63],[111,-119,57,1.21],
  [60,-58,26,1.97],[74,-61,33,1.58],[101,-44,27,1.37],
  [-88,-29,39,1.35],[-97,16,43,1.16],[-65,32,14,1.42],
  [-25,98,36,1.61],[29,112,38,1.17],[57,63,26,1.48],[69,55,26,2.08]
]
// Only the nearby peaks can affect a point in the valley. Include the
// maximum displacement of both warp octaves when bounding each summit.
const summitTiles=new Map()
const tileAt=x=>Math.floor(x/16)
for(const peak of summits) {
  const [x,z,height,slope]=peak,reach=height/slope+4.6
  for(let i=tileAt(x-reach);i<=tileAt(x+reach);i++) {
    for(let k=tileAt(z-reach);k<=tileAt(z+reach);k++) {
      const key=i*64+k
      if(!summitTiles.has(key)) summitTiles.set(key,[])
      summitTiles.get(key).push(peak)
    }
  }
}
function alps(x,z,hills,fracture){
  const river=Math.abs(x-3-5*Math.sin(z*.105)-3*Math.cos(.18*z))
  const bank=smooth(2,32,river)
  const bed=z<0?mix(-1.45,3.8+hills*1.6,smooth(2.6,8.3,river)):3.7
  const ramp=bank*(4.8+hills*3.9+fracture*1.8)
  const base=bed+ramp+smooth(30,60,-z)*smooth(9,24,river)*(2.6+1.6*field(x,z,11,101))
  const nearby=summitTiles.get(tileAt(x)*64+tileAt(z))
  if(!nearby) return base
  const warp=field(x,z,14,71)*2.8+field(x,z,5,131)*1.8
  let ridge=0
  for(const peak of nearby) {
    const height=peak[2],slope=peak[3]
    const dx=Math.abs(x-peak[0]+warp),dz=Math.abs(z-peak[1]-warp*.47)
    if(dx*slope<height && dz*slope<height){
      const r=Math.sqrt(dx*dx+dz*dz)
      ridge=Math.max(ridge,height-slope*r)
    }
  }
  if(ridge===0) return base
  const buttress=3.55*field(x,z,8.52,66)+2.32*field(x,z,3.15,136)
  const eroded=ridge*(1.015+fracture*.083)+warp*.41+field(x,z,1.65,444)*1.45+buttress*.69
  return mix(base,Math.max(base,eroded),smooth(0,7,ridge))
}

// A warped lattice gives each geological formation a fixed centre. All four
// nearby centres can contribute at a boundary. The support radius plus the
// maximum centre offset is less than the lattice pitch, so no search beyond
// the four corners is needed.
const spacing=320
const names=['','Golden Dunes','Misty Marshes','Scorched Lands','Ocher Canyons']
// Keep only the four centres around the most recently sampled tile. Hundreds
// of neighbouring voxels share them, and travelling never grows this cache.
let tileX, tileZ
const centres=[]
function loadCentres(ix,iz){
  tileX=ix; tileZ=iz
  centres.length=0
  for(let i=ix;i<=ix+1;i++) for(let k=iz;k<=iz+1;k++) {
    let a=i*spacing,b=k*spacing,radius=193,id
    // The first four formations can all be found on foot from the mill.
    if(Math.abs(i)<=1 && Math.abs(k)<=1) {
      if(i===-1 && k===0) id=1
      else if(i===1 && k===0) id=2
      else if(i===0 && k===1) id=3
      else if(i===1 && k===-1) { id=4; a=250; b=-250 }
      else continue
    } else {
      const climate=hash(i,k,5281)
      if(climate>=.72) continue
      id=1+Math.floor(climate/.18)
      a+=(hash(i,k,114)-.5)*134
      b+=(hash(i,k,125)-.5)*134
      radius=157+hash(i,k,276)*64
    }
    centres.push({a,b,radius,id})
  }
}
function province(x,z,range){
  if(range<=170) return null
  const u=x+field(x,z,93,605)*25+field(x,z,26,607)*8
  const v=z+field(x,z,87,701)*25+field(x,z,23,713)*8
  const ix=Math.floor(u/spacing),iz=Math.floor(v/spacing)
  if(tileX!==ix || tileZ!==iz) loadCentres(ix,iz)
  let best=0,second=0,kind=0,dx=0,dz=0
  for(const {a,b,radius,id} of centres) {
    const du=u-a,dv=v-b,d2=du*du+dv*dv
    if(d2>=radius*radius) continue
    const depth=radius-Math.sqrt(d2)
    if(depth>best) {
      second=best; best=depth; kind=id; dx=x-a; dz=z-b
    } else if(depth>second) second=depth
  }
  if(!kind) return null
  // Return to the ordinary foothills where provinces touch. This also keeps
  // the elevation continuous when two different formations trade places.
  const foothills=smooth(170,225+(u-x)*.47+(v-z)*.28,range)
  const weight=foothills*smooth(0,77,best-second)
  return {kind,dx,dz,weight,zone:weight>=.5?kind:0}
}

export function zone(x,z){
  return province(x,z,Math.max(Math.abs(x),Math.abs(z)))?.zone??0
}

// Use the continuous terrain weight, not the label at the biome boundary.
export function climate(x,z,weights) {
  const p=province(x,z,Math.max(Math.abs(x),Math.abs(z)))
  weights.set(0,0,0,0)
  if(p) weights.setComponent(p.kind-1,p.weight)
}

function dunes(x,z){
  // Windward slopes run longer than the lee faces. The smaller transverse
  // wave breaks the crests into individual dunes.
  const drift=.84*x+.45*z+field(x,z,43,541)*9+field(x,z,17,523)*2.1
  const phase=drift*.143
  const swell=.5+.433*(Math.sin(phase)-.26*Math.sin(phase*2))
  const bank=field(x,z,72,512)
  return 3.2+bank*1.72+(8.3+3.1*bank)*swell+field(x,z,18,616)*1.45
    +.57*Math.cos(phase*2.7+.079*z)+.174*field(x,z,3.4,258)
}

function marsh(x,z){
  const hummock=.64*field(x,z,22,524)+.58*field(x,z,9.8,431)
    +.24*field(x,z,3.9,201)+.26*field(x,z,44,327)
  return -.127+1.57*hummock+.71*smooth(.28,.72,hummock)
}

function mesa(x,z,dx,dz){
  const erosion=field(x,z,13,582)*2.7+field(x,z,4.8,199)*1.08
  const gulch=Math.abs(dx+Math.sin(dz*.056)*10+Math.sin(dz*.17)*2.6+erosion)
  const side=Math.abs(field(x,z,51,771)+.24*field(x,z,18,661))
  const edge=Math.min(gulch,side*52)+erosion*.43
  const base=1.34+.98*field(x,z,28,377)+.41*field(x,z,4.1,151)
  // Erosion exposes successive beds of sandstone separated by broad benches.
  return base+4.4*smooth(2,7,edge)+8.7*smooth(8,10.5,edge)
    +6.7*smooth(14,17,edge)+4.2*smooth(18,23,edge)
    +8.2*smooth(25,28,edge)+field(x,z,36,945)*smooth(8,22,edge)*2.26
}

const ventRadius=(x,z,dx,dz)=>Math.sqrt(dx*dx+dz*dz)+field(x,z,8,119)*1.26+field(x,z,3,118)*.48
const fissure=(x,z)=>Math.abs(field(x,z,31,611)+.18*field(x,z,8,707))
function volcanic(x,z,dx,dz,hill,fracture){
  const r=ventRadius(x,z,dx,dz)
  const basin=smooth(4.35,10.75,r)
  const walls=smooth(.032,.198,fissure(x,z))
  const plain=1.13+walls*(7.5+hill*3.2+fracture*1.63)
  const cone=31*Math.pow(clamp01(1-(r-10.75)/49),1.53)
  return mix(16.29,plain+cone*(.86+.14*walls),basin)
}

export function lava(x,z){
  const p=province(x,z,Math.max(Math.abs(x),Math.abs(z)))
  if(p?.zone!==3 || p.weight<.92) return false
  const r=ventRadius(x,z,p.dx,p.dz)
  return r<4.35 || (r>55 && fissure(x,z)<.032)
}

function highlands(x,z,hill,fracture){
  const wx=x+field(x,z,81,12)*23,wz=z+field(x,z,91,9)*22
  const plate=field(wx,wz,138,770)
  const backbone=1-Math.abs(field(wx,wz,53,432)+.29*field(x,z,19,111))
  const mass=smooth(-.21,.79,plate)
  const alpine=mass*(9+Math.pow(Math.max(0,backbone),2.7)*37)
  const river=Math.abs(field(wx,wz,89,29)+.056*field(x,z,17,3792))
  const channel=smooth(.022,.19,river)
  const plain=5.1+hill*3.35+field(wx,wz,53,97)*4.3+plate*6+fracture*.49
  const lowlands=mix(-1.61+fracture*.39,plain,channel)
  return lowlands+alpine*(.99+fracture*.126)*(.28+.72*channel)
}

export function land(x,z,zoneOutput=undefined){
  const range=Math.max(Math.abs(x),Math.abs(z))
  const p=province(x,z,range)
  if(zoneOutput) zoneOutput.zone=p?.zone??0
  let terrain
  if(p && p.kind!==3) {
    if(p.kind===1) terrain=dunes(x,z)
    else if(p.kind===2) terrain=marsh(x,z)
    else terrain=mesa(x,z,p.dx,p.dz)
    if(p.weight===1) return terrain
  }
  const hill=field(x,z,32,19)+.53*field(x,z,12,52)+.18*field(x,z,4.2,414)
  const fracture=field(x,z,6,761)+.63*field(x,z,3.3,18)+.31*field(x,z,1.7,274)
  if(p?.kind===3) {
    terrain=volcanic(x,z,p.dx,p.dz,hill,fracture)
    if(p.weight===1) return terrain
  }
  let basin
  if(range<196) {
    basin=alps(x,z,hill,fracture)
    if(range<=146) return basin
  }
  const world=highlands(x,z,hill,fracture)
  const original=range>=196?world:mix(basin,world,smooth(146,196,range))
  return p?mix(original,terrain,p.weight):original
}

export const home=(i,k)=>i>=-40&&i<40&&k>=-50&&k<40
export const ecotype=(x,z)=>noise(x,z,101,901)*.75+noise(x,z,32,836)*.25
export const snowline=(x,z)=>22+field(x,z,35,542)*4+field(x,z,5,89)*2.5
export function region(x,z,h){
  if(x>=-32&&x<32&&z>=-40&&z<32) return 'Cherry Blossom Valley'
  const id=zone(x,z)
  if(id) return names[id]
  if(h>23) return 'Frostbound Peaks'
  if(h>14) return 'Granite Highlands'
  if(h<.1) return 'Jade Waters'
  const band=ecotype(x,z)
  if(band<.28) return 'Amber Woods'
  if(band<.465) return 'Wildflower Meadows'
  if(band<.67) return 'Fir Forest'
  return 'Pink Blossom Orchards'
}
