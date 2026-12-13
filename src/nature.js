import { BoxGeometry, Color, InstancedMesh, MeshBasicMaterial, Object3D } from 'three/webgpu'
import { cameraPosition, diffuseColor, dot, normalize, positionGeometry, positionLocal,
  positionWorld, sin, smoothstep, vec3 } from 'three/tsl'
import { clock, material, random as seed } from './blocks.js'

const TAU = Math.PI * 2
const bark = [0x4d3025, 0x603825, 0x5a3426, 0x673e2b, 0x57352b]
const moss = [0x638227, 0x91a737, 0x65772a, 0x9ca836]
const blossom = [0xf78494, 0xffbfc6, 0xffcbd3, 0xf97d8d, 0xffd1d6, 0xff8a91, 0xffe6d9]
const backlit = [0xf36f76, 0xff8084, 0xef6c7d, 0xffb6af, 0xff7882, 0xff95a4]
const pineShadows = [0x25462e, 0x184139, 0x193e2d, 0x265336, 0x244932]
const pineMid = [0x36602b, 0x2d6839, 0x4e7531, 0x497131, 0x3a6e38]
const pineLight = [0x7f9f32, 0x5c912f, 0x6a9c45, 0x80a939, 0x579438]
const blades = [0x719526, 0x94b92a, 0x86ab1c, 0xb3c83a, 0x95b62e, 0xb2cb44]
const daisies = [0xfffceb, 0xfff6df, 0xfff9f6, 0xff7963, 0xff8463, 0xff7270, 0xffcc34]

// Transmitted sunlight shows through thin petals and blade tips. The same
// wind field rocks entire sprays of flowers and bends grass at its roots.
const sunlight = normalize(vec3(-0.325, 0.232, -1))
const view = normalize(positionWorld.sub(cameraPosition))
const gold = smoothstep(0.18, 0.95, dot(view, sunlight))
const breeze = sin(positionLocal.x.mul(1.59).add(positionLocal.z.mul(1.41)).sub(clock.mul(1.82)))
  .add(sin(positionLocal.z.mul(3.49).sub(clock.mul(3.31))).mul(0.31))
const tip = positionGeometry.y.add(0.5).clamp(0, 1)
const grass = material('meadowBlade')
grass.positionNode = positionLocal.add(vec3(breeze.mul(0.022), 0, breeze.mul(-0.009))
  .sub(positionGeometry.mul(vec3(0.008, 0, 0.006))).mul(tip))
grass.emissiveNode = diffuseColor.rgb.mul(vec3(1.51, 1.38, 0.35))
  .mul(tip.pow(2.7)).mul(gold.mul(0.79).add(0.32))
const blooms = material('cherryBloom')
blooms.positionNode = positionLocal.add(vec3(0.022, 0.011, -0.009).mul(breeze))
blooms.emissiveNode = diffuseColor.rgb.mul(vec3(0.68, 0.58, 0.56)).mul(gold.mul(0.8).add(0.31))
const petal = material('flowerPetal')
petal.emissiveNode = diffuseColor.rgb.mul(vec3(0.61, 0.47, 0.38)).mul(gold.mul(0.62).add(0.49))
const needles = material('pineTip')
needles.emissiveNode = diffuseColor.rgb.mul(vec3(1.41, 1.12, 0.15)).mul(tip).mul(gold)

export function addNature(scene, batch, makeBatch, rng) {
  const box = (...args) => batch.box(...args)
  const random = (lo, hi) => lo + (hi - lo) * rng()
  const pick = arr => arr[Math.floor(rng() * arr.length)]
  const jitter = span => random(-span, span)
  const accents = seed(7982)
  const variation = n => (accents() * 2 - 1) * n

  // Each knot supplies the centre and the width. The overlapping sections
  // follow the limb in discrete steps, with bark ridges on two exposed sides.
  function limb(knots, ridges = false) {
    for (let i = 1; i < knots.length; i++) {
      const [x0, y0, z0, w0] = knots[i - 1]
      const [x1, y1, z1, w1] = knots[i]
      const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0
      const length = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz))
      const steps = Math.ceil(length / ((w0 + w1) * (ridges ? 0.2 : 0.55)))
      for (let j = 0; j < steps; j++) {
        const t = (j + 0.5) / steps
        const x = x0 + t * dx, y = y0 + t * dy, z = z0 + t * dz
        const w = w0 + t * (w1 - w0)
        const sx = w + Math.abs(dx) / steps * 0.7
        const sy = w + Math.abs(dy) / steps * 0.7
        const sz = w + Math.abs(dz) / steps * 0.7
        box(x, y, z, sx, sy, sz, pick(bark), 'bark')
        if (!ridges || w < 0.16) continue
        for (let k = 0; k < (w > 0.44 ? 21 : 8); k++) {
          const tint = pick([0x3e261c, 0x4a2a20, 0x875238, 0x94613c, 0x74512b])
          const a = w * random(0.046, 0.126), b = w * random(0.21, 0.61)
          if (k % 2 === 0) {
            box(x + sx * 0.49, y + jitter(sy * 0.32), z + jitter(sz * 0.45), a, b, a, tint, 'bark')
          } else {
            box(x + jitter(sx * 0.41), y + jitter(sy * 0.32), z + sz * 0.49,
              dx > Math.abs(dy) ? b : a, dx > Math.abs(dy) ? a : b, a, tint, 'bark')
          }
        }
        if (w > 0.27) {
          const count = w > 0.44 ? 15 : 7
          for (let k = 0; k < count; k++) {
            const s = 0.017 + accents() * 0.049
            const u = k / count
            const mossy = (y < 3.2 || y > 4.65 && y < 5.32) && u < 0.73
            const tint = mossy ? pick(moss) : pick([0x694223, 0xa66431, 0x996c42])
            const edge = u < 0.19
            box(x + sx * (0.49 + variation(0.037)), y + sy * variation(0.39), z + sz * (u - 0.5),
              s, s * (1 + accents() * 2.8), s, edge ? 0xa57931 : tint, mossy || edge ? 'pineTip' : 'wood')
          }
        }
      }
    }
  }

  // Dense pink centres and sparse tips leave passages for the sun.
  function bough(x, y, z, rx, ry, rz) {
    box(x, y, z, rx * 0.95, ry * 0.74, rz * 0.95, 0xd5506d, 'cherryBloom')
    const count = Math.ceil(rx * ry * 117)
    for (let i = 0; i < count; i++) {
      const a = i * 2.4
      const v = (i + 0.5) * 2 / count - 1
      const r = Math.sqrt(1 - v * v) * random(0.68, 1.13)
      const xx = x + Math.cos(a) * rx * r
      const yy = y + ry * v * random(0.72, 1.2)
      const zz = z + Math.sin(a) * rz * r
      const size = random(0.08, 0.16)
      box(xx, yy, zz, size, size * random(0.6, 1.24), size, pick(blossom), 'cherryBloom')
      for (let j = 0; j < 7; j++) {
        const s = random(0.028, 0.103)
        const rim = rng() < 0.41
        box(xx + jitter(size * 1.06), yy + jitter(size * 1.13), zz + jitter(size * 1.06),
          s, s * random(0.57, 1.2), s, pick(rim ? backlit : blossom), 'cherryBloom', 0, variation(0.39), variation(0.12))
      }
      if (v < 0 && i % 2 === 0) {
        const a = size * random(0.96, 1.73)
        box(xx, yy - a, zz, 0.046, 0.04, 0.052, pick(backlit), 'cherryBloom')
        box(xx, yy - a - 0.034, zz, 0.027, 0.023, 0.03, 0xd37262, 'glow')
      }
    }
  }

  function vine(x, y, z, length) {
    for (let h = 0; h < length; h += 0.068) {
      x += jitter(0.026)
      box(x, y - h, z, 0.038, 0.08, 0.04, 0x577026, 'leaf')
      if (rng() < 0.64) {
        const side = rng() < 0.5 ? 1 : -1
        box(x + 0.04 * side, y - h - 0.04, z, 0.055, 0.12, 0.065, pick(moss), 'pineTip', 0, 0, side * 0.48)
        if (side > 0) box(x + 0.06, y - h, z, 0.031, 0.046, 0.041, 0xd4bf47, 'pineTip', 0, 0, 0.48)
      }
    }
  }

  // The old cherry overhangs the bank. Its long low limb frames the valley.
  function hero() {
    limb([[-5.66, 2.33, 6.24, 0.82], [-5.81, 3.18, 6.42, 0.63], [-5.65, 4.12, 6.34, 0.56],
      [-5.19, 4.89, 6.26, 0.47], [-4.8, 5.26, 6.24, 0.45], [-4.5, 6.01, 6.2, 0.41],
      [-4.67, 6.95, 6.16, 0.28]], true)
    limb([[-4.97, 5.18, 6.24, 0.31], [-4.2, 5.3, 6.24, 0.25], [-3.91, 5.4, 6.19, 0.21],
      [-3.52, 5.91, 6.23, 0.161], [-3.16, 5.77, 6.15, 0.16], [-2.92, 5.93, 6.14, 0.127],
      [-2.45, 5.78, 6.25, 0.12], [-2.08, 6.46, 6.28, 0.103],
      [-0.88, 6.21, 6.26, 0.09], [-0.56, 5.37, 6.56, 0.054]], true)
    limb([[-2.65, 5.81, 6.2, 0.119], [-2.09, 5.57, 6.22, 0.083], [-1.77, 5.78, 6.2, 0.05],
      [-1.33, 6.12, 6.18, 0.045]])
    limb([[-2.08, 5.57, 6.22, 0.067], [-1.83, 5.54, 6.23, 0.049], [-1.65, 5.26, 6.15, 0.026]])
    limb([[-1.95, 5.56, 6.23, 0.05], [-1.49, 5.57, 6.17, 0.029], [-1.4, 5.65, 6.16, 0.018]])
    limb([[-4.72, 5.37, 6.2, 0.36], [-4.57, 5.59, 7.01, 0.22], [-4.05, 5.48, 7.5, 0.14]])
    limb([[-5.43, 4.57, 6.28, 0.31], [-5.75, 5.55, 5.1, 0.24], [-4.8, 6.29, 4.32, 0.16],
      [-3.52, 6.65, 3.91, 0.115], [-2.88, 6.75, 4.24, 0.11], [-1.23, 6.62, 4.87, 0.08],
      [0.43, 6.85, 4.84, 0.05]])
    limb([[-4.51, 5.23, 6.16, 0.105], [-4.21, 5.15, 5.66, 0.073], [-3.92, 5.44, 5.42, 0.05],
      [-3.8, 5.47, 5.26, 0.039]])
    limb([[-4.1, 5.29, 5.55, 0.054], [-3.88, 5.19, 5.53, 0.036], [-3.8, 5.04, 5.51, 0.028]])
    for (let i = 0; i < 7; i++) {
      const a = TAU * i / 7
      limb([[-5.41, 3.04, 6.2, 0.37], [-5.34 + 0.53 * Math.cos(a), 2.63, 6.2 + 0.53 * Math.sin(a), 0.27],
        [-5.34 + 0.97 * Math.cos(a), 2.34, 6.2 + 0.97 * Math.sin(a), 0.16]])
    }
    for (let i = 0; i < 38; i++) {
      box(-5.3 + jitter(0.48), 2.48 + rng() * 0.49, 6.64 + jitter(0.09), 0.09, random(0.05, 0.26), 0.08, pick(moss), 'leaf')
    }
    vine(-5.02, 4.91, 6.18, 1.41)
    vine(-4.88, 5.05, 6.46, 0.61)
    vine(-4.42, 5.28, 6.26, 0.65)
    vine(-4.29, 5.31, 6.2, 0.36)

    bough(-4.38, 5.54, 7.32, 0.48, 0.48, 0.39)
    bough(-4.97, 6.37, 6.25, 0.85, 0.59, 0.6)
    bough(-5.97, 5.8, 4.42, 0.77, 0.59, 0.56)
    bough(-5.21, 5.62, 4.63, 0.49, 0.39, 0.52)
    bough(-4.83, 6.42, 4.38, 0.82, 0.68, 0.64)
    bough(-4.75, 5.94, 3.8, 0.44, 0.35, 0.37)
    bough(-3.85, 5.15, 5.5, 0.19, 0.17, 0.2)
    bough(-3.42, 6.53, 3.88, 0.67, 0.42, 0.6)
    bough(-2.87, 6.86, 4.32, 0.95, 0.67, 0.46)
    bough(-2.16, 6.23, 4.84, 0.48, 0.34, 0.41)
    bough(-1.68, 5.33, 6.13, 0.18, 0.15, 0.15)
    bough(-1.04, 6.67, 4.93, 0.9, 0.56, 0.56)
    bough(0.24, 6.94, 4.8, 0.73, 0.47, 0.49)
    bough(-3.48, 6.21, 6.77, 0.61, 0.29, 0.36)
    bough(-2.75, 6.22, 6.69, 0.57, 0.26, 0.46)
    bough(-1.99, 6.4, 6.29, 0.66, 0.33, 0.33)
    bough(-1.08, 6.14, 6.37, 0.58, 0.41, 0.45)
    bough(-0.54, 5.33, 6.51, 0.29, 0.24, 0.3)
    bough(-0.21, 6.16, 6.08, 0.64, 0.33, 0.41)
    startPetals()
  }

  function cherry(x, y, z, height) {
    const h = height
    const p = (dx, dy, dz, w) => [x + h * dx, y + h * dy, z + h * dz, w * h]
    const lean = jitter(0.08)
    const fork = p(lean, 0.37, 0, 0.09)
    limb([p(0, 0, 0, 0.125), p(0, 0.2, 0, 0.105), fork, p(lean * 0.5, 0.75, 0, 0.055)])
    const offset = rng() * TAU
    for (let i = 0; i < 7; i++) {
      const angle = offset + i * TAU / 6
      const r = i === 6 ? 0 : random(0.25, 0.38)
      const cy = i === 6 ? 0.84 : random(0.51, 0.76)
      const cx = lean + Math.cos(angle) * r, cz = Math.sin(angle) * r
      if (i !== 6) {
        limb([fork, p(lean * 0.5 + cx * 0.56, cy - 0.14, cz * 0.56, 0.05), p(cx, cy, cz, 0.032)])
      }
      const [bx, by, bz] = p(cx, cy, cz, 0)
      const radius = h * random(0.154, 0.24)
      box(bx, by, bz, radius * 1.14, radius * 0.69, radius * 1.13, 0xc04b68, 'leaf')
      for (let j = 0; j < 36; j++) {
        const a = j * 2.4
        const v = random(-0.7, 0.83)
        const d = radius * Math.sqrt(1 - v * v) * random(0.54, 1.23)
        const s = radius * random(0.16, 0.42)
        const light = rng() < 0.32
        box(bx + Math.cos(a) * d, by + v * radius * 0.76, bz + Math.sin(a) * d,
          s, s * random(0.68, 1.24), s, pick(light ? backlit : blossom), light ? 'cherryBloom' : 'leaf')
        if (j % 2 === 0) {
          box(bx + Math.cos(a) * (d + s * 0.48), by + v * radius * 0.95 - s * 0.22,
            bz + Math.sin(a) * (d + s * 0.48), s * 0.49, s * 0.64, s * 0.49,
            blossom[j % blossom.length], 'cherryBloom')
        }
      }
    }
  }

  function pine(x, y, z, height, detail = true) {
    const h = height
    const radius = h * random(0.18, 0.31)
    const trunk = h * random(0.046, 0.075)
    const bare = random(0.19, 0.37)
    const wood = pick(bark), dark = pick(pineShadows), mid = pick(pineMid), light = pick(pineLight)
    box(x, y + h * 0.429, z, trunk, h * 0.88, trunk, wood, 'bark')
    const tiers = detail ? 5 : 4
    for (let tier = 0; tier < tiers; tier++) {
      const t = tier / tiers
      const cy = y + h * (bare + (0.91 - bare) * (t + 0.12))
      const r = radius * (1 - 0.77 * t) * random(0.91, 1.09)
      const thick = h * ((detail ? 0.092 : 0.138) - t * 0.03)
      const shade = tier === 0 ? dark : tier < tiers - 1 ? mid : light
      if (!detail) {
        box(x, cy, z, r * 1.85, thick, r * 0.82, shade, 'leaf')
        box(x, cy + h * 0.03, z, r * 0.88, thick, r * 1.91, tier < 2 ? dark : mid, 'leaf')
        continue
      }
      box(x, cy + thick * 0.19, z, r * 0.64, thick, r * 0.64, shade, 'leaf')
      const phase = random(0, TAU)
      const arms = tier < 3 ? 6 : 4
      for (let i = 0; i < arms; i++) {
        const a = phase + i * TAU / arms
        const d = r * random(0.52, 1.12)
        const dx = Math.cos(a) * d, dz = Math.sin(a) * d
        const yy = cy + jitter(thick * 0.57)
        const size = r * random(0.32, 0.49)
        box(x + dx * 0.33, yy, z + dz * 0.33, d * 0.76, thick * 0.18, size * 0.36, wood, 'bark', 0, -a)
        box(x + dx * 0.54, yy, z + dz * 0.54, size + Math.abs(dx) * 0.26, thick * 0.78,
          size + Math.abs(dz) * 0.26, shade, 'leaf')
        box(x + dx * 0.91, yy - thick * 0.22, z + dz * 0.91, size * 0.78, thick * 0.78, size * 0.78, rng() < 0.35 ? dark : shade, 'leaf')
        box(x + dx * 0.84, yy + thick * 0.29, z + dz * 0.84, size * 0.5, thick * 0.53, size * 0.5,
          rng() < 0.55 ? light : mid, 'pineTip')
        box(x + dx * 1.035, yy - thick * 0.04, z + dz * 1.035, size * 0.37, thick * 0.49, size * 0.37, light, 'pineTip')
        if (rng() < 0.55) {
          box(x + dx * 1.065, yy - thick * 0.64, z + dz * 1.065, size * 0.37, thick * 0.77, size * 0.37, mid, 'leaf')
        }
      }
    }
    box(x, y + h * 0.926, z, radius * 0.38, h * 0.147, radius * 0.38, light, 'leaf')
  }

  function meadow(x, y, z, flowers = false) {
    const h = random(0.19, 0.44)
    const near = x * x + (z - 12) ** 2 < 182
    const count = (flowers ? 4 : 4 + Math.floor(rng() * 5)) + (near ? (flowers ? 6 : 8) : 0)
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + x * 0.75 + z, d = random(0.043, 0.25)
      const size = h * random(0.32, 1.19)
      const w = near ? random(0.013, 0.032) : random(0.026, 0.038)
      const tilt = random(0.04, 0.33)
      const color = i % 7 === 0 ? 0xd2c745 : pick(blades)
      box(x + Math.sin(a) * d, y + size * 0.45, z + Math.cos(a) * d, w, size, w * 0.77,
        color, 'meadowBlade', tilt * Math.cos(a), 0, -tilt * Math.sin(a))
    }
    if (!flowers) return
    const stalk = h * 0.8 + random(0.14, 0.22)
    const s = random(0.034, 0.052)
    const tint = pick(daisies)
    const angle = jitter(0.72)
    box(x, y + stalk * 0.49, z, 0.016, stalk, 0.016, 0x769329, 'leaf')
    for (const sign of [-1, 1]) {
      box(x + sign * 0.04, y + stalk * random(0.38, 0.63), z, 0.028, 0.126, 0.039,
        pick(blades), 'meadowBlade', 0, 0, -sign * 0.84)
    }
    const petals = tint === 0xffcc34 || tint === 0xff7963 ? 5 : 6
    const incline = random(0.19, 0.61)
    for (let i = 0; i < petals; i++) {
      const a = i * TAU / petals + x
      const dx = Math.cos(a) * s * 0.93, dy = Math.sin(a) * s * 0.93
      box(x + dx * Math.cos(angle) - dy * Math.sin(angle) * Math.sin(incline),
        y + stalk + dy * Math.cos(incline),
        z - dx * Math.sin(angle) - dy * Math.cos(angle) * Math.sin(incline),
        s * 1.16, s * 0.8, s * 0.39, tint, 'flowerPetal', -incline, angle, a)
    }
    box(x, y + stalk, z, s, s, s * 0.89, 0xe3901d, 'glow', -incline, angle)
  }

  function lily(x, z, flowers = true) {
    const r = random(0.34, 0.55)
    const rotation = rng() * TAU
    const green = pick([0x82ac24, 0x6d9726, 0x95b631, 0x69962b])
    const level = random(0.033, 0.049)
    // A fan of strips opens towards the characteristic V-shaped notch.
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.22
      const b = Math.sqrt(1 - a * a)
      const cut = Math.max(0, 1 - Math.abs(i) * 0.7)
      const dx = a * r, dz = -cut * b * r * 0.5
      box(x + dx * Math.cos(rotation) + dz * Math.sin(rotation), level + rng() * 0.006,
        z - dx * Math.sin(rotation) + dz * Math.cos(rotation),
        r * 0.222, 0.04, (2 - cut) * b * r, rng() < 0.8 ? green : 0x9ebd38, 'leaf', 0, rotation)
    }
    if (!flowers) return
    for (let j = 0; j < 13; j++) {
      const inner = j > 7
      const a = j * TAU / (inner ? 5 : 8) + rotation
      const d = r * (inner ? 0.17 : 0.31)
      const size = r * (inner ? 0.32 : 0.45)
      const tilt = inner ? 0.46 : 0.8
      box(x + Math.sin(a) * d, level + r * (inner ? 0.27 : 0.19), z + Math.cos(a) * d,
        size * 0.43, size, size * 0.25, inner ? 0xff9aa9 : pick([0xffc0d0, 0xffe6e6, 0xfff4ef]),
        undefined, tilt * Math.cos(a), 0, -tilt * Math.sin(a))
    }
    box(x, level + r * 0.29, z, r * 0.19, r * 0.36, r * 0.19, 0xffbf20, 'glow')
  }

  const motes = []
  const transform = new Object3D()
  const petalsCount = 53
  let petals
  function startPetals() {
    petals = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), petalsCount + 39)
    petals.frustumCulled = false
    for (let i = 0; i < petals.count; i++) {
      if (i >= petalsCount) {
        motes.push({
          x: random(-5.3, -1.3), y: random(2.1, 4.65), z: random(2.4, 9.3),
          size: random(0.005, 0.015), phase: rng() * TAU, speed: random(0.33, 0.88)
        })
        petals.setColorAt(i, new Color().setRGB(2.4, 1.63, 0.53))
        continue
      }
      motes.push({
        x: random(-5.9, -0.3), y: random(5.4, 6.7), z: random(3, 7.6),
        size: random(0.025, 0.057), phase: rng() * TAU, speed: random(0.066, 0.134)
      })
      petals.setColorAt(i, new Color(pick(blossom)))
    }
    scene.add(petals)
    update(0)
  }

  function update(time) {
    if (!petals) return
    for (let i = 0; i < petalsCount; i++) {
      const m = motes[i]
      const t = (time * m.speed + m.phase / TAU) % 1
      const a = time * (m.speed * 13 + 0.41) + m.phase
      const size = m.size * Math.min(1, t * 9, (1 - t) * 7)
      transform.position.set(m.x + 2.7 * t + 0.31 * Math.cos(a), m.y * (1 - t) + 0.14 * Math.sin(2 * a),
        m.z - 1.9 * t + 0.31 * Math.sin(a))
      transform.rotation.set(a * 1.31, a * 0.84, 2.3 * Math.sin(a))
      transform.scale.set(size, size * 0.19, size * 1.39)
      transform.updateMatrix()
      petals.setMatrixAt(i, transform.matrix)
    }
    // A few grains of pollen float in the light below the cherry.
    for (let i = petalsCount; i < motes.length; i++) {
      const m = motes[i], a = time * m.speed + m.phase
      transform.position.set(m.x + 0.22 * Math.sin(a), m.y + 0.22 * Math.cos(a * 1.35),
        m.z + 0.14 * Math.sin(a * 1.92))
      transform.rotation.set(a, a, 0)
      transform.scale.setScalar(m.size * (0.56 + 0.44 * Math.sin(a * 2.67)))
      transform.updateMatrix()
      petals.setMatrixAt(i, transform.matrix)
    }
    petals.instanceMatrix.needsUpdate = true
  }

  return { hero, pine, cherry, meadow, lily, update }
}
