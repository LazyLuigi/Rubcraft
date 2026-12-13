import * as T from 'three/webgpu'
import {
  cameraPosition, positionWorld, vec3, vec2, float, uniform, fog,
  mix, smoothstep, texture, reflector, screenUV, viewportSharedTexture,
  normalize, dot, pow, exp, PCFShadowFilter
} from 'three/tsl'
import {random,clock} from './blocks.js'
import {weather, province as air, cover, snow, rain, sunlight} from './storm.js'
import {stormSky,overcast,rainRipples} from './storm-sky.js'
import {fogEnd} from './water-visibility.js'

export const sunDir = new T.Vector3(-.325,.232,-1).normalize()
const dust=air.x, mist=air.y, ash=air.z, ochre=air.w
const skyDirection = normalize(positionWorld.sub(cameraPosition))
const sunshine = dot(skyDirection,uniform(sunDir)).clamp(0,1)
const haze = vec3(.47,.725,.95).add(vec3(.48,-.01,-.44).mul(dust))
  .add(vec3(-.16,-.149,-.46).mul(mist)).add(vec3(.18,-.494,-.838).mul(ash))
  .add(vec3(.43,-.143,-.52).mul(ochre))
function daylight(){
  const gradient = mix(haze,vec3(.195,.5,.95),smoothstep(-.015,.26,skyDirection.y))
  const clear=mix(gradient,vec3(.045,.23,.78),smoothstep(.17,.61,skyDirection.y))
  const smoky=mix(haze,vec3(.08,.063,.098),smoothstep(.01,.37,skyDirection.y))
  const dome = mix(clear,smoky,ash).mul(mix(vec3(1),vec3(1,.91,.59),pow(sunshine,48)))
  const halo = vec3(1,.48,.165).mul(pow(sunshine,23).mul(.29)
    .add(pow(sunshine,185).mul(.34)).add(pow(sunshine,1200).mul(.93)))
  const disc = smoothstep(.99951,.99968,sunshine).mul(4)
  return dome.add(halo.add(vec3(1,.92,.72).mul(disc)).mul(sunlight))
}
const clearSky=daylight()
export const skyColor=stormSky(skyDirection,sunshine,clearSky)
export function illuminate(scene,skyRoot) {
  const sky = new T.MeshBasicNodeMaterial({side:T.BackSide,depthWrite:false,fog:false})
  sky.colorNode=skyColor
  const sphere = new T.Mesh(new T.SphereGeometry(340,48,32),sky)
  sphere.renderOrder=-10
  skyRoot.add(sphere)
  const dist=positionWorld.distance(cameraPosition)
  const thinAir=exp(positionWorld.y.max(0).mul(-.017)).mul(.82).add(.18)
  const density=dist.mul(.0084).pow(2.2).mul(thinAir).mul(mix(.85,1.05,smoothstep(6,26,positionWorld.y).oneMinus()))
  const highMist=mix(vec3(.184,.375,.652),haze.mul(.72),mist.add(ash).add(ochre).add(dust))
  const fogColor = mix(haze,highMist,smoothstep(3,29,positionWorld.y))
    .add(vec3(1,.59,.22).mul(pow(sunshine,25)).mul(.37))
  const rim=smoothstep(133,fogEnd,positionWorld.xz.distance(cameraPosition.xz))
  // The marsh has a shallow layer of mist. At altitude only the last
  // metres of the sight line pass through it.
  const above=smoothstep(6,45,cameraPosition.y.abs())
  const vapour=mist.mul(exp(positionWorld.y.max(0).mul(-.18))).mul(mix(2.9,.38,above))
  const squall=dist.mul(snow.mul(.026).add(rain.mul(.009)))
  const lightFog=exp(density.mul(vapour.add(1).add(ash.mul(.74))).add(squall.mul(squall)).negate()).oneMinus()
  const fogSky=mix(mix(fogColor,clearSky,rim),overcast,cover)
  scene.fogNode = fog(fogSky,mix(lightFog,float(1),rim))
  const hemisphere=new T.HemisphereLight(0xfaf5ff,0xaec3fe,1.73)
  scene.add(hemisphere)
  const sun = new T.DirectionalLight(0xffe6a3,6.45)
  sun.target.position.set(1,1,-4)
  sun.position.set(-37,31,-17)
  Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:.25,far:105})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(3072,3072)
  sun.shadow.bias=-.00015
  sun.shadow.normalBias=.018
  sun.shadow.radius=1.6
  // Hide the hard edge of the moving shadow map inside its footprint.
  sun.shadow.filterNode=args=>mix(PCFShadowFilter(args),float(1),smoothstep(18,28,dist))
  sun.castShadow=true
  sun.shadow.autoUpdate=false
  sun.shadow.needsUpdate=true
  scene.add(sun,sun.target)
  const bounce = new T.DirectionalLight(0xffebcb,.83)
  bounce.position.set(3,3,7)
  scene.add(bounce)
  const gold=sun.color.clone(),silver=new T.Color(0xd0e6ff)
  const clearFill=hemisphere.color.clone(),cloudFill=new T.Color(0xdbeaff)
  function relight(){
    const c=weather.cover
    sun.intensity=6.45-c*4.85
    sun.color.copy(gold).lerp(silver,c)
    hemisphere.intensity=1.73+.26*c
    hemisphere.color.copy(clearFill).lerp(cloudFill,c)
    bounce.intensity=.83-.43*c
  }
  return {sun,relight}
}

function waveNormals() {
  const rng=random(90), n=256, data=new Uint8Array(n*n*4)
  const h=new Float32Array(n*n)
  // Tileable Fourier noise, stretched into horizontal wavelets at grazing angles.
  for(let i=0;i<78;i++) {
    const theta=rng()*Math.PI*2, power=5+Math.pow(rng(),1.7)*57
    const sx=Math.round(Math.cos(theta)*power)*Math.PI*2/n
    const sy=Math.round(Math.sin(theta)*power)*Math.PI*2/n
    const offset=rng()*6.28
    for(let j=0;j<n;j++) for(let k=0;k<n;k++)
      h[j*n+k]+=Math.sin(sx*k+sy*j+offset)/power
  }
  for(let j=0;j<n;j++) for(let k=0;k<n;k++) {
    const i=j*n+k
    const dx=h[j*n+(k+1)%n]-h[j*n+(k+n-1)%n]
    const dy=h[((j+1)%n)*n+k]-h[((j+n-1)%n)*n+k]
    data[4*i]=T.MathUtils.clamp(128+dx*245,0,255)
    data[4*i+1]=T.MathUtils.clamp(128+dy*245,0,255)
    data[4*i+2]=128+Math.min(126,Math.max(-126,h[i]*104))
    data[4*i+3]=255
  }
  const map=new T.DataTexture(data,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

export function lake(scene) {
  const waves=waveNormals()
  const mat = new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:true})
  const lake = new T.Mesh(new T.PlaneGeometry(560,560),mat)
  lake.rotation.x=-Math.PI*.5
  lake.position.z=0
  lake.renderOrder=-1
  const p=positionWorld.xz
  const eye=normalize(cameraPosition.sub(positionWorld))
  const n1=texture(waves,p.div(13).add(vec2(.011,-.017).mul(clock)))
  const n2=texture(waves,p.yx.div(6.6).add(vec2(-.008,.016).mul(clock)))
  const n3=texture(waves,p.div(3.2).add(vec2(.024,.012).mul(clock)))
  const impact=rainRipples(p,positionWorld.distance(cameraPosition))
  const slope=n1.xy.sub(.5).mul(.17).add(n2.yx.sub(.5).mul(.119))
    .add(n3.xy.sub(.5).mul(rain.mul(.09).add(.072))).add(impact.xy)
  const normal=normalize(vec3(slope.x,1,slope.y))
  const facing=dot(eye,normal).clamp(0,1)
  const fresnel=pow(facing.oneMinus(),3.05).mul(.92).add(.072)
  // Ripples stretch reflected colours vertically at grazing angles.
  const wind=texture(waves,p.mul(vec2(.072,.24)).add(vec2(.019,.032).mul(clock)))
  const ripple=slope.mul(vec2(.054,.25)).add(wind.xy.sub(.5).mul(vec2(.005,.035)))
  const mirror=reflector({resolutionScale:.73})
  lake.add(mirror.target)
  mirror.uvNode=mirror.uvNode.add(ripple)
  const floor=viewportSharedTexture(screenUV.add(ripple.mul(.124)))
  const tint = mix(vec3(.005,.19,.215),vec3(.001,.09,.122),smoothstep(6,23,positionWorld.distance(cameraPosition)))
  const transmission = mix(floor.rgb.mul(vec3(.34,.74,.56)), tint,
    smoothstep(5,18,positionWorld.distance(cameraPosition)).mul(.66).add(.175))
  const shine=dot(normal,normalize(eye.add(uniform(sunDir)))).clamp(0,1)
  const glint=pow(shine,1620).mul(3.4).add(pow(shine,95).mul(.225))
  const peat=mix(transmission.mul(vec3(.6,.64,.31)),vec3(.053,.133,.067),.61)
  const surface=mix(mix(transmission,peat,mist),mirror.rgb.mul(vec3(.7,.94,.97)),fresnel)
  // Width of the highlights follows the waves. Reflect each warm light
  // about the water plane, then spread it along the eye-to-light axis.
  const angle=normalize(p.sub(cameraPosition.xz))
  const sparkle=wind.r.sub(.5).add(slope.x.mul(1.63))
  let lamps=float(0)
  for(const [x,y,z,energy] of [[6.88,1.29,-6.12,.84],[8.42,1.29,-6.12,1],
      [8.56,2.64,-8.97,.56],[12.52,3.37,-9.21,.55],[16.19,3.1,-8.51,.87],[19.28,3.16,-8.93,1]]) {
    const source=vec2(x,z)
    const foot=mix(cameraPosition.xz,source,cameraPosition.y.div(cameraPosition.y.add(y)))
    const delta=foot.sub(p)
    const along=dot(delta,angle).add(slope.y.mul(18))
    const across=dot(delta,vec2(angle.y,angle.x.negate())).add(sparkle.mul(.47))
    const distribution=along.mul(along).mul(.255).add(across.mul(across).mul(82))
    lamps=lamps.add(exp(distribution.negate()).mul(energy))
  }
  const scatter=lamps.mul(smoothstep(-.06,.31,sparkle).mul(1.55).add(.117))
    .mul(smoothstep(2.4,8,cameraPosition.z.add(9))).mul(smoothstep(0,.15,cameraPosition.y))
  const reflected=surface.add(vec3(1,.715,.32).mul(glint).mul(sunlight))
    .add(vec3(1,.48,.12).mul(scatter)).add(vec3(.39,.55,.64).mul(impact.z))
  mat.colorNode=reflected
  // The fogged horizon must still cover the sky at the edge of the world.
  // This material schedules neither the reflector nor the framebuffer copy.
  const horizon=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:true})
  horizon.colorNode=vec3(0)
  lake.setVisibleWater=visible=>{lake.material=visible?mat:horizon}
  scene.add(lake)
  return lake
}

function haloTexture() {
  const el=document.createElement('canvas')
  el.width=el.height=128
  const ctx=el.getContext('2d')
  const grad=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [x,a] of [[0,1],[.12,.8],[.27,.44],[.45,.21],[.72,.061],[1,0]])
    grad.addColorStop(x,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=grad
  ctx.fillRect(0,0,128,128)
  return new T.CanvasTexture(el)
}
const haloMap=haloTexture()
export function makeGlow(scene) {
  return (x,y,z,size,color,opacity)=>{
    const mat=new T.SpriteMaterial({map:haloMap,color,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,opacity,fog:false})
    const sprite=new T.Sprite(mat)
    sprite.position.set(x,y,z)
    sprite.scale.setScalar(size)
    sprite.renderOrder=2
    scene.add(sprite)
    return sprite
  }
}
