import * as T from 'three/webgpu'
import {pass, uv, float, vec3, vec2, vec4, uniform, smoothstep, Loop, If, Fn, mix, exp, sin, dot, hash, atan, renderOutput} from 'three/tsl'
import {bloom} from 'three/addons/tsl/display/BloomNode.js'
import {fxaa} from 'three/addons/tsl/display/FXAANode.js'
import {ao} from 'three/addons/tsl/display/GTAONode.js'
import {flightBlur} from './flight-blur.js'
import {sunDir} from './light.js'
import {weather,cover} from './storm.js'

export function atmosphere(renderer,scene,camera,hand,grading) {
  const pipeline=new T.RenderPipeline(renderer)
  const render=pass(scene,camera,{samples:0})
  const color=render.getTextureNode('output')
  const depth=render.getTextureNode('depth')
  const occlusion=ao(depth,null,camera)
  occlusion.resolutionScale=.57
  occlusion.radius.value=.56
  occlusion.thickness.value=1.6
  occlusion.samples.value=12
  const bloomPass=bloom(color,.22,.44,1.05)
  const sunUV=uniform(new T.Vector2())
  const visibility=uniform(0)
  const aspect=uniform(1)
  const traceSun=Fn(()=>{
    const delta=uv().sub(sunUV)
    const radius=delta.mul(vec2(aspect,1)).length()
    const offset=hash(dot(uv(),vec2(3792,12959))).mul(.036)
    const weight=float(0).toVar()
    // Trace short segments in screen space towards the light. The silhouettes
    // of branches and mountains naturally split the shafts of sunlight.
    Loop(24,({i})=>{
      const t=float(i).mul(.038).add(offset)
      const sampleUV=uv().sub(delta.mul(t))
      const point=color.sample(sampleUV).rgb
      const luminance=dot(point,vec3(.39,.5,.11))
      weight.addAssign(smoothstep(.83,1.97,luminance))
    })
    const shaft=weight.div(24).mul(exp(radius.mul(-5.3))).mul(visibility)
    const angle=atan(delta.x.mul(aspect),delta.y)
    const streak=sin(angle.mul(14)).add(sin(angle.mul(37))).add(sin(angle.mul(65))).mul(.165).add(.5)
    const gold=vec3(1,.52,.139)
    const gap=smoothstep(.88,2.4,color.sample(sunUV).r)
    const beam=exp(radius.mul(-5.3)).mul(visibility).mul(gap)
      .mul(streak.pow(2.4).mul(.64).add(.19))
      .mul(mix(.13,1.74,smoothstep(.25,.97,angle.sub(.72).cos().max(0).pow(10)))).mul(smoothstep(.005,.048,radius))
    return gold.mul(shaft.mul(.38).add(beam))
  })
  // The result is exactly zero outside the solar cone. Skip the radial
  // texture walk as a uniform branch across the entire screen.
  const flare=Fn(()=>{
    const light=vec3(0).toVar()
    If(visibility.greaterThan(0),()=>{light.assign(traceSun())})
    return light
  })
  // Depth discontinuities beyond the haze must not darken the sky.
  const localAO=mix(occlusion.getTextureNode().r,float(1),smoothstep(42,120,render.getViewZNode().negate()))
  const blur=hand?null:flightBlur(color,depth,camera,renderer)
  const raw=(blur?.rgb??color.rgb).mul(localAO.mul(.63).add(.37))
  const vignette=float(1.05).sub(dot(uv().sub(.5),uv().sub(.5)).mul(.41))
  const grade=raw.mul(vignette).mul(1.06).max(0).pow(vec3(1.14,1.11,1.08))
  // A soft shoulder preserves colour in the windows and high snowfields.
  const exposed=grade.add(flare()).add(bloomPass.rgb)
  const final=exposed.min(.73).add(exposed.sub(.73).max(0).mul(-3.06).exp().oneMinus().mul(.36))
  const model=hand?pass(hand.scene,hand.camera,{samples:4}).getTextureNode():null
  pipeline.outputColorTransform=false
  const handLight=cover.mul(vec3(-.41,-.29,-.15)).add(1)
  const composite=vec4(model?final.mul(model.a.oneMinus()).add(model.rgb.mul(handLight)):final,1)
  pipeline.outputNode=fxaa(grading.apply(renderOutput(composite,T.NoToneMapping,T.SRGBColorSpace)))
  const pos=new T.Vector3(), forward=new T.Vector3()
  return film=>{
    camera.updateMatrixWorld()
    if(blur)blur.update(film.reset,film.dt,film.enabled)
    pos.copy(sunDir).multiplyScalar(260).add(camera.position).project(camera)
    camera.getWorldDirection(forward)
    visibility.value=T.MathUtils.smoothstep(forward.dot(sunDir),.56,.95)*weather.sunlight
    sunUV.value.set(.5+pos.x*.5,.5-pos.y*.5)
    aspect.value=camera.aspect
    pipeline.render()
  }
}
