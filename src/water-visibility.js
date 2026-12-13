import {Box3,Frustum,Matrix4} from 'three/webgpu'
import {CHUNK,S} from './terrain.js'

// Keep a small margin past the last pixel that isn't completely fogged.
export const fogEnd=188
const reach=fogEnd+1, width=CHUNK*S, patch=width/4
const radius=Math.ceil(reach/width), span=radius*2+1
const order=Array.from({length:span*span},(_,i)=>i)
const distance=i=>(i%span-radius)**2+(Math.floor(i/span)-radius)**2
order.sort((a,b)=>distance(a)-distance(b))

export function waterVisibility(ground,camera){
  const matrix=new Matrix4(), frustum=new Frustum(), bounds=new Box3()
  const tiles=new Array(span*span)
  let x,y,z,left,back

  function inView(u,v,size){
    const dx=Math.max(0,u-x,x-u-size), dz=Math.max(0,v-z,z-v-size)
    if(dx*dx+dz*dz>reach*reach)return false
    bounds.min.set(u-.04,-.04,v-.04)
    bounds.max.set(u+size+.04,.04,v+size+.04)
    return frustum.intersectsBox(bounds)
  }

  // Each cross section contains every ray from the eye to the water patch.
  // One section entirely inside solid ground proves the whole patch hidden.
  // Missing a blocker only means we keep the full reflection.
  function blocked(u,v){
    section: for(let step=1;step<32;step++){
      const t=step/32, h=y*(1-t)+.18
      const a=x+t*(u-x), b=z+t*(v-z)
      const i0=Math.floor((a-.04)/patch), i1=Math.floor((a+.04)/patch+t)
      const k0=Math.floor((b-.04)/patch), k1=Math.floor((b+.04)/patch+t)
      for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++){
        const tile=tiles[((k>>2)-back)*span+(i>>2)-left]
        if(!tile || !(tile[(k&3)*4+(i&3)]>h))continue section
      }
      return true
    }
    return false
  }

  return ()=>{
    camera.updateMatrixWorld()
    const eye=camera.matrixWorld.elements
    x=eye[12]; y=eye[13]; z=eye[14]
    if(y<.15 || !ground.waterTile || ground.ground?.(x,z)>=y)return true
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(matrix,camera.coordinateSystem,camera.reversedDepth)
    left=Math.floor(x/width)-radius
    back=Math.floor(z/width)-radius
    for(let k=0;k<span;k++)for(let i=0;i<span;i++){
      tiles[k*span+i]=ground.waterTile(left+i,back+k)
    }
    for(const id of order){
      const u=(left+id%span)*width, v=(back+Math.floor(id/span))*width
      if(!inView(u,v,width))continue
      const tile=tiles[id]
      if(!tile)return true
      for(let n=0;n<16;n++){
        if(tile[n]>0)continue
        const a=u+(n&3)*patch, b=v+(n>>2)*patch
        if(inView(a,b,patch)&&!blocked(a,b))return true
      }
    }
    return false
  }
}
