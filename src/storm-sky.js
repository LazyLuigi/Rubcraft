import {DataTexture,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter} from 'three/webgpu'
import {Fn,If,vec2,vec3,mix,smoothstep,texture,cameraPosition} from 'three/tsl'
import {random,clock} from './blocks.js'
import {cover,rain,snow} from './storm.js'

// Periodic smooth noise at five scales. Animate two overlapping strata,
// using the same sky directions in the lake and in the main view.
function vapourMap(){
  const n=256, rng=random(249), data=new Uint8Array(n*n*4)
  const field=new Float32Array(n*n)
  for(let size=8;size<=128;size*=2){
    const grid=Float32Array.from({length:size*size},rng)
    const at=(x,y)=>grid[(y%size)*size+x%size]
    const ease=t=>t*t*(3-2*t)
    const weight=.458*Math.pow(8/size,.784)
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const a=i*size/n,b=j*size/n,x=Math.floor(a),z=Math.floor(b)
      const u=ease(a-x),v=ease(b-z)
      field[i+j*n]+=weight*((at(x,z)*(1-u)+at(x+1,z)*u)*(1-v)
        +(at(x,z+1)*(1-u)+at(x+1,z+1)*u)*v)
    }
  }
  for(let i=0;i<n*n;i++){
    data[i*4]=Math.min(255,Math.round(field[i]*255))
    data[i*4+1]=Math.floor(rng()*256)
    data[i*4+2]=Math.floor(rng()*256)
    data[i*4+3]=Math.floor(rng()*256)
  }
  const map=new DataTexture(data,n,n)
  map.wrapS=map.wrapT=RepeatWrapping
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return texture(map)
}
const vapour=vapourMap()
export const overcast=mix(vec3(.32,.43,.455),vec3(.53,.641,.78),smoothstep(.03,.58,snow))

export function stormSky(direction,sunshine,clear){
  return Fn(()=>{
    const rgb=clear.toVar()
    If(cover.greaterThan(0),()=>{
      // Intersect the view ray with two world-space decks. The soft horizon
      // keeps the projection finite. Each pass uses its own eye, so the lake
      // sees the same cloud from below the water plane.
      const slope=direction.xz.div(direction.y.max(0).add(.18))
      const layer=(height,span,wind)=>{
        const hit=cameraPosition.xz.add(slope.mul(cameraPosition.y.negate().add(height).max(12)))
        return vapour.sample(hit.sub(clock.mul(wind)).div(span)).r
      }
      const high=layer(205,1480,vec2(5.9,-1.48))
      const low=layer(104,425,vec2(4.67,-1.27))
      const body=smoothstep(.24,.74,high.mul(.63).add(low.mul(.37)))
      const glow=sunshine.pow(9).mul(.17).add(sunshine.pow(69).mul(.22))
      const ceiling=overcast.mul(mix(.92,.24,body)).add(vec3(.89,.94,1).mul(glow).mul(body.oneMinus()))
      rgb.assign(mix(clear,mix(overcast,ceiling,smoothstep(-.02,.36,direction.y)),cover))
    })
    return rgb
  })()
}

// Impacts are fixed to the surface, even while the player turns. The random
// center can move at most 0.14 cell, leaving room for both expanding rings.
export function rainRipples(p,dist){
  return Fn(()=>{
    const hit=vec3(0).toVar()
    If(rain.greaterThan(.001),()=>{
      const cells=p.mul(1.48)
      const seed=vapour.sample(cells.floor().mul(37).add(.5).div(256)).level(0)
      const delta=cells.fract().sub(.5).sub(seed.gb.sub(.5).mul(.28))
      const r=delta.length()
      const age=clock.mul(seed.a.mul(.87).add(.72)).add(seed.b.mul(7)).fract().mul(1.53)
      const d=r.sub(age.mul(.35))
      const crest=d.abs().mul(-59).exp().add(d.add(.061).abs().mul(-68).exp().mul(.48))
      const height=crest.mul(age.oneMinus().max(0)).mul(smoothstep(.01,.15,age)).mul(rain)
        .mul(smoothstep(5,19,dist).oneMinus())
      hit.assign(vec3(delta.div(r.max(.019)).mul(height).mul(.27),height))
    })
    return hit
  })()
}

// Damp soil reflects the sky most strongly when viewed at grazing angles.
// Restrict the broken glaze to wet, upward-facing tiles above the water.
export function wetSheen(p,normal){
  return Fn(()=>{
    const sheen=vec3(0).toVar()
    If(rain.greaterThan(.001),()=>{
      const pool=smoothstep(.51,.68,vapour.sample(p.xz.mul(.051)).r)
      const grazing=cameraPosition.sub(p).normalize().y.max(0).oneMinus().pow(2)
      const gloss=pool.mul(.24).add(.019).mul(grazing).mul(normal.y.max(0))
      sheen.assign(vec3(.57,.76,.87).mul(gloss).mul(rain).mul(smoothstep(.02,.2,p.y)))
    })
    return sheen
  })()
}
