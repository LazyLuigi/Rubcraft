import * as T from 'three/webgpu'
import {
  attribute, cameraWorldMatrix, cos, cross, mix, normalize, positionGeometry,
  sin, smoothstep, texture, uniform, uv, varying, vec2, vec3, vec4
} from 'three/tsl'
import { random } from './blocks.js'
import { S, cell, center } from './terrain.js'

const tau = Math.PI * 2, span = 36, cycle = 256
const tiles = 64, extent = tiles * S

// The mill is hand-built outside the terrain's landmark registry.
function millRoof(x, z) {
  if (x < 9.4 || x > 19.72 || z < -15.55 || z > -8.7) return 0
  const loft = Math.abs(x - 14.644) < 2.82 && Math.abs(z + 12.193) < 3.13
    ? 9.34 - .82 * Math.abs(z + 12.193) : 0
  const west = Math.abs(x - 11.041) < 1.64 && Math.abs(z + 13.305) < 2.24
    ? 5.57 - .64 * Math.abs(z + 13.305) : 0
  const east = Math.abs(x - 17.435) < 2.29 ? 6.27 - .85 * Math.abs(x - 17.435) : 0
  return Math.max(loft, west, east)
}

// One texel per block. Physical slots wrap with the world column index,
// so travelling updates just the newly exposed strips, never the particles.
function shelter(ground) {
  const data = new Uint16Array(tiles * tiles)
  const map = new T.DataTexture(data, tiles, tiles, T.RedFormat, T.HalfFloatType)
  const eye = uniform(new T.Vector3())
  let left = Infinity, back = Infinity, revision = -1
  function update({ x, y, z }) {
    eye.value.set((x % extent) / extent, y, (z % extent) / extent)
    const i0 = Math.floor(cell(x) / 4) * 4 - tiles / 2
    const k0 = Math.floor(cell(z) / 4) * 4 - tiles / 2
    const edited = revision !== ground.editRevision
    if (!edited && i0 === left && k0 === back) return
    for (let k = k0; k < k0 + tiles; k++) {
      const newRow = edited || k < back || k >= back + tiles
      const row = (k & (tiles - 1)) * tiles
      for (let i = i0; i < i0 + tiles; i++) {
        if (!newRow && i >= left && i < left + tiles) continue
        const u = center(i), v = center(k)
        const floor = ground.roof ? ground.roof(i, k) : Math.max(ground.ground(u, v), ground.islandTop(u, v))
        const roof = Math.max(0, floor, ground.support(u, -.1, v, .12, 160), millRoof(u, v))
        data[row + (i & (tiles - 1))] = T.DataUtils.toHalfFloat(roof)
      }
    }
    revision = ground.editRevision
    left = i0
    back = k0
    map.needsUpdate = true
  }
  function clearance(p) {
    const st = p.xz.div(extent).add(eye.xz).fract()
    return p.y.add(eye.y).sub(texture(map, st).level(0).r)
  }
  return { update, clearance }
}

// Two interleaved volumes, one dense close to the eye, one wider. All
// velocities cover whole tiles per cycle, keeping seeks and wraps seamless.
function particles(snow, count) {
  const rng = random(snow ? 67893 : 23219)
  const starts = new Float32Array(count * 4)
  const motion = new Float32Array(count * 4)
  const detail = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const width = rng() < .19 ? span / 2 : span
    const scale = cycle / width, size = rng()
    const fall = snow ? .72 + 1.04 * size + .33 * rng() : 12.2 + size * 5.8
    const wind = snow ? 1.66 + rng() * .71 : 2.85 + .75 * size
    const drift = snow ? .22 + .96 * rng() : 1.04 + .45 * rng()
    starts.set([rng(), rng(), rng(), (i + .5) / count], 4 * i)
    motion.set([Math.round(wind * scale), -Math.round(fall * scale), Math.round(drift * scale), width], 4 * i)
    detail.set([size, rng(), rng()], 3 * i)
  }
  const g = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry()
  g.setIndex(quad.index)
  for (const [name, attr] of Object.entries(quad.attributes)) g.setAttribute(name, attr)
  g.setAttribute('dropStart', new T.InstancedBufferAttribute(starts, 4))
  g.setAttribute('dropMotion', new T.InstancedBufferAttribute(motion, 4))
  g.setAttribute('dropDetail', new T.InstancedBufferAttribute(detail, 3))
  g.instanceCount = count
  return g
}

function layer(snow, clock, origin, cover) {
  const count = snow ? 19000 : 14500
  const strength = uniform(0)
  const start = attribute('dropStart', 'vec4'), velocity = attribute('dropMotion', 'vec4')
  const seed = attribute('dropDetail', 'vec3'), size = seed.x
  const width = velocity.w
  const angle = clock.mul(tau)
  const path = start.xyz.add(velocity.xyz.mul(clock)).fract().mul(width)
  const gust = path.z.mul(tau / 18).add(angle.mul(31))
  const phase = seed.y.mul(tau)
  const eddy = phase.add(angle.mul(73))
  const sway = snow
    ? vec3(sin(gust).mul(1.95).add(sin(eddy).mul(.39)),
      cos(gust).mul(.51).add(sin(eddy.add(phase)).mul(.18)),
      sin(path.x.mul(tau / 18).add(angle.mul(23))).mul(1.08).add(cos(eddy).mul(.34)))
    : vec3(sin(gust).mul(.72), 0, sin(angle.mul(19)).mul(.26))
  // Keep the vertex coordinates small even at the edge of the map.
  const p = path.add(sway).sub(origin).div(width).add(.5).fract().sub(.5).mul(width)
  const distance = p.length()
  const mask = smoothstep(.5, 1.6, distance).mul(smoothstep(.33, .495, distance.div(width)).oneMinus())
    .mul(smoothstep(0, .08, strength.sub(start.w)))
  const mat = new T.MeshBasicNodeMaterial({
    transparent: true, depthWrite: false, depthTest: true, fog: false,
    side: T.DoubleSide, forceSinglePass: true
  })
  const q = positionGeometry.xy
  const st = uv()
  if (snow) {
    const spin = angle.mul(49).add(phase).add(sin(eddy).mul(1.3))
    const flicker = cos(eddy.add(gust)).abs()
    const diameter = size.mul(size).mul(.061).add(.021).add(distance.mul(.0011))
    const u = q.x.mul(flicker.mul(.51).add(.49))
    const turn = vec2(u.mul(cos(spin)).sub(q.y.mul(sin(spin))),
      u.mul(sin(spin)).add(q.y.mul(cos(spin))))
    const offset = cameraWorldMatrix.mul(vec4(turn.mul(diameter), 0, 0)).xyz
    mat.positionNode = p.add(offset)
    // Broad square grains, small diamonds and four-pointed ice stars.
    const a = st.mul(2).sub(1).abs()
    const edge = a.x.max(a.y)
    const star = edge.max(a.x.min(a.y).mul(2.67))
    const diamond = a.x.add(a.y).mul(.81)
    const shape = mix(mix(edge, diamond, smoothstep(.21, .46, seed.z)), star, smoothstep(.68, .84, seed.z))
    const alpha = mask.mul(smoothstep(.01, .15, cover.clearance(p))).mul(flicker.mul(.25).add(.69))
    mat.opacityNode = varying(alpha).mul(smoothstep(.73, 1, shape).oneMinus())
    mat.colorNode = mix(vec3(.68, .823, 1), vec3(1.23, 1.31, 1.39), seed.y)
  } else {
    const axis = normalize(velocity.xyz.negate().sub(vec3(cos(gust).mul(4), 0, 0)))
    const side = normalize(cross(p, axis).add(vec3(.00001, 0, 0)))
    const length = size.mul(.24).add(.19)
    const thickness = size.mul(.006).add(.008).add(distance.mul(.00091))
    const tip = p.add(axis.mul(q.y.mul(length)))
    mat.positionNode = tip.add(side.mul(q.x.mul(thickness)))
    const alpha = mask.mul(smoothstep(.01, .09, cover.clearance(tip))).mul(seed.z.mul(.32).add(.31))
    const trail = smoothstep(0, .15, st.y).mul(smoothstep(.26, 1, st.y).oneMinus())
    const rim = smoothstep(.18, .5, st.x.sub(.5).abs()).oneMinus()
    mat.opacityNode = varying(alpha).mul(trail).mul(rim)
    mat.colorNode = mix(vec3(.35, .59, .86), vec3(.84, .93, 1.12), seed.y)
  }
  const mesh = new T.Mesh(particles(snow, count), mat)
  mesh.name = snow ? 'Snow flurries' : 'Rain streaks'
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  return {
    mesh,
    update(amount) {
      mesh.visible = amount > 0
      strength.value = amount * 1.08
      mesh.geometry.instanceCount = Math.ceil(count * Math.min(1, strength.value))
    }
  }
}

export function precipitation(scene, camera, ground) {
  const clock = uniform(0), origin = uniform(new T.Vector3())
  const volume = new T.Group()
  volume.name = 'Precipitation'
  volume.visible = false
  scene.add(volume)
  let cover, drops, flakes
  return (time, rain, snow) => {
    volume.visible = rain > 0 || snow > 0
    if (!volume.visible) return
    cover ??= shelter(ground)
    if (rain > 0 && !drops) {
      drops = layer(false, clock, origin, cover)
      volume.add(drops.mesh)
    }
    if (snow > 0 && !flakes) {
      flakes = layer(true, clock, origin, cover)
      volume.add(flakes.mesh)
    }
    clock.value = (time % cycle) / cycle
    const { x, y, z } = camera.position
    volume.position.copy(camera.position)
    origin.value.set(x % span, y % span, z % span)
    cover.update(camera.position)
    drops?.update(rain)
    flakes?.update(snow)
  }
}
