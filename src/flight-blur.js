import { Matrix4, WebGPUCoordinateSystem } from 'three/webgpu'
import { Fn, If, dot, float, mix, smoothstep, textureSize, uniform, uv, vec2, vec4 } from 'three/tsl'

// Only the camera transform survives across frames. All nine color samples
// come from the current linear image, including on the first frame after seeking.
export function flightBlur(color, depth, camera, renderer) {
  const previous = new Matrix4(), current = new Matrix4()
  const reproject = uniform(new Matrix4())
  const exposure = uniform(0), farOffset = uniform(0)
  const reversed = renderer.reversedDepthBuffer === true
  const zeroToOne = renderer.coordinateSystem === WebGPUCoordinateSystem || reversed
  let ready = false, aspect

  function update(reset, dt, enabled) {
    exposure.value = 0
    if (!enabled) {
      ready = false
      return
    }

    current.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    if (ready && !reset && dt > 0 && dt < .2 && aspect === camera.aspect && !current.equals(previous)) {
      // Compose in double precision before uploading. This keeps subpixel
      // movement accurate even in the outer reaches of the world.
      reproject.value.multiplyMatrices(previous, camera.matrixWorld).multiply(camera.projectionMatrixInverse)
      farOffset.value = camera.near / (camera.far - camera.near)
      exposure.value = Math.min(1, 1 / (120 * dt)) // 180° shutter at 60 fps
    }
    previous.copy(current)
    aspect = camera.aspect
    ready = camera.coordinateSystem === renderer.coordinateSystem
  }

  const rgb = Fn(() => {
    const center = uv()
    const result = color.rgb.toVar()
    If(exposure.greaterThan(0), () => {
      const z = depth.sample(center).r.toConst()
      // Screen UV starts at the top left. The depth buffer stores [0,1]
      // even when the projection uses WebGL's [-1,1] clip-space Z.
      const ndc = center.sub(.5).mul(vec2(2, -2))
      const clip = vec4(ndc, zeroToOne ? z : z.mul(2).sub(1), 1)
      const old = reproject.mul(clip).toConst()
      const motion = old.xy.div(old.w.max(.001)).sub(ndc).mul(vec2(.5, -.5)).mul(exposure)
      const size = vec2(textureSize(color, 0)).toConst()
      const speed = motion.mul(size).length().toConst()

      If(old.w.greaterThan(.001).and(speed.greaterThan(.45)), () => {
        const limit = size.y.mul(.019).clamp(10, 18)
        const stride = motion.mul(limit.div(speed.max(limit))).mul(.125).toConst()
        // A fixed sub-tap offset breaks up repeated bright edges on long
        // streaks. Mirrored pairs keep the shutter centered on the current pose.
        const noise = dot(center.mul(size), vec2(.06711056, .00583715)).fract().mul(52.982).fract()
        const jitter = noise.sub(.5).mul(.7).mul(smoothstep(7, 15, speed)).toConst()
        // Buffer depth is affine in reciprocal camera distance. Reject taps
        // that cross silhouettes without linearizing every depth sample.
        const invZ = (reversed ? z : z.oneMinus()).add(farOffset).toConst()
        const sum = result.toVar(), total = float(1).toVar()
        for (let i = 1; i <= 4; i++) {
          const offset = stride.mul(jitter.add(i))
          for (const sign of [-1, 1]) {
            const at = center.add(offset.mul(sign))
            const jump = depth.sample(at).level(0).r.sub(z).abs()
            const weight = smoothstep(invZ.mul(.065), invZ.mul(.34), jump).oneMinus().mul(1 - .028 * i * i)
            sum.addAssign(color.sample(at).level(0).rgb.mul(weight))
            total.addAssign(weight)
          }
        }
        result.assign(mix(result, sum.div(total), smoothstep(.45, 1.4, speed)))
      })
    })
    return result
  })()

  return { rgb, update }
}
