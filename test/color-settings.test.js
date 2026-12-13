import { test } from 'node:test'
import assert from 'node:assert/strict'
import { colorSettings, parseCube } from '../src/color-settings.js'

function grid(n, sample = (r, g, b) => [r, g, b]) {
  const rows = ['LUT_3D_SIZE ' + n]
  for (let b = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++) {
    rows.push(sample(r / (n - 1), g / (n - 1), b / (n - 1)).join(' '))
  }
  return rows.join('\n')
}
function pixel(data, r, g, b) {
  const index = 4 * (r + 32 * (g + 32 * b))
  return Array.from(data.subarray(index, index + 4))
}
const byte = v => Math.round(v * 255)
const identity = grid(2)

test('A 2x2x2 identity LUT expands to opaque sRGB bytes with red varying fastest', () => {
  const cube = '\uFEFFTITLE "Identity"\r\n# comment\r\n' +
    identity.replaceAll('\n', ' # sample\r\n').replace('1 0 0', '1e0\t.0  +0.0')
  const data = parseCube(cube)
  assert.ok(data instanceof Uint8Array)
  assert.equal(data.length, 32 ** 3 * 4)
  for (let i = 0; i < 32; i++) {
    assert.deepEqual(pixel(data, i, 31-i, 9), [byte(i/31), byte((31-i)/31), byte(9/31), 255])
  }
})

test('Trilinear sampling respects intermediate knots, color channels and nonunit domains', () => {
  const invert = grid(3, (r, g, b) => [b, 1-g, r*r])
  const data = parseCube(invert)
  assert.deepEqual(pixel(data, 7, 12, 16), [byte(16/31), byte(19/31), byte(.5*7/31), 255])
  assert.deepEqual(pixel(data, 24, 11, 5), [byte(5/31), byte(20/31), byte(1.5*24/31-.5), 255])
  const domain = parseCube('DOMAIN_MIN -1 0 .25\nDOMAIN_MAX 1 .5 .75\n' + identity)
  assert.deepEqual(pixel(domain, 0, 31, 0), [128, 255, 0, 255])
  const limited = parseCube('LUT_3D_INPUT_RANGE .25 .75\n' + identity)
  assert.deepEqual(pixel(limited, 0, 31, 10), [0, 255, byte(2*10/31-.5), 255])
  const overshoot = parseCube(grid(2, r => [-1, 2, 3*r-1]))
  assert.deepEqual(pixel(overshoot, 11, 1, 1), [0, 255, byte(3*11/31-1), 255])
})

test('A 65x65x65 LUT uses the full extent of its source grid', () => {
  const black = '0 0 0\n'
  const data = parseCube('LUT_3D_SIZE 65\n' + black.repeat(65 ** 3 - 1) + '1 0.25 0')
  assert.deepEqual(pixel(data, 30, 31, 31), [0, 0, 0, 255])
  assert.deepEqual(pixel(data, 31, 31, 31), [255, 64, 0, 255])
})

test('Malformed, truncated, ambiguous and unsupported tables are rejected', () => {
  for (const bad of [
    '', '0 1 0', 'LUT_1D_SIZE 2\n' + identity, identity + '\n0 0 0',
    identity.slice(0, -6), identity + '\n' + identity, 'DOMAIN_MIN 0 0 1\n' + identity,
    'DOMAIN_MAX 1 1 1\nLUT_3D_INPUT_RANGE 0 1\n' + identity,
    ...['1', '2.1', '66', '2 2'].map(n => identity.replace('SIZE 2', 'SIZE ' + n)),
    ...['1', '0 1', '1 1 1 1', '1e999 0 1', 'NaN 1 0', '0x10 0 0'].map(s => identity.replace('0 0 0', s))
  ]) assert.throws(() => parseCube(bad), Error)
})

test('Profile changes, original colors, imports and reset preserve the last valid selection', async t => {
  const controls = new Map()
  function get(id) {
    if (!controls.has(id)) controls.set(id, { setAttribute() {}, querySelector: get })
    return controls.get(id)
  }
  for (const [key, value] of Object.entries({
    document: { getElementById: get, addEventListener() {} },
    MutationObserver: class { observe() {} }
  })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original)
      else delete globalThis[key]
    })
  }
  const profile = get('color-profile'), slider = get('color-strength'), file = get('color-file')
  profile.value = 'auto'
  slider.value = '100'
  const calls = []
  colorSettings((...args) => calls.push(args))
  assert.deepEqual(calls.at(-1), ['auto', 1, null])
  profile.value = 'alpine'
  profile.onchange()
  slider.value = '0'
  slider.oninput()
  assert.deepEqual(calls.at(-1), ['alpine', 0, null])
  slider.value = '150'
  slider.oninput()
  file.files = [{ name: 'mist.CUBE', text: async () => identity }]
  await file.onchange()
  const applied = calls.at(-1)
  assert.deepEqual(applied, ['custom', 1.5, parseCube(identity)])
  file.files = [{ name: 'broken.cube', text: async () => 'invalid' }]
  await file.onchange()
  assert.ok(get('color-message').textContent)
  assert.equal(calls.at(-1), applied)
  assert.equal(profile.value, 'custom')
  get('color-reset').onclick()
  assert.deepEqual(calls.at(-1), ['auto', 1, null])
})
