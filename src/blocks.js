import * as T from 'three/webgpu'
import { positionWorld, texture, uniform, vec2, vec3, float, smoothstep, sin, diffuseColor, normalWorld } from 'three/tsl'

export function random(seed) {
  return () => {
    seed |= 0
    seed = seed + 0x6d2b79f5 | 0
    let x = Math.imul(seed ^ seed >>> 15, seed | 1)
    x = x + Math.imul(x ^ x >>> 7, x | 61) ^ x
    return ((x ^ x >>> 14) >>> 0) / 4294967296
  }
}
export const pick = (rng, colors) => colors[Math.floor(rng() * colors.length)]
export const clock = uniform(0)
export const dirt = [0x966347,0x956146,0x89583d,0x9d6948,0x996149]
export const grass = [0x96bf39,0xa0c53e,0x8db734,0x91bc31,0x88af32]
export const rock = [0x8d8986,0x858685,0x96928a,0x808389]

function noiseTexture(kind) {
  const size = 16, data = new Uint8Array(size*size*4)
  const rng = random(17 + kind.length)
  const coarse = Array.from({length:64}, () => rng() - .5)
  const bands = Array.from({length:16}, () => rng()-.5)
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const i = (y*size+x)*4
    let a = rng()-.5, b = coarse[(y>>1)*8+(x>>1)], v, hue=0
    switch(kind) {
      case 'grass':
        v = .75 + a*.42 + b*.42; hue = a*.18+b*.19; break
      case 'leaf':
        v = .81 + a*.27 + b*.31; hue = b*.08; break
      case 'bark':
        v = .68 + bands[x]*.5 + a*.23 + b*.22; break
      case 'planks':
        v = y%4===0 ? .43 : .88 + bands[y]*.13 + a*.1 + b*.12
        if(x===(y>>2)*7%16) v*=.68
        break
      case 'wood':
        v = .8 + bands[y]*.22 + a*.11 + b*.12; break
      case 'roof':
        v = .84 + bands[x]*.17 + a*.16 + b*.17
        if(x%6===0 || y===0) v*=.73
        break
      case 'dirt':
        v = .69 + a*.55 + b*.35; hue = a*.2
        if(rng()<.045) { v = .94; hue = -.26 }
        break
      case 'sand':
        v = .88 + a*.16 + b*.12; break
      case 'fur':
        v = .87 + a*.11 + b*.16; break
      case 'snow':
        v = .95 + a*.04 + b*.07; break
      default:
        v = .78 + a*.25 + b*.28; hue = a*.09
    }
    const byte = value => Math.max(0, Math.min(255, Math.floor(value * 255)))
    data.set([byte(v+hue),byte(v),byte(v-hue),255],i)
  }
  const map = new T.DataTexture(data,size,size)
  map.magFilter = T.NearestFilter
  map.minFilter = T.NearestMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

// Two periodic cellular fields produce refracted light on the lake bed.
function rippleMap() {
  const n=256, cells=12, data=new Uint8Array(n*n*4), rng=random(83883)
  const offsets = Array.from({length:cells*cells},()=>[rng(),rng()])
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const u=x/n*cells, v=y/n*cells
    let first=10, next=10
    for(let i=(u|0)-1;i<=(u|0)+1;i++) for(let j=(v|0)-1;j<=(v|0)+1;j++) {
      const o=offsets[((i+cells)%cells)*cells+(j+cells)%cells]
      const d=(i+o[0]-u)**2+(j+o[1]-v)**2
      if(d<first) {next=first; first=d}
      else if(d<next) next=d
    }
    const k=4*(y*n+x)
    data[k] = 255*Math.exp(-21*(Math.sqrt(next)-Math.sqrt(first)))
    data[k+1] = Math.min(255,Math.sqrt(first)*245)
    data[k+2] = rng()*255
    data[k+3] = 255
  }
  const map = new T.DataTexture(data,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipMapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
export const ripples = rippleMap()
const p = positionWorld.xz.add(positionWorld.y.mul(.45))
const offsets = vec2(sin(p.y.mul(2.4).add(clock)), sin(p.x.mul(2.2).sub(clock.mul(.85))))
const a = texture(ripples,p.div(6.5).add(offsets.mul(.024)).add(clock.mul(.012)))
const b = texture(ripples,p.div(8.7).sub(offsets.mul(.015)).sub(clock.mul(.017)))
const sparkle = a.r.mul(.92).add(b.r.mul(.49)).add(a.r.mul(b.r).mul(1.7))
const wet = smoothstep(-.1,.12,positionWorld.y.negate())
const fade = float(.24).add(positionWorld.y.negate().mul(.36)).clamp(0,1).mul(wet)
export const wetLight=vec3(.46,1,.81).mul(sparkle).mul(1.84).mul(wet).add(vec3(.005,.15,.21).mul(fade))

const materials = new Map()
const cube = new T.BoxGeometry()
const colors = []
for(let i=0;i<24;i++) {
  const top = cube.attributes.position.getY(i) > 0
  const side = cube.attributes.normal.getY(i)===0
  const ao = side ? (top ? 1 : .68) : (top ? 1 : .69)
  colors.push(ao,ao,ao)
}
cube.setAttribute('color',new T.Float32BufferAttribute(colors,3))
export function material(kind='plain') {
  if(materials.has(kind)) return materials.get(kind)
  let m
  if(kind==='glow') {
    m=new T.MeshBasicMaterial({color:new T.Color().setRGB(2.1,1.8,1.48)})
  } else {
    m=new T.MeshLambertNodeMaterial({vertexColors:true})
    if(kind!=='plain') m.map = noiseTexture(kind)
    if(kind==='grass') {
      // Subtle broken light through the canopy, confined to horizontal grass.
      const gap=sin(positionWorld.x.mul(4.2).add(sin(positionWorld.z.mul(5.2))))
        .add(sin(positionWorld.z.mul(3.2))).mul(.24).add(.5)
      const glints=smoothstep(.16,.88,gap).mul(.76).add(.21)
      m.emissiveNode=diffuseColor.rgb.mul(normalWorld.y.max(0)).mul(vec3(.8,.58,.24)).mul(glints)
    }
    if(kind==='sand'||kind==='stone'||kind==='dirt') {
      m.colorNode = null
      m.emissiveNode = wetLight
    }
  }
  materials.set(kind,m)
  return m
}

const temp = new T.Object3D()
const tints=new Map()
function linearTint(rgb){
  let tint=tints.get(rgb)
  if(!tint){
    tint=new T.Color().set(rgb)
    // Keep procedural palettes bounded when exploring distant regions.
    if(tints.size<4096&&typeof rgb==='number')tints.set(rgb,tint)
  }
  return tint
}
// Keep transforms and tints in the same layout as the instance attributes.
// Recurring chunk batches can retain the staging arrays between builds.
function instanceList(size,old){
  const matrices=new Float32Array(size*16),colors=new Float32Array(size*3)
  if(old){
    matrices.set(old.matrices)
    colors.set(old.colors)
  }
  return {matrices,colors,size,count:old?old.count:0}
}
export function makeBatch(reuse=false) {
  const lists = new Map()
  const spare=reuse?new Map():null
  function box(x,y,z,w,h,d,c,kind='plain',rx=0,ry=0,rz=0) {
    if(!kind) kind='plain'
    let list=lists.get(kind)
    if(!list){
      list=spare?.get(kind)??instanceList(16)
      lists.set(kind,list)
    }else if(list.count===list.size){
      list=instanceList(list.size*2,list)
      lists.set(kind,list)
    }
    const n=list.count++,m=list.matrices,p=n*16
    const color=linearTint(c)
    color.toArray(list.colors,n*3)
    if(rx===0 && ry===0 && rz===0){
      m[p]=w; m[p+1]=0; m[p+2]=0; m[p+3]=0
      m[p+4]=0; m[p+5]=h; m[p+6]=0; m[p+7]=0
      m[p+8]=0; m[p+9]=0; m[p+10]=d; m[p+11]=0
      m[p+12]=x; m[p+13]=y; m[p+14]=z; m[p+15]=1
      return
    }
    temp.position.set(x,y,z)
    temp.rotation.set(rx,ry,rz)
    temp.scale.set(w,h,d)
    temp.updateMatrix()
    temp.matrix.toArray(m,p)
  }
  function build(castShadow=true, receiveShadow=true) {
    const root=new T.Group()
    for(const [kind,list] of lists) {
      const {count,matrices,colors}=list
      const mesh=new T.InstancedMesh(cube,material(kind),count)
      mesh.instanceMatrix.array.set(matrices.subarray(0,count*16))
      mesh.instanceColor=new T.InstancedBufferAttribute(colors.slice(0,count*3),3)
      mesh.castShadow=castShadow && kind!=='glow'
      mesh.receiveShadow=receiveShadow && kind!=='glow'
      root.add(mesh)
      if(spare){
        list.count=0
        spare.set(kind,list)
      }
    }
    lists.clear()
    return root
  }
  return {box,build}
}

export function destroyBatch(group) {
  group.removeFromParent()
  group.traverse(o=>{if(o.isInstancedMesh) o.dispose()})
}
