import * as T from 'three/webgpu'
import { diffuseColor, normalWorld, positionWorld, sin, smoothstep, texture, vec3, uv } from 'three/tsl'
import { clock, random, grass, dirt, rock, wetLight } from './blocks.js'
import {cover,rain} from './storm.js'
import {wetSheen} from './storm-sky.js'

// Each square has 16 painted texels and 8 pixels of bleed on each side.
// UVs carry the material, shade and variation so a whole chunk shares one
// draw, including its underwater faces and glowing volcanic seams.
const size=1024, tile=32
const ash=[0x3e3542,0x44333b,0x332935,0x493940,0x59423d,0x403842,0x63443a]
const marsh=[0x769134,0x768c37,0x5c792f,0x607a35,0x7a943a,0x8c9c42]
const dunes=[0xf1be70,0xeab269,0xe7ad61,0xeeb667,0xeeb96c,0xeab668,0xffcb76]
const mesa=[0xa73b25,0xc45c32,0xc96033,0xe07c42,0xf2a852,0xffca85,0xb64527,0xd66a35]
const tones=[
  grass, dirt, rock, [0x899f36,0xa3bc36,0x8eb73b,0xb1bf3c],
  [0x698b31,0x76a639,0x7daa3a,0x6a913b],[0x698338,0x6a8a43,0x608137],
  [0x506273,0x5c6e7c,0x617281,0x637681,0x7a8994],
  [0x684d39,0x785034,0x875c39], [0xc9bb8f,0xddcf9c,0xccbc8c,0xb7b495,0xd3c395],
  [0xdbeaf4,0xe7f4ff,0xd9e6f4,0xe4f2ff],dunes,marsh,ash,[0xff5311],mesa,
  [0x5e4d35,0x695536,0x705631,0x655832]
]
function makeAtlas() {
  const data=new Uint8Array(size*size*4)
  const pixels=new Uint32Array(data.buffer)
  const color=new T.Color(), under=new T.Color()
  const patch=new Float64Array(64),lip=new Uint8Array(16),noise=new Float64Array(256)
  for(let id=0;id<1024;id++) {
    const row=id>>5,kind=row&15,side=row>=16
    const rng=random(239+id%8+kind*31)
    const palette=tones[kind], grassy=kind===0||kind>=3&&kind<=5||kind===11
    color.setHex(palette[(id&7)%palette.length])
    under.setHex(kind===11?0x594630:dirt[id%dirt.length])
    const shade=[.45,.69,1,1.28][id>>3&3]
    for(let i=0;i<64;i++) patch[i]=rng()-.5
    for(let i=0;i<16;i++) lip[i]=2+Math.floor(rng()*4)
    for(let i=0;i<256;i++) noise[i]=rng()-.5
    // Shade the inner tile only. The bleed repeats its edge texels verbatim.
    const origin=(row*tile+8)*size+(id%32)*tile
    for(let y=0;y<16;y++) for(let x=0;x<16;x++) {
      const q=patch[(y>>1)*8+(x>>1)],n=noise[y*16+x]
      const fringe=grassy&&side&&y<16-lip[x]
      const c=fringe?under:color
      const rough=kind===10?.23:kind===9?.14:kind===14?.34:kind===12?.8:.59
      let v=(.79+rough*(n*.54+q*.5))*shade
      if(side) v*=.65+.35*y/15
      if(kind===14&&side&&y===2) v*=.82
      if(kind===12&&q>.31&&n>.27) v*=1.71
      if(kind===13) v=.59+n*.39+q*.56
      const hue=(n+q)*(kind===0||fringe?.16:.058)
      const off=(origin+y*size+x+8)*4
      data[off]=Math.min(255,c.r*v*(1+hue)*255)
      data[off+1]=Math.min(255,c.g*v*255)
      data[off+2]=Math.min(255,c.b*v*(1-hue)*255)
      data[off+3]=kind===13?255:grassy&&!side?128:0
    }
    for(let y=0;y<16;y++){
      const start=origin+y*size
      pixels.fill(pixels[start+8],start,start+8)
      pixels.fill(pixels[start+23],start+24,start+tile)
    }
  }
  for(let row=0;row<size;row+=tile){
    const first=(row+8)*size,last=(row+23)*size
    for(let n=1;n<=8;n++){
      pixels.copyWithin(first-n*size,first,first+size)
      pixels.copyWithin(last+n*size,last,last+size)
    }
  }
  const map=new T.DataTexture(data,size,size)
  map.magFilter=T.NearestFilter
  map.minFilter=T.NearestMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
let groundMaterial
function surfaceMaterial(){
  if(groundMaterial) return groundMaterial
  const m=new T.MeshLambertNodeMaterial()
  const paint=texture(makeAtlas(),uv())
  m.colorNode=paint.rgb.mul(rain.mul(-.17).add(1))
  const p=positionWorld
  const flecks=sin(p.x.mul(4.2).add(sin(p.z.mul(5.2)))).add(sin(p.z.mul(3.2))).mul(.24).add(.5)
  const leafLight=smoothstep(.16,.88,flecks).mul(.76).add(.21)
    .mul(normalWorld.y.max(0)).mul(paint.a.mul(2).min(1))
  const ember=sin(p.x.mul(4).add(p.z.mul(6)).add(clock.mul(2))).mul(.37).add(1.63)
  const hot=smoothstep(.7,.95,paint.a).mul(ember)
  m.emissiveNode=wetLight.add(diffuseColor.rgb.mul(vec3(.8,.58,.24)).mul(leafLight))
    .mul(cover.mul(-.71).add(1)).add(wetSheen(p,normalWorld))
    .add(vec3(1,.17,.009).mul(hot).mul(paint.r.mul(1.65)))
  groundMaterial=m
  return m
}

// Corner bits select x, y and z. Pairs of triangles wind outwards, with
// a consistent texture orientation even on the opposite wall of a cut.
const corners=[
  [1,0,2,3], [4,5,7,6], [0,4,6,2], [5,1,3,7], [6,7,3,2], [0,1,5,4]
]
const normals=[[0,0,-1],[0,0,1],[-1,0,0],[1,0,0],[0,1,0],[0,-1,0]]
// Every surface uses the same winding and consecutive vertices. Each mesh
// owns its BufferAttribute, but the read-only index data can share a prefix.
function quadIndices(count){
  const indices=count*4>65535?new Uint32Array(count*6):new Uint16Array(count*6)
  for(let f=0;f<count;f++){
    const k=f*6,p=f*4
    indices[k]=p; indices[k+1]=p+1; indices[k+2]=p+2
    indices[k+3]=p; indices[k+4]=p+2; indices[k+5]=p+3
  }
  return indices
}
const indices=quadIndices(16383)

export function surfaceMesh(step,base){
  let count=0,capacity=1408
  let vertices=new Float32Array(capacity*12),norm=new Float32Array(capacity*12),coords=new Float32Array(capacity*8)
  function grow(a,n){const dst=new a.constructor(n);dst.set(a);return dst}
  function face(i,j,k,f,kind,variant,shade){
    if(count===capacity) {
      capacity*=2
      vertices=grow(vertices,capacity*12)
      norm=grow(norm,capacity*12)
      coords=grow(coords,capacity*8)
    }
    const u=((variant&7)+shade*8+.25)/32,v=(kind+(f<4?16:0)+.25)/32
    const n=normals[f], cs=corners[f]
    let p=count*12,t=count*8
    for(let q=0;q<4;q++){
      const c=cs[q]
      vertices[p]=(i+(c&1))*step
      norm[p++]=n[0]
      vertices[p]=base+(j+(c>>1&1))*step
      norm[p++]=n[1]
      vertices[p]=(k+(c>>2))*step
      norm[p++]=n[2]
      coords[t++]=q===1||q===2?u+1/64:u
      coords[t++]=q>1?v+1/64:v
    }
    count++
  }
  function finish(){
    if(!count) return null
    const geo=new T.BufferGeometry()
    const index=count*6<=indices.length?indices.subarray(0,count*6):quadIndices(count)
    geo.setIndex(new T.BufferAttribute(index,1))
    geo.setAttribute('position',new T.BufferAttribute(vertices.slice(0,count*12),3))
    geo.setAttribute('normal',new T.BufferAttribute(norm.slice(0,count*12),3))
    geo.setAttribute('uv',new T.BufferAttribute(coords.slice(0,count*8),2))
    // Both the reflected view and the GPU batch need the world bounds.
    // Read one diagonal of each quad, including negative-axis faces.
    const box=geo.boundingBox=new T.Box3()
    const {min,max}=box
    for(let i=0;i<count*12;i+=6){
      min.x=Math.min(min.x,vertices[i]);max.x=Math.max(max.x,vertices[i])
      min.y=Math.min(min.y,vertices[i+1]);max.y=Math.max(max.y,vertices[i+1])
      min.z=Math.min(min.z,vertices[i+2]);max.z=Math.max(max.z,vertices[i+2])
    }
    geo.boundingSphere=box.getBoundingSphere(new T.Sphere())
    geo.voxelScale=1/(4*step)
    // The mesh has its own exact-size copies. Reuse the staging arrays for
    // the next chunk instead of allocating them on every crossing.
    count=0
    const mesh=new T.Mesh(geo,surfaceMaterial())
    mesh.castShadow=mesh.receiveShadow=true
    mesh.name='Surface'
    return mesh
  }
  return {face,finish}
}
