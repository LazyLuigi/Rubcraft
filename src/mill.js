import * as THREE from 'three/webgpu'

const timber = 0x704126
const oak = 0xa66433
const dark = 0x482c23
const iron = 0x423e37
const plaster = 0xffe6b6
const tiles = [0xc94522, 0xd24e25, 0xe56531, 0xe96631, 0xa53e21, 0xd4512a, 0xec6c37]
const stones = [0x928978, 0xb5b7b0, 0x807f74, 0xccc0a5, 0x969187, 0x626164]
const greens = [0x44622b, 0x6ca321, 0xa2cc2b, 0x48772e, 0xb0cc38]
const flowers = [0xff5676, 0xffffff, 0xffca2c, 0xff8993, 0xffcdae]
const tau = Math.PI * 2

export function addMill(scene, batch, makeBatch, glow) {
  let seed = 7463
  const rand = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296
  const pick = arr => arr[Math.floor(rand() * arr.length)]
  const box = (...args) => batch.box(...args)
  const lanterns = []

  // Each facade is drawn in a local frame. Positive depth always faces outwards.
  function frame(x, z, yaw = 0) {
    const c = Math.round(Math.cos(yaw)), s = Math.round(Math.sin(yaw))
    const pt = (u, y, d) => [x + c * u + s * d, y, z - s * u + c * d]
    function block(u, y, d, w, h, l, color, tex, tilt = 0, slope = 0) {
      box(...pt(u, y, d), w, h, l, color, tex, c * slope, yaw, tilt - s * slope)
    }
    block.pt = pt
    return block
  }

  function lamp(x, y, z, scale = 1) {
    const piece = (dy, w, h, col, tex) =>
      box(x, y + dy * scale, z, w * scale, h * scale, w * scale, col, tex)
    piece(0, .235, .32, 0xff8a15, 'glow')
    piece(-.012, .244, .206, 0xffdb79, 'glow')
    piece(-.029, .249, .075, 0xfff6b8, 'glow')
    for (const i of [-1, 1]) {
      piece(i * .176, .31, .06, iron, 'stone')
      for (const j of [-1, 1]) {
        box(x + i * .12 * scale, y, z + j * .12 * scale, .035 * scale, .34 * scale, .035 * scale, dark, 'wood')
      }
    }
    piece(-.222, .205, .039, 0xb17537, 'wood')
    piece(.236, .205, .075, 0xa26731, 'wood')
    piece(.296, .107, .073, iron, 'stone')
    const halo = glow(x, y, z, 2.24 * scale, 0xff7d09, .97)
    if (halo?.isSprite) lanterns.push(halo)
  }

  function vine(b, u, y, d, length) {
    for (let i = 0; i < length; i++) {
      const w = (.17 + rand() * .28) * (1 - i * .63 / length)
      const v = y - i * .151
      u += (rand() - .5) * .13
      b(u, v, d + rand() * .07, w, .19, .16 + rand() * .12, pick(greens), 'leaf')
      const side = i % 2 ? 1 : -1
      b(u + w * .39 * side, v - .05, d + .141, w * .66, .104, .105, pick(greens), 'leaf', -.36 * side)
      if (rand() < .32) b(u, v + .047, d + .196, .092, .066, .047, 0xd7e346, 'leaf')
    }
  }

  function planter(b, u, y, d, width) {
    b(u, y - .12, d, width, .22, .39, timber, 'wood')
    b(u, y - .053, d, width + .06, .076, .45, oak, 'wood')
    b(u, y - .232, d, width, .064, .411, dark, 'wood')
    for (const s of [-1, 1]) {
      b(u + s * width * .37, y - .165, d, .086, .176, .423, iron, 'stone')
      b(u + s * width * .37, y - .304, d - .071, .116, .14, .376, timber, 'wood', 0, -.49)
    }
    for (let i = -.44 * width; i <= .45 * width; i += .17) {
      const h = rand() * .24
      const dx = u + i + rand() * .076, dz = d + rand() * .24 - .072
      b(u + i, y + h * .5, d, .21, .19 + h, .33, pick(greens), 'leaf')
      b(u + i, y + h * .5 + .058, d + .182, .113, .076, .136, pick(greens), 'leaf', rand() - .5)
      const color = pick(flowers)
      b(dx, y + h + .147, dz, .149, .071, .082, color, 'leaf')
      b(dx, y + h + .151, dz, .066, .138, .093, color, 'leaf')
      b(dx, y + h + .165, dz + .048, .042, .046, .044, 0xffbd3c, 'glow')
    }
    vine(b, u + width * .41, y + .04, d + .2, 4)
  }

  function windowAt(b, u, y, width = 1.1, height = 1.25, flowerBox = false) {
    b(u, y, .039, width + .19, height + .19, .133, dark, 'wood')
    b(u, y, .118, width - .075, height - .058, .047, 0xe8721d, 'glow')
    b(u, y - height * .018, .145, width - .166, height * .816, .018, 0xffa53c, 'glow')
    b(u, y - height * .174, .16, width - .232, height * .412, .02, 0xffde81, 'glow')
    for (const sign of [-1, 1]) {
      b(u + sign * width * .5, y, .123, .095, height + .06, .131, oak, 'wood')
      b(u, y + sign * height * .5, .127, width + .28, .126, .26, timber, 'wood')
      b(u + sign * width * .317, y + height * .208, .171, .058, height * .219, .013, 0xffefad, 'glow')
      b(u + sign * width * .445, y, .18, .042, height - .069, .055, 0xc3894b, 'wood')
    }
    b(u, y, .173, .063, height, .09, timber, 'wood')
    b(u, y + height * .112, .178, width, .067, .093, timber, 'wood')
    b(u, y + height * .584, .14, width + .362, .051, .349, dark, 'wood')
    b(u, y - height * .188, .178, width, .041, .082, oak, 'wood')
    glow(...b.pt(u, y, .24), width * 2.01, 0xff9527, .28)
    if (flowerBox) planter(b, u, y - height * .46, .318, width + .31)
  }

  function door(b, u) {
    b(u, 2.64, .053, 1.28, 2.22, .155, dark, 'wood')
    for (let i = -2; i <= 2; i++) b(u + i * .2, 2.617, .134, .186, 2.107, .086, oak, 'wood')
    for (const s of [-1, 1]) {
      b(u + s * .583, 2.66, .16, .149, 2.23, .18, timber, 'wood')
      b(u, 2.23 + s * .473, .202, 1.007, .112, .067, dark, 'wood')
    }
    b(u, 3.775, .172, 1.51, .185, .241, oak, 'wood')
    b(u, 3.17, .204, .66, .52, .073, 0xffb534, 'glow')
    b(u, 3.17, .245, .066, .6, .067, timber, 'wood')
    b(u, 3.17, .249, .69, .064, .071, timber, 'wood')
    b(u + .34, 2.425, .276, .112, .113, .124, 0xf9aa37, 'stone')
    for (const sign of [-1, 1]) {
      b(u - .292, 2.23 + sign * .473, .25, .519, .073, .045, iron, 'stone')
      b(u - .466, 2.23 + sign * .473, .268, .052, .143, .051, 0xca9347, 'wood')
    }
  }

  // Bonded stone courses with a slightly uneven face.
  function masonry(b, u, bottom, width, height, rows, columns, depth = 0) {
    const h = height / rows, w = width / columns
    b(u, bottom + height * .5, depth - .064, width, height, .19, 0x544d42, 'stone')
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns + (row % 2); col++) {
        const a = Math.max(0, col - .5 * (row % 2))
        const end = Math.min(columns, col + 1 - .5 * (row % 2))
        const d = .151 + rand() * .098
        b(u - width * .5 + (a + end) * w * .5, bottom + h * (row + .5),
          depth + d * .5 - .116, (end - a) * w - .021, h - .019, d, pick(stones), 'stone')
      }
    }
  }

  // Tile courses run along the ridge. A continuous fascia under the tiles keeps
  // the roof opaque from above while leaving dark seams between the pantiles.
  function pitchedRoof(b, span, halfDepth, eave, rise, steps) {
    const dy = rise / steps, dz = halfDepth / (steps + .5)
    const n = Math.round(span / .43), w = span / n
    const pitch = Math.atan2(dy, dz)
    const run = Math.hypot(dy, dz)
    for (let i = 0; i < steps; i++) {
      const y = eave + i * dy
      const depth = (steps - i) * dz
      b(0, y - dy * .5 + .042, 0, span - 1.03, dy + .014, depth * 2 - dz * .89, plaster, 'sand')
      for (const s of [-1, 1]) {
        const z = depth * s
        b(0, y - .083, z, span - .095, dy + .097, dz * 1.11, 0x722618, 'roof')
        b(0, y - dy * .68, z, span - .28, .157, dz * 1.04, timber, 'wood')
        for (let j = 0; j < n; j++) {
          const edge = j === 0 || j === n - 1
          const x = (j - n * .5 + .5) * w
          const color = pick(tiles)
          if (edge) {
            b(x, y + .017, z, w - .018, dy + .169, dz + .081, color, 'roof')
            b(x, y + .19, z, w, .102, dz + .134, 0xf27636, 'roof')
          } else {
            // Concave channels and overlapping orange caps cast alternating
            // strips of sun and shadow down the side of each stepped course.
            b(x, y - .044, z, w - .017, dy + .019, dz + .073, 0xa43c20, 'roof')
            b(x, y + .119, z + s * .067, w * .78, .186, run * 1.06, color, 'roof', 0, s * pitch)
            b(x, y + .18, z + s * .127, w * .47, .128, run * .939, color, 'roof', 0, s * pitch)
          }
        }
        for (const end of [-1, 1]) {
          b(end * (span * .5 - .34), y - dy * .75, z, .204, dy * .91, dz + .053, timber, 'wood')
        }
      }
    }
    b(0, eave + rise - dy * .53, 0, span, dy + .057, dz * 1.1, timber, 'wood')
    for (let j = 0; j < n; j++) {
      const x = (j - n * .5 + .5) * w
      b(x, eave + rise, 0, w - .012, dy + .112, dz * 1.39, pick(tiles), 'roof')
      b(x, eave + rise + dy * .58, 0, w - .016, .141, dz, 0xeb692d, 'roof')
      b(x - w * .4, eave + rise + .084, 0, .068, dy + .091, dz * 1.44, 0x9c3c1e, 'roof')
    }
    for (const s of [-1, 1]) {
      b(0, eave - .36, s * (halfDepth - .32), span - .43, .22, .21, dark, 'wood')
      b(0, eave - .299, s * (halfDepth - .16), span - .3, .128, .28, 0x402218, 'wood')
      for (let j = 1; j < n - 1; j += 2) {
        const x = (j - n * .5 + .5) * w
        b(x, eave - .358, s * (halfDepth - .294), .16, .201, .678, timber, 'wood')
        b(x, eave - .368, s * (halfDepth + .05), .161, .152, .03, 0xbc783e, 'wood')
      }
      b(s * (span / 2 + .019), eave + rise + .03, 0, .152, .412, .418, 0xdd5b29, 'roof')
      b(s * (span / 2 + .096), eave + rise + .03, 0, .018, .211, .211, 0x83341a, 'roof')
    }
  }

  function story(x0, x1, z0, z1, bottom, top) {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2
    const w = x1 - x0, d = z1 - z0, y = (bottom + top) / 2, h = top - bottom
    box(x, y, z, w, h, d, plaster, 'sand')
    for (const level of [bottom + .086, top - .095]) {
      box(x, level, z, w + .182, .204, d + .196, timber, 'wood')
    }
    for (const u of [x0, x1]) for (const v of [z0, z1]) {
      box(u, y, v, .255, h + .091, .255, timber, 'wood')
      box(u, bottom + .187, v, .312, .334, .312, oak, 'wood')
      box(u, top - .242, v, .328, .137, .328, dark, 'wood')
    }
  }

  box(13.806, .596, -11.9, 10.385, 1.732, 6.21, 0x8b8178, 'stone')
  masonry(frame(13.81, -8.784), 0, -.26, 10.41, 1.754, 4, 17)
  masonry(frame(8.617, -11.898, -Math.PI / 2), 0, -.26, 6.177, 1.754, 4, 10)
  box(13.8, 1.473, -11.9, 10.62, .154, 6.32, 0xc6b399, 'stone')
  for (const u of [10.55, 11.08, 15.62, 16.02, 18.37]) vine(frame(0, -8.665), u, 1.512, 0, 3 + Math.floor(rand() * 5))
  for (const v of [-10.94, -11.4, -13.27, -13.67]) vine(frame(8.53, 0, -Math.PI / 2), v, 1.522, 0, 6)

  // The long loft looks out over the ferry landing. The smaller cross-gable
  // shelters the entrance on the bridge.
  story(12.54, 16.78, -14.85, -9.19, 1.55, 4.369)
  story(12.4, 16.91, -14.8, -9.59, 4.37, 6.75)
  story(10.006, 12.55, -14.91, -11.67, 1.55, 4.089)
  story(16.74, 19.028, -14.799, -9.253, 1.55, 4.18)
  pitchedRoof(frame(11.041, -13.305), 3.27, 2.237, 4.036, 1.432, 5)
  pitchedRoof(frame(14.644, -12.193), 5.631, 3.127, 6.645, 2.572, 7)
  pitchedRoof(frame(17.435, -12.031, -Math.PI / 2), 6.633, 2.285, 4.22, 1.948, 5)

  const west = frame(12.4, -12.193, -Math.PI / 2)
  const front = frame(14.646, -9.59)
  const back = frame(14.646, -14.80, Math.PI)
  for (const b of [west, front, back]) {
    const half = b === west ? 2.59 : 2.245
    b(0, 5.548, .036, .196, 2.338, .182, timber, 'wood')
    for (const s of [-1, 1]) {
      b(s * (half - .36), 6.229, .083, .156, 1.04, .156, timber, 'wood', s * .78)
      b(s * half, 4.375, .107, .271, .298, .303, oak, 'wood')
      windowAt(b, s * (half * .458), 5.461, 1.165, 1.293, b !== back)
    }
  }
  west(0, 7.624, .006, .216, 2.47, .24, timber, 'wood')
  for (const s of [-1, 1]) {
    west(s * 1.075, 7.566, .011, .162, 2.797, .213, timber, 'wood', s * .787)
    west(s * .565, 7.214, .03, .15, 1.093, .163, timber, 'wood')
    west(s * 2.143, 4.428, .153, .19, .22, .641, timber, 'wood')
    west(s * 2.143, 4.069, .208, .172, .664, .187, oak, 'wood', 0, .731)
  }
  west(0, 7.244, .149, .752, .741, .172, dark, 'wood')
  for (let i = -1; i <= 1; i++) west(0, 7.253 + i * .172, .207, .596, .076, .178, oak, 'wood')
  west(0, 7.659, .175, .886, .089, .382, timber, 'wood')
  west(0, 6.837, .175, .886, .089, .382, timber, 'wood')
  const entrance = frame(12.54, -10.383, -Math.PI / 2)
  door(entrance, -.056)
  lamp(...entrance.pt(.941, 3.374, .436))
  entrance(.941, 3.809, .239, .147, .112, .691, timber, 'wood')
  entrance(.941, 3.683, .436, .053, .263, .053, iron, 'stone')
  const wing = frame(10.006, -13.28, -Math.PI / 2)
  windowAt(wing, 0, 2.828, 1.43, 1.191, true)
  windowAt(frame(11.255, -11.67), 0, 2.818, 1.238, 1.166, true)
  for (const s of [-1, 1]) {
    wing(s * 1.232, 3.594, .109, .141, 1.066, .148, timber, 'wood', s * .811)
    lamp(...wing.pt(s * 1.627, 3.146, .372), .89)
    wing(s * 1.627, 3.539, .372, .054, .373, .057, dark, 'wood')
  }
  const porch = frame(11.255, -11.67)
  for (const sign of [-1, 1]) {
    porch(sign * 1.055, 3.84, .284, .158, .154, .911, timber, 'wood')
    porch(sign * 1.055, 3.607, .294, .105, .588, .121, timber, 'wood', 0, .824)
    porch(sign * 1.055, 3.531, .668, .058, .454, .054, iron, 'stone')
    lamp(...porch.pt(sign * 1.055, 3.117, .668), .906)
  }
  const east = frame(19.028, -11.098, Math.PI / 2)
  door(east, 0)
  windowAt(east, 2.523, 2.851, 1.129, 1.195)
  windowAt(frame(17.876, -9.253), 0, 2.861, 1.156, 1.218, true)
  for (const x of [13.445, 15.797]) windowAt(frame(x, -9.19), 0, 2.964, 1.046, 1.116)
  // A timber lining protects the masonry from spray behind the wheel.
  const casing = frame(13.445, -9.19)
  for (let i = -3; i <= 6; i++) {
    casing(.154 + i * .336, 2.941, .018, .326, 2.508, .115, pick([0x48352a, 0x56372a, 0x382921]), 'bark')
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      casing(side * (.087 + i * .173), 2.964, .263, .168, 1.133, .092, 0x543322, 'bark')
    }
    for (const h of [2.59, 3.312]) {
      casing(.282 * side, h, .314, .534, .076, .051, iron, 'stone')
      casing(.451 * side, h, .347, .053, .049, .038, 0xbb8652, 'wood')
    }
  }
  for (const x of [11.34, 13.69, 15.67, 17.919]) {
    windowAt(frame(x, -14.94, Math.PI), 0, 2.864, 1.081, 1.18)
  }
  const gable = frame(17.435, -9.234)
  gable(0, 4.952, .046, .194, 1.738, .186, timber, 'wood')
  for (const s of [-1, 1]) {
    gable(s * .745, 4.856, .057, .142, 1.953, .15, timber, 'wood', s * .819)
    gable(s * .494, 4.57, .091, .133, .84, .152, timber, 'wood')
  }
  gable(-1.919, 3.727, .319, .14, .124, .843, timber, 'wood')
  gable(-1.919, 3.511, .604, .059, .39, .061, iron, 'stone')
  lamp(...gable.pt(-1.919, 3.104, .604), 1.157)
  lamp(19.288, 3.159, -8.935)
  box(19.288, 3.564, -8.935, .06, .297, .061, iron, 'stone')
  box(19.288, 3.788, -9.239, .128, .163, .93, timber, 'wood')

  vine(west, -2.135, 6.437, .181, 11)
  vine(west, -1.866, 6.446, .163, 5)
  vine(west, 2.412, 6.332, .196, 8)
  vine(front, -1.836, 6.373, .198, 9)
  vine(front, 1.808, 6.366, .18, 12)
  vine(wing, 1.472, 3.718, .178, 8)
  vine(wing, 1.263, 3.704, .179, 5)
  vine(west, 2.112, 5.069, .222, 11)
  vine(entrance, -.917, 4.396, .237, 9)
  vine(gable, 1.302, 3.892, .192, 7)
  vine(gable, -1.087, 4.307, .154, 11)
  lamp(...entrance.pt(-.989, 3.42, .426), .862)
  entrance(-.989, 3.927, .426, .061, .548, .06, iron, 'stone')
  entrance(-.989, 4.226, .22, .152, .145, .618, timber, 'wood')

  const chimneyX = 15.915, chimneyZ = -10.114
  box(chimneyX, 7.117, chimneyZ, .799, 3.719, .787, 0x665a54, 'stone')
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * i / 2
    masonry(frame(chimneyX + Math.sin(a) * .399, chimneyZ + Math.cos(a) * .399, a), 0, 5.566, .85, 3.311, 10, 2)
  }
  box(chimneyX, 8.846, chimneyZ, 1.185, .277, 1.188, 0xcac0a6, 'stone')
  box(chimneyX, 9.092, chimneyZ, .828, .237, .826, 0x766863, 'stone')
  box(chimneyX, 9.22, chimneyZ, .537, .028, .536, 0x302a2b, 'stone')
  box(chimneyX, 8.665, chimneyZ, 1.037, .087, 1.04, 0x513f36, 'stone')
  for (let i = 0; i < 4; i++) {
    const side = frame(chimneyX, chimneyZ, i * Math.PI / 2)
    for (let j = -1; j <= 1; j++) side(j * .404, 8.856, .557, .391, .272, .117, pick(stones), 'stone')
    side(0, 9.163, .387, .835, .152, .111, 0x66544c, 'stone')
  }

  function fence(b, from, to, count, y, lanterns = false) {
    for (const offset of [.305, .688]) {
      b((from + to) / 2, y + offset, 0, to - from, .125, .13, oak, 'wood')
    }
    for (let i = 0; i <= count; i++) {
      const u = from + (to - from) * i / count
      b(u, y + .404, 0, .185, .91, .185, timber, 'wood')
      b(u, y + .857, 0, .227, .089, .227, oak, 'wood')
      b(u, y + .759, 0, .198, .061, .198, iron, 'stone')
      if (lanterns && i % 3 === 1) lamp(...b.pt(u, y + 1.074, 0), .893)
    }
  }

  fence(frame(8.634, 0, -Math.PI / 2), -14.91, -10.811, 4, 1.55)
  fence(frame(0, -8.973), 8.561, 12.139, 4, 1.55)
  planter(frame(8.639, 0, -Math.PI / 2), -12.127, 2.053, .244, 2.167)
  planter(frame(0, -8.907), 10.462, 2.082, .154, 2.237)
  for (let i = 0; i < 13; i++) box(8.939, 1.551, -14.717 + i * .463, .655, .053, .443, pick(stones), 'stone')

  // Landing, steps and the bridge out to the other bank.
  for (let i = 0; i < 7; i++) {
    box(7.686, 1.467, -10.654 + i * .285, 1.773, .166, .274, 0xbb7d43, 'wood')
  }
  for (const z of [-8.926, -10.671]) {
    box(7.718, 1.301, z, 1.884, .184, .218, timber, 'wood')
    box(6.925, .465, z, .233, 1.766, .238, timber, 'bark')
    box(7.448, .871, z, .142, 1.239, .186, oak, 'wood', -.86)
  }
  fence(frame(6.924, 0, -Math.PI / 2), -10.688, -8.918, 2, 1.55)
  fence(frame(0, -10.701), 6.93, 8.592, 2, 1.55)
  planter(frame(6.952, 0, -Math.PI / 2), -9.795, 2.013, .233, 1.458)
  lamp(8.562, 2.638, -8.97, .872)
  vine(frame(0, -8.683), 9.133, 1.618, 0, 8)
  vine(frame(0, -8.683), 8.909, 1.612, 0, 5)
  const dock = frame(-1.65, 0)
  for (let i = 0; i < 15; i++) {
    const x = 5.645 + i * .31
    dock(x, .46, -5.425, .297, .18, 1.743 + rand() * .047, pick([0xb87944, 0xca874d, 0xa56737]), 'wood')
    for (const z of [-4.723, -6.128]) dock(x, .554, z, .043, .011, .044, iron, 'stone')
  }
  for (const z of [-4.723, -6.128]) {
    dock(7.826, .268, z, 4.65, .21, .202, timber, 'wood')
    for (const x of [5.628, 7.216, 8.53, 10.068]) {
      const hasLamp = (x === 8.53 || x === 10.068) && z === -6.128
      const top = hasLamp ? 1.093 : .757
      dock(x, top * .5 - .217, z, .233, top + .434, .227, timber, 'bark')
      dock(x, top - .095, z, .249, .075, .245, iron, 'stone')
      dock(x, top, z, .244, .047, .235, oak, 'wood')
      dock(x, .079, z, .256, .162, .247, 0x463d2c, 'bark')
      dock(x, top - .109, z + .123, .042, .046, .022, 0xb29058, 'stone')
      if (hasLamp) lamp(...dock.pt(x, top + .194, z), .912)
    }
  }
  // A mooring line wraps around the first two bollards.
  for (let i = 0; i < 10; i++) {
    const t = (i + .5) / 10
    dock(5.628 + t * 1.588, .697 - t * (1 - t) * .392, -6.123, .18, .046, .046, 0xe1b875, 'wood', .247 * (2 * t - 1))
  }
  for (const x of [5.628, 7.216]) {
    for (let i = 0; i < 3; i++) dock(x, .591 + i * .044, -6.128, .284, .038, .276, 0xe1b875, 'wood')
  }
  for (const s of [-1, 1]) {
    dock(7.826 + s * 1.943, .15, -4.724, .539, .12, .148, oak, 'wood', -s * .58)
    dock(9.296 + s * .745, 1.129, -8.567, .134, .361, .492, dark, 'wood')
  }
  for (let i = 0; i < 7; i++) {
    const y = .55 + (i + 1) / 7, z = -6.484 - i * .359
    dock(9.296, y - .121, z, 1.65, .242, .356, timber, 'wood')
    dock(9.296, y - .033, z + .018, 1.688, .077, .356, 0xc98b49, 'wood')
    for (const x of [8.599, 9.994]) dock(x, y + .009, z, .045, .016, .045, iron, 'stone')
  }
  for (const x of [8.587, 10.014]) {
    box(x - 1.65, .719, -7.578, .194, .194, 2.92, dark, 'wood', .376)
    dock(x, .629, -8.273, .197, 1.343, .193, timber, 'bark')
  }
  for (let i = 0; i < 28; i++) box(19.177 + i * .357, 1.452, -10.701, .349, .196, 2.214, oak, 'wood')
  for (const z of [-11.675, -9.726]) {
    box(24, 1.248, z, 10.05, .264, .247, timber, 'wood')
    fence(frame(0, z), 19.186, 28.82, 8, 1.55, true)
    for (const x of [20.386, 24.004, 27.617]) {
      box(x, .343, z, .337, 1.879, .332, timber, 'wood')
      box(x, .974, z, .432, .127, .411, dark, 'wood')
      for (const s of [-1, 1]) box(x + s * .516, .804, z, .171, 1.335, .201, oak, 'wood', -s * .848)
    }
  }

  // A pair of segmented rims, mortised spokes and iron-clad wooden paddles.
  const wheel = makeBatch()
  const cx = 13, cy = 1.95, cz = -7.8
  const radial = (angle, r, z, w, h, d, color, tex = 'wood') =>
    wheel.box(-Math.sin(angle) * r, Math.cos(angle) * r, z, w, h, d, color, tex, 0, 0, angle)
  for (let i = 0; i < 24; i++) {
    const a = i * tau / 24
    for (const s of [-1, 1]) {
      radial(a, 1.778, s * .482, .512, .345, .196, pick([0x9d5622, 0xb57036, 0x8c4a24]))
      radial(a, 1.925, s * .493, .525, .064, .224, 0x3e261c)
      radial(a, 1.788, s * .599, .096, .096, .043, 0x302722, 'stone')
      if (s > 0) {
        radial(a, 1.622, .566, .424, .058, .097, 0x57311d)
        radial(a, 1.788, .626, .056, .055, .029, 0xbf9055, 'stone')
      }
      if (i % 3 === 0) {
        radial(a, .997, s * .389, .177, 1.586, .164, 0xc07d3f)
        radial(a, 1.474, s * .427, .245, .295, .219, timber)
        radial(a, 1.351, s * .428, .257, .072, .231, iron, 'stone')
      }
    }
    radial(a, 1.942, 0, .161, .403, 1.028, 0x85421e)
    radial(a, 2.108, 0, .216, .083, 1.094, 0xdb9040)
    radial(a, 2.079, .482, .222, .102, .077, iron, 'stone')
    radial(a + .037, 1.899, 0, .21, .078, .87, 0x62371f)
  }
  for (let i = 0; i < 8; i++) {
    const a = i * tau / 8
    radial(a, .283, 0, .264, .149, 1.095, timber)
    radial(a, .327, .553, .28, .076, .114, iron, 'stone')
    radial(a, .33, .631, .068, .069, .053, 0xd19243, 'stone')
    radial(a, .22, .611, .194, .113, .052, oak)
  }
  wheel.box(0, 0, 0, .529, .529, 1.163, oak, 'wood')
  const rotor = wheel.build()
  rotor.position.set(cx, cy, cz)
  scene.add(rotor)
  box(cx, cy, cz - .12, .238, .238, 3.13, dark, 'wood')

  // The headrace spills from the loft. A mossy pier supports the outer axle.
  box(13.425, 4.228, -8.33, 1.068, .112, 2.277, dark, 'wood')
  box(13.391, 4.331, -8.331, .942, .118, 2.226, 0x306978, 'glow')
  for (const x of [12.867, 13.946]) {
    const length = x < 13 ? 1.197 : 2.359
    box(x, 4.348, -9.495 + length / 2, .107, .311, length, timber, 'wood')
    box(x, 4.496, -9.495 + length / 2, .155, .071, length, oak, 'wood')
  }
  box(13.414, 4.309, -7.21, 1.096, .255, .121, oak, 'wood')
  for (const x of [12.867, 13.946]) {
    for (const z of [-8.807, -7.341]) {
      box(x, 4.353, z, .161, .399, .079, iron, 'stone')
      box(x, 4.553, z, .082, .041, .082, 0xd6a14e, 'stone')
    }
  }
  for (let i = 0; i < 5; i++) {
    const w = 1.181 - i * .127
    box(13.441 + .064 * i, .007 + i * .436, -6.721, w, .439, .673, pick(stones), 'stone')
    box(12.678 + .127 * i, .006 + i * .436, -6.711, .315, .428, .668, pick(stones), 'stone')
  }
  box(13.487, 1.811, -6.724, 1.199, .162, .717, 0xc0ad95, 'stone')
  box(13.091, 1.943, -6.721, .407, .302, .728, timber, 'wood')
  box(13, 1.956, -6.319, .172, .173, .132, iron, 'stone')
  box(13, 1.956, -6.241, .103, .104, .061, 0xaf834b, 'stone')
  for (let row = 0; row < 5; row++) {
    const left = 12.52 + row * .127, right = 14.057
    const columns = row < 3 ? 3 : 2
    const w = (right - left) / columns
    for (let j = 0; j < columns; j++) {
      const x = left + (j + .5) * w
      const y = .007 + row * .436
      box(x, y, -6.364, w - .023, .409, .118 + rand() * .047, pick(stones), 'stone')
      if ((j + row) % 2 === 0) {
        box(x + .018, y + .153, -6.294, w * .54, .141, .059, 0x869942, 'grass')
        box(x - .046, y + .059, -6.288, w * .243, .103, .064, 0x586840, 'leaf')
      }
    }
    box(left - .018, .003 + row * .436, -6.715, .137, .411, .692, pick(stones), 'stone')
  }
  for (let i = 0; i < 17; i++) {
    const x = 13.953 + rand() * 1.999, z = -6.753 - rand() * 1.743
    const h = .217 + rand() * 1.069 * (1 - (x - 13.95) / 2)
    box(x, h * .5 - .152, z, .328 + rand() * .45, h + .304, .646, pick(stones), 'stone')
    box(x, h + .046, z, .472, .121, .516, pick(greens), 'grass')
    if (i % 3 === 0) {
      box(x, h + .213, z, .06, .259, .06, pick(greens), 'leaf')
      box(x, h + .364, z, .132, .13, .136, pick(flowers), 'leaf')
    }
    for (let j = -1; j <= 1; j++) {
      box(x + .1 * j, h + .183, z + .093 * j, .077, .229 + rand() * .176, .079, pick(greens), 'leaf', 0, 0, -j * .329)
    }
  }
  vine(frame(0, -6.412), 13.921, 1.91, 0, 7)
  vine(frame(0, -6.412), 13.539, 1.938, 0, 5)
  glow(10.731, .186, -7.767, 1.942, 0xb8efff, .384)
  glow(10.89, .106, -7.418, 1.262, 0xcbecff, .488)
  const stream = millRace(scene, cx, cy, cz, rand)
  const smoke = chimneySmoke(scene, chimneyX, chimneyZ, rand)
  const flutter = butterflies(scene)
  const tick = time => {
    rotor.rotation.z = time * .435
    for (let i = 0; i < lanterns.length; i++) {
      lanterns[i].material.opacity = .912 + .052 * Math.sin(time * 5 + i) + .022 * Math.sin(time * 13 + i * 5)
    }
    stream(time)
    smoke(time)
    flutter(time)
  }
  tick(0)
  return tick
}

// Painted lady and brimstone butterflies circle the flower boxes.
function butterflies(scene) {
  const beds = [[6.51, 2.891, -9.83], [9.708, 2.774, -8.449], [15.131, 1.272, -7.377]]
  const mesh = particles(scene, beds.length * 5, 1, new THREE.Vector3(11, 2, -8), 6.8)
  const block = new THREE.Object3D()
  for (let i = 0; i < beds.length; i++) {
    mesh.setColorAt(i * 5, new THREE.Color(0x482e1f))
    for (let part = 1; part <= 4; part++) {
      const tone = part % 2 ? 0xfff1b3 : i % 2 ? 0xff9638 : 0xfeda49
      mesh.setColorAt(i * 5 + part, new THREE.Color(tone))
    }
  }
  return time => {
    for (let i = 0; i < beds.length; i++) {
      const [x, y, z] = beds[i]
      const t = i * 2.3 + time * (.969 + i * .131)
      const angle = .526 + .829 * Math.sin(time * 29 + i)
      const u = x + Math.sin(t) * .712
      const h = y + .245 * Math.sin(t * 3) + .061 * Math.cos(t * 8.6)
      const v = z + Math.cos(t * 2) * .588
      const yaw = Math.atan2(Math.cos(t) * .712, -Math.sin(t * 2) * 1.176)
      block.position.set(u, h, v)
      block.rotation.set(0, yaw, 0)
      block.scale.set(.021, .021, .096)
      block.updateMatrix()
      mesh.setMatrixAt(i * 5, block.matrix)
      for (let part = 1; part <= 4; part++) {
        const side = part <= 2 ? -1 : 1
        const tip = part % 2
        const distance = tip ? .073 : .039
        const wing = side * Math.cos(angle) * distance
        block.position.set(u + Math.cos(yaw) * wing, h + Math.sin(angle) * distance, v - Math.sin(yaw) * wing)
        block.rotation.set(0, yaw, angle * side)
        block.scale.set(tip ? .032 : .061, .016, tip ? .051 : .087)
        block.updateMatrix()
        mesh.setMatrixAt(i * 5 + part, block.matrix)
      }
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}

function particles(scene, count, opacity, center, radius) {
  const material = new THREE.MeshBasicMaterial({transparent: true, opacity, depthWrite: false})
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), material, count)
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  // Cover the complete path without recomputing the bounds every frame.
  mesh.boundingSphere = new THREE.Sphere(center, radius)
  scene.add(mesh)
  return mesh
}

function chimneySmoke(scene, x, z, rand) {
  const mesh = particles(scene, 43, .352, new THREE.Vector3(x + .45, 11.63, z - .3), 4.1)
  const temp = new THREE.Object3D()
  const offsets = Array.from({length: mesh.count}, (_, i) => {
    mesh.setColorAt(i, new THREE.Color(i % 3 ? 0xfff1de : 0xe9f3ff))
    return [rand() - .5, rand() - .5, rand()]
  })
  return time => {
    for (let i = 0; i < mesh.count; i++) {
      const t = (time * .142 + i / mesh.count) % 1
      const [dx, dz, sizeSeed] = offsets[i]
      const size = (.203 + (.405 + sizeSeed * .545) * t) * (1 - t ** 5)
      const spread = .137 + t * 1.092
      const drift = t * t * 1.408 + Math.sin(t * 13 - time * .687) * .278 * Math.sqrt(t)
      temp.position.set(x + drift + dx * spread, 9.25 + t * 4.792, z + dz * spread - t * .472)
      temp.scale.set(size, size * .784, size)
      temp.rotation.y = dx * .712
      temp.updateMatrix()
      mesh.setMatrixAt(i, temp.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}

function millRace(scene, x, y, z, rand) {
  // The flow accelerates around a quarter of the rotor and falls vertically
  // once it leaves the tips of the paddles.
  const r = 2.196, arc = Math.PI * r / 2, length = arc + y
  const flow = (point, s, u, time, offset) => {
    const angle = Math.min(Math.PI / 2, s / r)
    const fall = Math.max(0, s - arc)
    const ripple = .023 * Math.sin(u * 18 + s * 5 - time * 8) + .014 * Math.cos(u * 26 + s * 7 - time * 11)
    const radius = r + .257 * Math.max(0, 1 - s * .89) ** 2 + fall * .072 + ripple + offset
    point.set(x - Math.sin(angle) * radius, y + Math.cos(angle) * radius - fall,
      z + u * (.978 + .088 * fall) + ripple * .52)
  }
  const across = 12, along = 27, columns = across + 1
  const positions = new THREE.BufferAttribute(new Float32Array(columns * (along + 1) * 3), 3)
  positions.setUsage(THREE.DynamicDrawUsage)
  const colors = [], indices = []
  for (let i = 0; i <= along; i++) {
    for (let j = 0; j <= across; j++) {
      const color = new THREE.Color([0xa3e3fb, 0x6ab8e1, 0x4e9fbd, 0x548fb8, 0x84a8cb][j % 5])
      colors.push(color.r, color.g, color.b)
      if (i === along || j === across) continue
      const a = i * columns + j, b = a + columns
      indices.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  const sheet = new THREE.BufferGeometry()
  sheet.setAttribute('position', positions)
  sheet.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  sheet.setIndex(indices)
  const water = new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide, vertexColors: true, transparent: true, opacity: .63, depthWrite: false,
  })
  water.forceSinglePass = true
  const curtain = new THREE.Mesh(sheet, water)
  scene.add(curtain)

  const streaks = 61, spray = 156, ripples = 72, trough = 19
  const mesh = particles(scene, streaks + spray + ripples + trough, .81, new THREE.Vector3(x - 1, y, z), 4.8)
  mesh.renderOrder = 2
  const temp = new THREE.Object3D()
  const seeds = Array.from({length: mesh.count}, (_, i) => {
    const tint = i < streaks + spray ? (i % 3 ? 0xf3ffff : 0xa2e1ff) : 0x94dce1
    mesh.setColorAt(i, new THREE.Color(tint))
    return [rand(), rand(), rand(), rand()]
  })
  return time => {
    for (let i = 0; i <= along; i++) {
      for (let j = 0; j <= across; j++) {
        const p = temp.position
        flow(p, length * i / along, j / across - .5, time, 0)
        positions.setXYZ(i * columns + j, p.x, p.y, p.z)
      }
    }
    positions.needsUpdate = true
    for (let i = 0; i < mesh.count; i++) {
      const [a, b, c, d] = seeds[i]
      if (i < streaks) {
        const t = (a + time * (.566 + b * .235)) % 1
        const dist = length * t * (.41 + t * .59)
        const angle = Math.min(Math.PI / 2, dist / r)
        flow(temp.position, dist, b - .5, time, c * .031)
        temp.scale.set(.048 + (d * .335 + .137) * t, .014 + .022 * c, .013 + .049 * d)
        temp.rotation.set(0, 0, angle)
      } else if (i < streaks + spray) {
        const t = (a + time * (1.19 + c * 1.268)) % 1
        const size = (.014 + .088 * d) * (1 - t * .913)
        const rise = .022 + b ** 2 * t * (1 - t) * 2.99
        temp.position.set(x - r - .11 + (c - .5) * (.39 + 1.839 * t), rise, z + (d - .5) * (1.057 + 1.671 * t))
        temp.scale.set(size * (1.91 - b), size * (1 + b), size)
        temp.rotation.set(0, d * 1.02, (c - .5) * t)
      } else if (i < streaks + spray + ripples) {
        const t = (time * .641 + Math.floor(i / 24) / 3) % 1
        const angle = i * tau / 24
        const radius = .237 + t * 1.473 + a * .153
        temp.position.set(x - r - .141 + Math.sin(angle) * radius, .022, z + Math.cos(angle) * radius)
        temp.scale.set((.12 + c * .314) * (1 - t), .012, (.042 + d * .144) * (1 - t))
        temp.rotation.set(0, angle, 0)
      } else {
        const t = (time * (.754 + d * .215) + b) % 1
        temp.position.set(x + .124 + c * .717 - t * t * .189, 4.402, z - 1.34 + 1.697 * t)
        temp.scale.set(.028 + d * .064, .009, .034 + a * .194)
        temp.rotation.set(0, -.562 * t, 0)
      }
      temp.updateMatrix()
      mesh.setMatrixAt(i, temp.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}
