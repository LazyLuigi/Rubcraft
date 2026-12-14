import {VoxelPipeline} from './voxel-pipeline.js'
import {atmosphere} from "./atmosphere.js"
import * as T from 'three/webgpu'
import {makeBatch,clock} from './blocks.js'
import {terrain} from './terrain.js'
import {groves} from './groves.js'
import {illuminate,lake,makeGlow} from './light.js'
import {waterVisibility} from './water-visibility.js'
import {weather,updateWeather} from './storm.js'
import {precipitation} from './precipitation.js'
import {colorSettings} from './color-settings.js'
import {grading} from './grading.js'
import {landscape} from './valley.js'
import {addMill} from './mill.js'
import {wildlife} from './wildlife.js'
import {createPlayer} from "./player.js"
import {createHand} from './hand.js'
import './style.css'
import './touch.css'
import './offline.css'
import {offline} from './offline.js'
import {mountLandscape} from './landscape.js'
import './color-settings.css'
import {director} from './director.js'
import {flightAt} from './flight.js'

async function start(){
  if (import.meta.env.PROD && mountLandscape()) return
  const showLaunchTip = import.meta.env.PROD ? offline() : null
  const canvas=document.getElementById('valley')
  const params=new URLSearchParams(location.search)
  const fpv=params.has('fpv')||document.body.hasAttribute('data-flight')&&!params.has('play')
  const forceWebGL=location.search.includes('webgl'),powerPreference='high-performance'
  const requiredLimits={}
  if(!forceWebGL&&navigator.gpu){
    const adapter=await navigator.gpu.requestAdapter({powerPreference,featureLevel:'compatibility'}).catch(()=>null)
    // Give the geometry pool room to grow during long trips, where available.
    if(adapter) requiredLimits.maxStorageBufferBindingSize=Math.min(256*1024*1024,adapter.limits.maxStorageBufferBindingSize)
  }
  // The composite is one full-screen triangle with FXAA. Only the hand
  // pass needs multisampling, which is requested directly on that target.
  const renderer=new T.WebGPURenderer({canvas,antialias:false,forceWebGL,powerPreference,requiredLimits})
  await renderer.init()
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(60,1,.05,480)
  if(renderer.backend.isWebGPUBackend) {
    // A negative threshold also rejects simplified meshes with zero error.
    const standard=renderer.drawingPipeline
    const meshlets=new VoxelPipeline({lodThreshold:-1,shadowLodThreshold:-1,
      minScreenRadius:0,coarseScreenRadius:0,occlusionCulling:true})
    renderer.drawingPipeline=meshlets
    // Reflections and the shadow map are nested renders. They must not
    // reallocate the meshlet pool while the view is still encoding a draw.
    const stack=[]
    scene.onBeforeRender=(renderer,scene,view)=>{
      stack.push(renderer.drawingPipeline)
      renderer.drawingPipeline=view===camera?meshlets:standard
    }
    scene.onAfterRender=renderer=>{renderer.drawingPipeline=stack.pop()}
  }
  renderer.setClearColor(0,0)
  // Use vertex attributes for every instance count. Per-size uniform arrays
  // would otherwise compile hundreds of pipelines as terrain chunks change.
  renderer.backend.capabilities.getUniformBufferLimit=()=>0
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  camera.position.set(0,3.55,12)
  camera.rotation.order='YXZ'
  camera.rotation.x=-.105
  const valley=new T.Group(),skyRoot=new T.Group()
  scene.add(valley,skyRoot)
  const {sun,relight}=illuminate(scene,skyRoot), glow=makeGlow(valley)
  const ground=terrain(scene,makeGlow(scene),groves(scene))
  const animate=landscape(valley,ground,glow,skyRoot)
  const structure=makeBatch()
  const turn=addMill(valley,structure,makeBatch,glow)
  valley.add(structure.build())
  const water=lake(scene),canSeeWater=waterVisibility(ground,camera)
  const hand=fpv?null:createHand()
  const color=grading()
  if(!fpv) colorSettings(color.select)
  const draw=atmosphere(renderer,scene,camera,hand,color)
  const precipitate=precipitation(scene,camera,ground)
  const animals=wildlife(scene,ground)
  const flight=fpv?director(canvas,camera):null
  const warmMeshlets=fpv&&renderer.backend.isWebGPUBackend?
    geometry=>renderer.drawingPipeline._getClusters(geometry,null):null
  const player=fpv?null:createPlayer({camera,scene,canvas,hand,animals,world:ground,sun,backend:renderer.backend.isWebGPUBackend?"WebGPU":"WebGL 2"})
  function resize(){
    const width=fpv?Math.min(innerWidth,Math.round(innerHeight*2.35)):innerWidth
    const height=fpv?Math.min(innerHeight,Math.round(width/1.94)):innerHeight
    camera.aspect=width/height
    camera.fov=Math.max(60,Math.min(83,T.MathUtils.radToDeg(2*Math.atan(.92/camera.aspect))))
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5,Math.sqrt(3600000/(width*height))))
    renderer.setSize(width,height,fpv)
    hand?.resize(camera.aspect)
  }
  resize()
  window.addEventListener('resize',resize)
  let frame=0,last=0,lastX=0,lastZ=12
  renderer.setAnimationLoop(ms=>{
    const film=flight?.(ms)
    const time=film?.time??ms*.001
    clock.value=time
    player?.(time,Math.min(.075,time-last))
    const {x,y,z}=camera.position
    updateWeather(x,y,z,time,fpv)
    relight()
    color.update(weather)
    valley.visible=Math.hypot(x,z)<(film?260:218)
    skyRoot.position.copy(camera.position)
    water.position.set(x,0,z)
    const jumped=film?.reset||Math.hypot(x-lastX,z-lastZ)>35
    const ahead=film?flightAt(time+.6):null
    if(ground.stream(x,z,jumped,ahead,warmMeshlets)) sun.shadow.needsUpdate=true
    water.setVisibleWater(canSeeWater())
    precipitate(time,weather.rain,weather.snow)
    lastX=x
    lastZ=z
    const focusY=Math.max(0,y-1.65)
    const target=sun.target.position
    if(target.distanceToSquared(camera.position)>30) {
      target.set(Math.round(x/4)*4,Math.round(focusY/4)*4,Math.round(z/4)*4)
      sun.position.set(target.x-38,target.y+30,target.z-13)
      sun.shadow.needsUpdate=true
    }
    animate(time)
    ground.animateSites(time)
    animals.update(time,camera)
    if(valley.visible) turn(time)
    last=time
    draw(film)
    frame++
    if(frame===2){
      document.getElementById('boot').remove()
      if (!fpv) showLaunchTip?.()
      console.log('Rubcraft ready',renderer.backend.isWebGPUBackend?'WebGPU · MeshletDrawingPipeline':'WebGL2','r'+T.REVISION)
    }
  })
}
start().catch(e=>{ console.error(e); document.getElementById('boot').textContent=e.message })
