import {Vector4,MathUtils} from 'three/webgpu'
import {instanceIndex,positionLocal,uint,uniformArray,mix,output,smoothstep,varying,vec3,vec4} from 'three/tsl'
import {makeBatch} from './blocks.js'
import {cover,province} from './storm.js'
import {overcast} from './storm-sky.js'

// Coordinates in the original valley composition, relative to the opening
// camera. Keep the two pairs of neighbouring tufts together in the wind.
const halfSpan=200
const wrap=v=>v-2*halfSpan*Math.round(v/(2*halfSpan))
// Keep the far edge of the tile inside the 340 m sky sphere. Leave room
// for the width of the biggest bank and use the same depths for the haze.
const depthLimit=r=>162+.5*r
const startY=3.55,startZ=12

export function cloudMotion(x,y,z,layerY=y){
  // Higher banks sit farther away. Their wind is faster in world space,
  // but they cross the sky more slowly than the low, close tufts.
  const layer=MathUtils.smoothstep(layerY,27,52)
  const parallax=.44-.25*layer
  const windX=.94+.54*layer,windZ=-.18-.27*layer
  const gap=y-startY-17
  const pose=new Vector4()
  function update(eye,time){
    const u=wrap(x+(windX*time-eye.x)*parallax)
    const v=wrap(z-startZ+(windZ*time-(eye.z-startZ))*parallax)
    // Let the pilot climb towards the cloud base without flying inside
    // a solid block. The response is linear near the valley floor.
    const h=y-startY-gap*Math.tanh((eye.y-startY)*parallax/gap)
    const r=Math.hypot(u,v)
    const size=1-MathUtils.smootherstep(r,167,halfSpan-1)
    // Project the whole bank inside the sky dome with one common scale.
    // This preserves its angular size and the perspective between voxels.
    const scale=Math.min(1/parallax,depthLimit(r)/Math.hypot(r,h))
    pose.set(u*scale,h*scale,v*scale,size*scale)
  }
  return {pose,update}
}

export function cloudField(between,skyColor){
  const clouds=makeBatch(),banks=[]
  function cloud(x,y,z,w,layerY){
    banks.push(cloudMotion(x,y,z,layerY))
    for(let i=0;i<8;i++){
      const xx=w*(i/7-.5), zz=between(-3.4,3.4)
      const r=between(.089,.243)*w
      const height=r*between(1.11,2.11)
      for(let a=-3;a<=3;a++) for(let b=-3;b<=3;b++) {
        const radial=(a*a+b*b)/11
        if(radial>1) continue
        const base=between(-.055,.052)*r
        const h=height*Math.sqrt(1-radial)*between(.71,1.24)
        clouds.box(xx+a*r*.31,base+h*.5,zz+b*r*.31,r*.346,h,r*.346,0xfffcfa)
      }
    }
  }
  for(let i=0;i<14;i++){
    const a=between(.94,5.4)
    cloud(123*Math.sin(a),between(27,52),-123*Math.cos(a),between(19,43))
  }
  cloud(53,38,-90,30)
  cloud(68,45,-86,20,38)
  cloud(-12,30.1,-114,16)
  cloud(-7,32.4,-112,12,30.1)

  // One draw for all banks. Only 18 transforms change, never the thousands
  // of instance matrices. The lake reuses the same poses as the main view.
  const mesh=clouds.build(false,false).children[0]
  mesh.name='Cloud banks'
  mesh.frustumCulled=false
  const poses=uniformArray(banks.map(bank=>bank.pose),'vec4')
  const pose=poses.element(instanceIndex.div(uint(mesh.count/banks.length)))
  const mat=mesh.material=mesh.material.clone()
  mat.positionNode=positionLocal.mul(pose.w).add(pose.xyz)
  mat.fog=false
  const tint=mix(mix(vec3(1),vec3(.135,.076,.081),province.z),overcast.mul(.46),cover)
  mat.colorNode=tint
  mat.emissiveNode=tint.mul(.26)
  // Blend into the actual sky before a bank wraps. In a squall the mist
  // also softens distant silhouettes, especially at grazing angles.
  const depth=pose.xyz.length()
  const edge=smoothstep(depthLimit(138),depthLimit(halfSpan-10),depth)
  const mist=smoothstep(90,240,depth).mul(.38).add(.21)
  const veil=varying(mix(edge,1,cover.mul(mist)))
  mat.outputNode=mix(output,vec4(skyColor,1),veil)
  function update(eye,time){
    for(const bank of banks)bank.update(eye,time)
  }
  return {mesh,update}
}
