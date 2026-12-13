// A .cube file orders samples by red, then green, then blue. The shader
// accepts this same order at 32³, with one opaque RGBA texel per sample.
const side = 32
const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i
const clamp = x => Math.max(0, Math.min(1, x))
const mix = (a, b, t) => a * (1 - t) + b * t

function numbers(fields, count) {
  if (fields.length !== count || fields.some(s => !decimal.test(s) || !Number.isFinite(Number(s)))) {
    throw new Error('The LUT contains an invalid color or header value.')
  }
  return fields.map(Number)
}

export function parseCube(text) {
  let size, data, low, high, cursor = 0
  for (const [line] of text.matchAll(/[^\r\n]+/g)) {
    const row = line.split('#', 1)[0].trim()
    if (!row) continue
    const fields = row.split(/\s+/)
    const key = fields[0].toUpperCase()
    if (key === 'TITLE') continue
    if (key.startsWith('LUT_1D')) throw new Error('Choose a 3D LUT without a 1D table.')
    if (key === 'LUT_3D_SIZE') {
      if (data) throw new Error('Choose a file with a single 3D LUT.')
      size = Number(fields[1])
      if (fields.length !== 2 || !/^\d+$/.test(fields[1]) || size < 2 || size > 65) {
        throw new Error('Choose a 3D LUT with a grid size from 2 to 65.')
      }
      data = new Float64Array(3 * size ** 3)
      continue
    }
    if (key === 'DOMAIN_MIN' || key === 'DOMAIN_MAX' || key === 'LUT_3D_INPUT_RANGE') {
      if (cursor || (low && key !== 'DOMAIN_MAX') || (high && key !== 'DOMAIN_MIN')) {
        throw new Error('The LUT has conflicting input ranges.')
      }
      if (key === 'DOMAIN_MIN') low = numbers(fields.slice(1), 3)
      else if (key === 'DOMAIN_MAX') high = numbers(fields.slice(1), 3)
      else {
        const [min, max] = numbers(fields.slice(1), 2)
        low = [min, min, min]
        high = [max, max, max]
      }
      continue
    }
    if (!data) throw new Error('Choose a .cube file with a LUT_3D_SIZE header.')
    if (cursor >= data.length) throw new Error('The LUT contains too many colors for its grid size.')
    data.set(numbers(fields, 3), cursor)
    cursor += 3
  }
  if (!data || cursor !== data.length) throw new Error('The 3D LUT is missing colors. Choose a complete .cube file.')
  low ??= [0, 0, 0]
  high ??= [1, 1, 1]

  // Precompute the lower neighbor and interpolation weight on each axis.
  // Both the input coordinates and the color samples are in sRGB.
  const row = 3 * size, plane = row * size
  const axes = low.map((min, channel) => {
    const range = high[channel] - min
    if (!Number.isFinite(range) || range <= 0) throw new Error('The LUT has an invalid input range.')
    return Array.from({ length: side }, (_, i) => {
      const position = clamp((i / (side - 1) - min) / range) * (size - 1)
      const base = Math.min(size - 2, Math.floor(position))
      return [base * 3 * size ** channel, position - base]
    })
  })
  const result = new Uint8Array(4 * side ** 3)
  let out = 0
  for (const [b, z] of axes[2]) for (const [g, y] of axes[1]) for (const [r, x] of axes[0]) {
    for (let channel = 0; channel < 3; channel++) {
      const i = b + g + r + channel, j = i + plane
      const front = mix(mix(data[i], data[i+3], x), mix(data[i+row], data[i+row+3], x), y)
      const back = mix(mix(data[j], data[j+3], x), mix(data[j+row], data[j+row+3], x), y)
      result[out++] = Math.round(255 * clamp(mix(front, back, z)))
    }
    result[out++] = 255
  }
  return result
}

export function colorSettings(change) {
  const get = id => document.getElementById(id)
  const pause = get('pause'), panel = pause.querySelector('.panel')
  const open = get('open-color'), preview = get('color-settings')
  const profile = get('color-profile'), custom = profile.querySelector('[value="custom"]')
  const slider = get('color-strength'), percent = get('color-percent')
  const file = get('color-file'), message = get('color-message')
  let lut = null, request = 0

  function apply() {
    const value = Number(slider.value)
    percent.value = value ? value + '%' : 'Original · 0%'
    slider.setAttribute('aria-valuetext', percent.value)
    change(profile.value, value / 100, profile.value === 'custom' ? lut : null)
  }
  function show(visible) {
    request++
    message.textContent = ''
    pause.classList.toggle('color-preview', visible)
    panel.hidden = visible
    preview.hidden = !visible
    open.setAttribute('aria-expanded', visible)
    if (!pause.hidden && !pause.inert) (visible ? profile : open).focus()
  }
  open.onclick = () => show(true)
  get('color-done').onclick = () => show(false)
  document.addEventListener('keydown', event => {
    if (preview.hidden || pause.hidden || pause.inert || event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    show(false)
  }, true)
  // The player's existing shortcuts can resume the game or open a journal
  // from any pause control. Restore the regular pause panel in either case.
  new MutationObserver(() => {
    if (!preview.hidden && (pause.hidden || pause.inert)) show(false)
  }).observe(pause, { attributeFilter: ['hidden', 'inert'] })

  slider.oninput = apply
  profile.onchange = () => {
    request++
    message.textContent = ''
    apply()
  }
  get('color-reset').onclick = () => {
    profile.value = 'auto'
    slider.value = '100'
    profile.onchange()
  }
  get('color-import').onclick = () => file.click()
  file.onchange = async () => {
    const selected = file.files[0]
    file.value = ''
    if (!selected) return
    const id = ++request
    if (!/\.cube$/i.test(selected.name)) {
      message.textContent = 'Choose a .cube file containing a 3D LUT.'
      return
    }
    message.textContent = 'Loading LUT…'
    let data
    try {
      const text = await selected.text()
      if (request !== id) return
      data = parseCube(text)
    } catch (error) {
      if (request === id) message.textContent = error.message || 'This .cube file could not be read.'
      return
    }
    lut = data
    custom.disabled = custom.hidden = false
    custom.textContent = selected.name
    profile.value = 'custom'
    message.textContent = ''
    apply()
  }
  apply()
}
