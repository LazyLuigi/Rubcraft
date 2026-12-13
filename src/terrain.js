import {sitePlan,siteFrame,buildSite,routes,visitView} from './sites.js'
import {makeIsland,paintIsland} from './islands.js'
import {home,land,smooth,mix,hash,ecotype,snowline,region,lava} from './atlas.js'
import {surfaceMesh} from './surface.js'
import {woodland} from './wild.js'
import {makeBatch, destroyBatch, random, pick, dirt, grass, rock} from './blocks.js'

export const S=.8, BASE=-.5, MIN=-6, MAX=139
export const cell=n=>Math.floor(n/S)
export const level=y=>Math.floor((y-BASE)/S)
export const center=i=>(i+.5)*S
export const top=j=>BASE+S*(j+1)
export const key=(i,j,k)=>i+','+j+','+k
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const sand=[0xc9bb8f,0xddcf9c,0xccbc8c,0xb7b495,0xd3c395]

// Signed shore distances for the meadow, the mill island and the far bank.
function shape(x,z) {
  const edge = (z>0 ? .83*z-7.5 : -8+.34*z) + Math.sin(z*1.3)*.37 + Math.sin(z*.45)*.55
  const bank = Math.max(edge-x, (z-13)*.9+Math.cos(x*.43)*1.5)
  const island = Math.min(7.7-Math.abs(x-15.5), 5.4-Math.abs(z+13.8)) + Math.sin(x*2+z)*.34
  const right = x-21+Math.sin(z*.31)*2
  const far = -32-z+Math.cos(.42*x)*2
  const spur = 4.8-Math.hypot((x+6.6)*1.24,(z+22)*1.3)
  const coast = Math.max(bank,island,right,far,spur)
  const wave = Math.sin(x*.45-z*.3)*.4+Math.sin(z*.85+x*.29)*.25
  const flat = island===coast
  let y
  if(coast>=0) {
    y=.48+Math.min(4.3,coast*(z>3?.47:.27)) + wave
    if(flat) y=.44+clamp((-z-14)*.5,0,1.3)
    if(spur===coast) y=.45+.21*spur+wave*.5
    if(x<-12 && z<-6) y+=clamp((-x-12)*.33,0,3.8)
    if(z>7 && x>-4) y=clamp(.53+coast*.55+wave, .3, 2.25)
    if(x>=-1.6 && x<1.6 && z>=10.8 && z<14.5) y=1.9
    if(Math.hypot(x+5.1,z-6.2)<1.4) y=2.7
    if(x>9 && x<20 && z<-8.8 && z>-15) y=1.1
  } else {
    y=Math.min(-.45,coast*.29-.32+wave*.86)
    if(z>-3) y=Math.max(-2.2,y+.3)
  }
  if(z<-8 && z>-20.5 && x<-9 && x>-18.7 && x> -13.1+(.5*(z+8))) y=Math.min(y,-.9)
  if(z<-11 && z>-20.4 && x<-9 && x>-19.7) y=-1.05
  if(x<-3 && x>-6 && z>4.5 && z<7.6 && Math.hypot(x+5.25,z-6.2)>.98) y=Math.min(y,1.9)
  // A winding outlet continues the lake through the far bank.
  if(z<-26 && Math.abs(x)<18) {
    const d=Math.abs(x-3-5*Math.sin(z*.105)-3*Math.cos(.18*z))
    y=mix(y,Math.min(y,-.94+1.7*smooth(2.4,6,d)),smooth(26,35,-z)*(1-smooth(5,12,d)))
  }
  if(z<-26 && x>-7.5 && x<6.2) y-=1.7*smooth(25,33,-z)*smooth(0,2,y)
  return y
}

export function paintBlock(batch,i,j,k,type,rng,under=false,colors=grass,neighbours) {
  const x = center(i), y = top(j)-S/2, z = center(k)
  const block=(dx,dy,dz,w,h,d,c,mat,rx,ry,rz)=>batch.box(x+dx*S,y+dy*S,z+dz*S,w*S,h*S,d*S,c,mat,rx,ry,rz)
  if(type===0) {
    block(0,-.09,0,1,.82,1,pick(rng,dirt),'dirt')
    block(0,.41,0,1.002,.18,1.002,pick(rng,colors),'grass')
    // irregular fringe of roots on exposed grass blocks
    if(!under) {
      for(let f=0;f<4;f++) for(let a=0;a<6;a++) {
        const pos=(a-2.5)/6, r=.035+Math.floor(rng()*3)*.045, side=f%2?.498:-.498
        if(rng()<.24) continue
        const tint=pick(rng,colors)
        if(neighbours && neighbours[f]>=0) continue
        block(f<2?pos:side,.322-r/2,f<2?side:pos,f<2?1/6:.013,r,f<2?.013:1/6,tint,'grass')
      }
    }
  } else if(type===1) block(0,0,0,1,1,1,0xc18951,'planks')
  else if(type===9) block(0,0,0,1,1,1,0xeff6ff,'snow')
  else if(type===2) block(0,0,0,1,1,1,pick(rng,rock),'stone')
  else if(type===3) {
    block(0,0,0,1,1,1,0xb25131,'roof')
    for(let n=0;n<3;n++) block((n-1)*.33,.49,0,.2,.04,1,0xde713d,'roof')
  } else if(type===4) {
    block(0,-.13,0,.13,.74,.13,0x855332,'bark')
    for(let a=0;a<5;a++) {
      const t=a*1.86, s=a===4?0:.22
      block(Math.sin(t)*s,.05+a*.086,Math.cos(t)*s,.36,.25,.35,0x80c537,'leaf')
    }
  } else if(type===5) {
    block(0,-.43,0,.72,.14,.67,0x494768,'stone')
    for(let n=-1;n<=1;n++) {
      const c=n===0?0x2d98fc:0x26ddff
      block(n*.22,-Math.abs(n)*.13,0,.21,.76-.31*Math.abs(n),.21,c,'glow',0,.6,-n*.36)
      block(n*.28,.42-.33*Math.abs(n),0,.12,.17,.12,0x93f6ff,'glow',0,.6,-n*.36)
    }
  } else if(type===6) {
    block(0,-.1,0,.43,.58,.43,0xffca54,'glow')
    for(let dx of [-.23,.23]) for(let dz of [-.23,.23]) block(dx,-.1,dz,.055,.6,.055,0x513124,'wood')
    for(let dy of [-.43,.22]) block(0,dy,0,.59,.12,.59,0x663720,'wood')
    block(0,.33,0,.33,.13,.33,0xbf7026,'wood')
    block(0,.44,0,.13,.12,.13,0x533926)
  } else if(type===7) block(0,0,0,1,1,1,pick(rng,dirt),'dirt')
  else block(0,0,0,1,1,1,pick(rng,sand),'sand')
}

const saveKey='rubcraft:cerisiers-v1'
export const LIMIT=131072, CHUNK=24
const width=CHUNK*S
// Separate strides accommodate negative coordinates and a one-cell border.
// Persistent voxel keys and public group names remain comma separated.
const tile=(ci,ck)=>ci*65536+ck
const columnStride=2*LIMIT+3
const column=(i,k)=>i*columnStride+k
const offsets=[0,-1,1,-columnStride,columnStride]
// One minimum per 6 by 6 block patch. Local X varies fastest.
const patchAt=Uint8Array.from({length:CHUNK*CHUNK},(_,n)=>
  Math.floor(n/(CHUNK*6))*4+Math.floor(n%CHUNK/6))

// The original village remains a hand-sculpted area, with an apron where
// elevations converge continuously on the large-scale terrain field.
export function elevation(i,k,output) {
  if(output) output.zone=0
  const x=center(i),z=center(k)
  const distance=Math.max(Math.abs(x)-32,Math.abs(z+4)-36)
  const y=distance<0?shape(x,z):distance>=18?land(x,z,output):
    mix(shape(clamp(x,-31.6,31.6),clamp(z,-39.6,31.6)),land(x,z,output),smooth(0,18,distance))
  return clamp(Math.round((y-BASE)/S)-1,MIN+1,MAX-4)
}

const view=202
export function terrain(scene,glow,batches) {
  const edits=new Map(), pages=new Map(), extra=new Map(), chunks=new Map()
  // Keep the original save format. A secondary column index avoids scanning
  // all possible Y coordinates when a single voxel in the world was edited.
  const columns=new Map(),moving=new Map(),editedChunks=new Map()
  // An edit can expose a face in its own column or one of four neighbours.
  // Count these dependencies on write so clean chunks skip all edit checks
  // in the meshing loop, even when the save contains distant modifications.
  function markColumns(i,k,delta){
    for(const [x,z] of [[i,k],[i-1,k],[i+1,k],[i,k-1],[i,k+1]]){
      const id=tile(Math.floor(x/CHUNK),Math.floor(z/CHUNK))
      const n=(editedChunks.get(id)||0)+delta
      if(n)editedChunks.set(id,n)
      else editedChunks.delete(id)
    }
  }
  function record(i,j,k,type){
    const id=key(i,j,k), col=column(i,k)
    if(type===undefined){
      edits.delete(id)
      const list=columns.get(col)
      list?.delete(j)
      if(list&&!list.size){
        columns.delete(col)
        markColumns(i,k,-1)
      }
    } else {
      edits.set(id,type)
      if(!columns.has(col)){
        columns.set(col,new Set())
        markColumns(i,k,1)
      }
      columns.get(col).add(j)
    }
  }
  try {
    const saved=JSON.parse(localStorage.getItem(saveKey)||'[]')
    for(const [id,type] of saved) {
      const [i,j,k]=id.split(',').map(Number)
      if([i,j,k,type].every(Number.isInteger)) record(i,j,k,type)
    }
  } catch { /* local storage can be disabled */ }
  const inRange=(i,k)=>i>=-LIMIT&&i<LIMIT&&k>=-LIMIT&&k<LIMIT
  // Backtracking often revisits the same hills during one flight. Keep a
  // bounded history of natural samples, never a mesh, plant, edit or island.
  // One 16-bit word stores elevation (8 bits), zone (3) and material (5).
  const history=new Map()
  function remember(id,page){
    if(!page.complete)return
    let data
    if(history.size===768){
      const oldest=history.keys().next().value
      data=history.get(oldest)
      history.delete(oldest)
    }else data=new Uint16Array(CHUNK*CHUNK)
    for(let n=0;n<data.length;n++){
      data[n]=(page.values[n]-MIN)|(page.zones[n]<<8)|((page.types[n]+1)<<11)
    }
    history.set(id,data)
  }
  function restore(id,page){
    const data=history.get(id)
    if(!data)return
    history.delete(id)
    for(let n=0;n<data.length;n++){
      const v=data[n]
      page.values[n]=(v&255)+MIN
      page.zones[n]=(v>>8)&7
      page.types[n]=(v>>11)-1
    }
    page.complete=true
  }
  const meta={zone:0}
  let idx=0,editRevision=0
  function sample(page,n,i,k){
    page.values[n]=elevation(i,k,meta)
    page.zones[n]=meta.zone
  }
  function pageAt(i,k) {
    const ci=Math.floor(i/CHUNK),ck=Math.floor(k/CHUNK),id=tile(ci,ck)
    let page=pages.get(id)
    if(!page) {
      const n=CHUNK*CHUNK
      page={ci,ck,complete:false,plan:sitePlan(ci,ck,width),values:new Int16Array(n).fill(-32768),zones:new Uint8Array(n),types:new Int8Array(n).fill(-1)}
      restore(id,page)
      pages.set(id,page)
    }
    idx=(k-ck*CHUNK)*CHUNK+i-ci*CHUNK
    if(page.values[idx]===-32768) sample(page,idx,i,k)
    return page
  }
  const base=(i,k)=>pageAt(i,k).values[idx]
  const zone=(i,k)=>pageAt(i,k).zones[idx]
  const height=(i,k)=>top(base(i,k))
  const ground=(x,z)=>height(cell(x),cell(z))
  const biome=(x,z)=>region(x,z,ground(x,z))
  function surface(i,k){
    const page=pageAt(i,k),n=idx
    if(page.types[n]<0) page.types[n]=classify(i,k,top(page.values[n]),page.zones[n])
    return page.types[n]
  }
  function classify(i,k,y,area,lowest){
    if(area===2) return 11
    if(area===3) return lava(center(i),center(k))?13:12
    if(area===1) return 10
    if(area===4) return 14
    if(y<0) return Math.sin(i*74.41+k*31.32)>.76 ? 2 : 8
    if(home(i,k)) return 0
    // Both thresholds are above 14 m. Avoid two noise octaves and a hash
    // throughout the lowlands (the minimum snow line is 22 - 4 - 2.5 m).
    if(y>14){
      if(y>15.5&&y>snowline(center(i),center(k))) return 9
      if(y>14+hash(i,k,821)*5) return 2
    }
    if(y>7 && y-(lowest??Math.min(height(i+1,k),height(i-1,k),height(i,k+1),height(i,k-1)))>1.8) return 2
    return 0
  }
  function island(page){
    if(!page.plan?.sky) return null
    if(!page.sky) page.sky=makeIsland(page.ci,page.ck,CHUNK,base,page.plan.id>=0)
    return page.sky
  }
  function islandTop(x,z){
    const i=cell(x),k=cell(z)
    if(!inRange(i,k)) return -Infinity
    const page=pageAt(i,k),n=idx,sky=island(page)
    return sky&&sky.hi[n]>=0?top(sky.hi[n]):-Infinity
  }
  // The precipitation map needs one height per column, including suspended
  // player-built roofs. Only edited columns can require a downward search.
  function roof(i,k){
    if(!inRange(i,k)) return -Infinity
    const page=pageAt(i,k),n=idx,sky=island(page)
    let high=page.values[n]
    if(sky&&sky.hi[n]>=0) high=Math.max(high,sky.hi[n])
    const changed=columns.get(column(i,k))
    if(changed){
      for(const j of changed) if(j<=MAX&&j>high) high=j
      while(high>MIN&&read(i,high,k)<0) high--
    }
    return top(high)
  }
  function read(i,j,k) {
    if(!inRange(i,k)||j>MAX) return -1
    if(columns.has(column(i,k))) {
      const value=edits.get(key(i,j,k))
      if(value!==undefined) return value
    }
    const page=pageAt(i,k),n=idx,h=page.values[n]
    if(j>h) {
      if(!page.plan?.sky) return -1
      const sky=island(page)
      if(sky.lo[n]<0||j<sky.lo[n]||j>sky.hi[n]) return -1
      return j===sky.hi[n]?sky.cap:sky.core
    }
    if(j===h) return surface(i,k)
    return below(surface(i,k),h-j)
  }
  function below(type,depth){
    if(type===14) return 14
    if(type===12||type===13) return 12
    if(type===10&&depth<=4) return 10
    if(type===11&&depth<=2) return 15
    return type===0&&depth<=2?7:2
  }
  // Decorations belong to their supporting tile and follow edits to it.
  function decorate(i,k,fn) {
    const col=column(i,k), boxes=extra.get(col)||[]
    fn({box:(...params)=>boxes.push(params)})
    extra.set(col,boxes)
  }
  function exposed(i,k) {
    if(!columns.size)return true
    if(!inRange(i,k))return false
    if(!columns.has(column(i,k)))return true
    const h=base(i,k)
    return read(i,h,k)>=0&&read(i,h+1,k)===-1
  }
  const forest={height,surface,read:exposed,center,zone}
  const aerial={read,center,top}
  function unload(id) {
    const old=chunks.get(id)
    if(!old) return
    batches?.remove(old.group)
    old.surface?.geometry.dispose()
    destroyBatch(old.group)
    for(const light of old.lights) {
      light.removeFromParent()
      light.material.dispose()
    }
    chunks.delete(id)
    moving.delete(id)
  }
  // One fixed grid at every distance. Each sector owns exactly the faces
  // adjacent to empty space. Compute both sides against the world rather
  // than the residency of the next sector, including at the streaming rim.
  const open=type=>type<0||type>=4&&type<=6
  const shell=surfaceMesh(S,BASE),b=makeBatch(true)
  function waterTile(ci,ck){
    return chunks.get(tile(ci,ck))?.water??null
  }
  function buildChunk(ci,ck) {
    const id=tile(ci,ck),i0=ci*CHUNK,k0=ck*CHUNK
    const lights=[]
    const page=pageAt(i0,k0),{values,types,zones}=page
    // Sample the whole page once. Neighbour queries within the page are
    // direct array reads. Only its four edges need a lookup in another page.
    if(!page.complete){
      for(let k=k0,n=0;k<k0+CHUNK;k++)for(let i=i0;i<i0+CHUNK;i++,n++){
        if(values[n]===-32768)sample(page,n,i,k)
      }
      page.complete=true
    }
    const sky=island(page)
    const site=page.plan&&siteFrame(page.plan,ground,sky&&top(sky.level))
    const heights=[0,0,0,0],modifiedChunk=editedChunks.has(id)
    const water=new Float32Array(16).fill(Infinity)
    for(let i=i0;i<i0+CHUNK;i++) for(let k=k0;k<k0+CHUNK;k++){
      const col=(k-k0)*CHUNK+i-i0,patch=patchAt[col]
      if(!inRange(i,k)){
        water[patch]=-Infinity
        continue
      }
      const h=values[col],y=top(h)
      if(y<water[patch])water[patch]=y
      heights[0]=k>k0?values[col-CHUNK]:base(i,k-1)
      heights[1]=k<k0+CHUNK-1?values[col+CHUNK]:base(i,k+1)
      heights[2]=i>i0?values[col-1]:base(i-1,k)
      heights[3]=i<i0+CHUNK-1?values[col+1]:base(i+1,k)
      const lowest=Math.min(heights[0],heights[1],heights[2],heights[3])
      if(types[col]<0)types[col]=classify(i,k,y,zones[col],top(lowest))
      const cap=types[col],local=home(i,k)
      if(local){
        const plants=extra.get(column(i,k))
        if(plants&&read(i,h,k)===0&&exposed(i,k))
          for(const box of plants) b.box(...box)
      }
      const rise=heights[3]-heights[2]+.45*(heights[1]-heights[0])
      const band=cap===0&&!local&&y<=11?ecotype(center(i),center(k)):0
      const pasture=local?0:y>11?5:band<.28?3:band<.465?0:4
      let low=Math.min(h,1+lowest),high=h,changed=false
      if(modifiedChunk){
        const start=column(i,k)
        if(columns.has(start))water[patch]=-Infinity
        for(const offset of offsets){
          const modified=columns.get(start+offset)
          if(!modified) continue
          changed=true
          for(const j of modified) {
            low=Math.min(low,Math.max(MIN,j-1))
            high=Math.max(high,j)
          }
        }
      }
      const baseSky=sky?sky.lo[col]:-1
      if(baseSky!==-1) high=Math.max(high,sky.hi[col])
      for(let j=low;j<=high;j++) {
        if(j>h&&!changed&&j<baseSky) j=baseSky
        const aerial=j>h
        const type=changed||aerial?read(i,j,k):j===h?cap:below(cap,h-j)
        if(type<0) continue
        // Mesh the natural rock of floating islands with the terrain. Only
        // exposed faces belong in the buffer, including the underside.
        const skyRock=type===2&&baseSky>=0&&j>=baseSky&&j<sky.hi[col]&&sky.core===2
        if(type>=1&&type<=6&&!skyRock){
          paintBlock(b,i,j,k,type,random(i*173891+j*8821+k*76541))
          if(glow&&(type===6||type===5))
            lights.push(glow(center(i),top(j)-.4,center(k),1.85,type===6?0xff932d:0x47daff,.62))
          continue
        }
        let faces=0
        if(changed||aerial) {
          if(open(read(i,j,k-1))) faces|=1
          if(open(read(i,j,k+1))) faces|=2
          if(open(read(i-1,j,k))) faces|=4
          if(open(read(i+1,j,k))) faces|=8
          if(open(read(i,j+1,k))) faces|=16
          if(j>MIN&&open(read(i,j-1,k))) faces|=32
        } else {
          if(j===h) faces|=16
          for(let f=0;f<4;f++) if(j>heights[f]) faces|=1<<f
        }
        if(!faces) continue
        const kind=type===0?(aerial?0:pasture):type===7?1:skyRock||type===2&&y>7?6:type
        const variation=type===14?j+Math.floor(Math.sin(i*.057)+Math.cos(k*.083)):Math.floor(hash(i,k,j+515)*8)
        const shade=aerial||local||type===13?2:rise>2?3:rise< -3?0:rise<-.9||type===0&&y>7?1:2
        for(let f=0;f<6;f++) if(faces&(1<<f)) shell.face(i,j,k,f,kind,variation,shade)
      }
    }
    if(sky)paintIsland(b,sky,i0,k0,CHUNK,aerial)
    // Keep tree roots clear of the foundation, stairs and porch.
    const scenery=!site||site.sky?forest:{...forest,read(i,k){
      const dx=center(i)-site.x,dz=center(k)-site.z
      const u=dx*site.c-dz*site.s,v=dx*site.s+dz*site.c
      const margin=site.pier?2:1.55
      if(Math.abs(u)<site.w/2+margin&&v>-site.d/2-margin&&v<site.d/2+margin+2.7)return false
      return exposed(i,k)
    }}
    const roots=[]
    woodland(b,i0,k0,CHUNK,scenery,roots)
    const group=b.build(),surfaceMeshObject=shell.finish()
    if(surfaceMeshObject) group.add(surfaceMeshObject)
    group.name='terrain:'+ci+','+ck
    unload(id)
    const landmark=site&&buildSite(site)
    if(landmark) {
      group.add(landmark.group)
      if(landmark.rotors.length) moving.set(id,landmark.rotors)
    }
    scene.add(group)
    batches?.add(group,ci,ck)
    chunks.set(id,{ci,ck,group,surface:surfaceMeshObject,lights,landmark,roots,water})
  }

  let focusX=Infinity,focusZ=Infinity,leadX=Infinity,leadZ=Infinity
  const queue=[]
  // During a flight, extend the loaded area along the next stretch of path.
  // Both ends use full-detail chunks, including when a turn brings them back.
  function plan(x,z,u,v) {
    focusX=x; focusZ=z; leadX=u; leadZ=v
    queue.length=0
    const radius=Math.ceil(view/width)+1
    const left=Math.floor(Math.min(x,u)/width)-radius,right=Math.floor(Math.max(x,u)/width)+radius
    const near=Math.floor(Math.min(z,v)/width)-radius,far=Math.floor(Math.max(z,v)/width)+radius
    const distance=(i,k)=>Math.hypot((i+.5)*width-x,(k+.5)*width-z)
    const future=(i,k)=>Math.hypot((i+.5)*width-u,(k+.5)*width-v)
    for(let ci=left;ci<=right;ci++) for(let ck=near;ck<=far;ck++) {
      if(chunks.has(tile(ci,ck))) continue
      const d=distance(ci,ck),ahead=future(ci,ck)
      if(Math.min(d,ahead)>view+width*.7) continue
      // Give nearby gaps priority, then build into the direction of travel.
      queue.push({ci,ck,d,priority:Math.min(d,ahead+width)})
    }
    queue.sort((a,b)=>a.priority-b.priority)
    for(const [id,{ci,ck}] of chunks)
      if(distance(ci,ck)>view+width*1.7&&future(ci,ck)>view+width*1.7)unload(id)
    for(const [id,page] of pages){
      const {ci,ck}=page
      if(ci<left-2||ci>right+2||ck<near-2||ck>far+2){
        remember(id,page)
        pages.delete(id)
      }
    }
  }
  function stream(x,z,initial=false,ahead=null,prepare=null) {
    const u=ahead?.x??x,v=ahead?.z??z
    if(Math.hypot(x-focusX,z-focusZ)>width*.25||Math.hypot(u-leadX,v-leadZ)>width*.25) plan(x,z,u,v)
    const start=performance.now(),budget=ahead?5:3.1
    // Pace new outer sectors across frames instead of uploading an entire
    // ring on the same frame. As the fog boundary approaches, catch up.
    let shadowDirty=false,built=0
    while(queue.length) {
      const {ci,ck,d}=queue[0]
      if(!initial&&d>21){
        if(!ahead&&d>view-width*.5&&built>=2)break
        if(performance.now()-start>budget)break
      }
      queue.shift()
      if(chunks.has(tile(ci,ck))) continue
      buildChunk(ci,ck)
      built++
      if(prepare){
        const {surface}=chunks.get(tile(ci,ck))
        if(surface)prepare(surface.geometry)
      }
      if(d<62)shadowDirty=true
    }
    batches?.flush()
    return shadowDirty
  }
  function build(){stream(0,12,true)}
  function write(i,j,k,type) {
    if(j<=MIN || j>MAX || !inRange(i,k)) return false
    editRevision++
    record(i,j,k,undefined)
    if(read(i,j,k)!==type) record(i,j,k,type)
    try { localStorage.setItem(saveKey,JSON.stringify([...edits])) } catch { /* session only */ }
    const ci=Math.floor(i/CHUNK),ck=Math.floor(k/CHUNK)
    if(chunks.has(tile(ci,ck)) || !Number.isFinite(focusX)) buildChunk(ci,ck)
    for(const dx of [-1,1]) {
      const cx=Math.floor((i+dx)/CHUNK),cz=Math.floor((k+dx)/CHUNK)
      if(cx!==ci && chunks.has(tile(cx,ck))) buildChunk(cx,ck)
      if(cz!==ck && chunks.has(tile(ci,cz))) buildChunk(ci,cz)
    }
    batches?.flush()
    return true
  }
  // Grid traversal stays stable at corners and doesn't depend on visual detail.
  function trace(origin,dir) {
    const pos=[origin.x/S,(origin.y-BASE)/S,origin.z/S]
    const axisDir=dir.toArray()
    const ijk=pos.map(Math.floor)
    const step=axisDir.map(x=>Math.sign(x))
    const stride=axisDir.map(x=>x===0?Infinity:S/Math.abs(x))
    const t=pos.map((v,a)=>step[a]===0?Infinity:Math.abs(ijk[a]+(step[a]>0?1:0)-v)*stride[a])
    for(let n=0;n<24;n++) {
      const a=t[0]<t[1]?(t[0]<t[2]?0:2):(t[1]<t[2]?1:2)
      if(t[a]>7) return null
      const previous=[...ijk]
      ijk[a]+=step[a]
      const type=read(...ijk)
      if(type>=0) return {at:ijk, previous, type, distance:t[a]}
      t[a]+=stride[a]
    }
    return null
  }
  function animateSites(time){
    for(const rotors of moving.values())for(const {mesh,axis,speed} of rotors)
      mesh.rotation[axis]=time*speed
  }
  function visit(index,aspect) {
    const [ci,ck]=routes[index]
    stream((ci+.5)*width,(ck+.5)*width,true)
    const place=chunks.get(tile(ci,ck)).landmark
    return {...visitView(place,aspect),site:place.site}
  }
  // Hulls remain local to the sector. Overhead beams only block the player
  // if the vertical intervals overlap, allowing walkable open galleries.
  function support(x,y,z,r,h) {
    const item=chunks.get(tile(Math.floor(x/width),Math.floor(z/width)))?.landmark
    if(!item) return -Infinity
    const site=item.site, dx=x-site.x,dz=z-site.z
    const u=dx*site.c-dz*site.s, v=dx*site.s+dz*site.c
    let floor=-Infinity
    for(const [a,b,low,high,c,d] of item.shapes){
      if(u+r<=a||u-r>=b||v+r<=c||v-r>=d) continue
      if(y+h>site.y+low && y<site.y+high+.002)floor=Math.max(floor,site.y+high)
    }
    return floor
  }
  function clearing(x,z,radius){
    let free=radius
    for(let i=Math.floor((x-radius)/width);i<=Math.floor((x+radius)/width);i++)
      for(let k=Math.floor((z-radius)/width);k<=Math.floor((z+radius)/width);k++){
        const c=chunks.get(tile(i,k))
        if(!c)continue
        const site=c.landmark?.site
        if(site&&!site.sky)free=Math.min(free,Math.hypot(site.x-x,site.z-z)-9)
        for(const [a,b] of c.roots)free=Math.min(free,Math.hypot(a-x,b-z)-.43)
      }
    return Math.max(0,free)
  }
  function stats(){return {chunks:chunks.size,pages:pages.size,pending:queue.length,edits:edits.size}}
  return {get editRevision(){return editRevision},read,write,trace,base,ground,islandTop,roof,waterTile,decorate,build,inRange,biome,stream,stats,support,animateSites,visit,clearing}
}
