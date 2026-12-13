import './hud.css'

// The icons are drawn once, at 3× resolution, to keep facets sharp on Retina.
function sprite(draw, width = 64, height = 64) {
  const canvas = document.createElement('canvas')
  canvas.width = width * 3
  canvas.height = height * 3
  const ctx = canvas.getContext('2d')
  ctx.scale(3, 3)
  draw(ctx)
  return canvas
}

function path(c, fill, points, edge, weight = 1) {
  c.beginPath()
  c.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  if (fill) {
    c.closePath()
    c.fillStyle = fill
    c.fill()
  }
  if (edge) {
    c.lineWidth = weight
    c.strokeStyle = edge
    c.stroke()
  }
}

function frame(active) {
  const canvas = sprite(c => {
    const rim = (d, cut) => [
      d + cut,d, 68-d-cut,d, 68-d,d+cut, 68-d,65-d-cut,
      68-d-cut,65-d, d+cut,65-d, d,65-d-cut, d,d+cut,
    ]
    const metal = c.createLinearGradient(0, 0, 12, 65)
    const colors = active
      ? ['#fffed4', '#ffec9c', '#ffc64c', '#d08021', '#ffdf86', '#fff8d5']
      : ['#f2cd84', '#9c8258', '#51412d', '#302821', '#775c37', '#cba866']
    colors.forEach((v, i) => metal.addColorStop(i / (colors.length - 1), v))
    path(c, active ? '#171008d9' : '#100d09c4', rim(.7, 6), '#1c1007', 1.4)
    path(c, null, [...rim(2.1, 5), 7.1,2.1], metal, active ? 3.1 : 1.9)
    path(c, null, [...rim(3.8, 4), 7.8,3.8], active ? '#fffcca' : '#160f08', 1.2)
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(i & 1 ? 68 : 0, i & 2 ? 65 : 0)
      c.scale(i & 1 ? -1 : 1, i & 2 ? -1 : 1)
      path(c, active ? '#fffae3' : '#efd799', [1,8, 1,6, 6,1, 9,1, 4,7, 1,10])
      c.restore()
    }
  }, 68, 65)
  return 'url(' + canvas.toDataURL() + ')'
}

const moss = ['#7baa21', '#a8d52c', '#cae94e', '#92c025', '#66981c', '#86be29']
const earth = ['#8c5235', '#985d39', '#af7044', '#bc8861', '#714633', '#a8633d']
const stone = ['#aaa9aa', '#c5c6c8', '#d4d3d2', '#b9babc', '#bab8b5', '#9c9b9e']
const timber = ['#d09356', '#e3b274', '#daa164', '#efbe7b', '#e7aa65', '#ce925b']

function block(c, palette) {
  let seed = 746
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  // Each face maps an 8 × 8 tile to an isometric projection.
  const faces = [[22,10, 0,28, 10,18], [22,-10, 0,28, 32,28], [22,-10, 22,10, 10,18]]
  faces.forEach((matrix, side) => {
    const top = side === 2
    const wood = palette === timber
    c.save()
    c.transform(...matrix)
    c.scale(1/8, 1/8)
    for (let x = 0; x < 8; x++) {
      const green = palette === earth ? (top ? 8 : 1 + Math.floor(random() * 2.4)) : 0
      for (let y = 0; y < 8; y++) {
        const colors = y < green ? moss : palette
        c.fillStyle = colors[Math.floor(random() * colors.length)]
        c.fillRect(x, y, 1.06, 1.06)
        if (y === green && green) {
          c.fillStyle = '#351f1480'
          c.fillRect(x, y, 1, .6)
        }
      }
    }
    if (wood) {
      for (let j = 0; j < 8; j += 2) {
        c.fillStyle = '#482414'
        c.fillRect(0, j+1.6, 8, .4)
        c.fillStyle = '#fff6b8bf'
        c.fillRect(0, j, 8, .22)
        for (let i = 0; i < 6; i++) {
          c.fillStyle = i % 2 ? '#9a582b80' : '#ffe5ae90'
          c.fillRect(random() * 6, j + .3 + random(), 1 + random(), .17)
        }
      }
    }
    c.fillStyle = ['#341b102b', '#160f195c', '#fffbb623'][side]
    c.fillRect(0, 0, 8, 8)
    c.restore()
  })
  path(c, null, [10,18, 32,28, 54,18], '#fff0bb8c', .9)
  path(c, null, [32,28, 32,56], '#2b181557', 1)
  path(c, null, [10,18, 32,8, 54,18, 54,46, 32,56, 10,46, 10,18], '#160d0aba', 1)
}

function roof(c) {
  path(c, '#7f3322', [9,40, 35,13, 54,21, 54,43, 32,56, 9,46], '#271510')
  path(c, '#4e231b', [32,49, 54,21, 54,43, 32,56])
  for (let j = 0; j < 3; j++) {
    path(c, null, [9,41+j*2.7, 32,50+j*2.7, 54,37+j*2.7], '#301612', 1)
  }
  for (let row = 3; row >= 0; row--) {
    for (let col = 2; col >= 0; col--) {
      c.save()
      c.translate(8 + col * 8 + row * 5.6, 38 + col * 3.5 - row * 7.3)
      path(c, '#742617', [0,0, 7,-9, 15,-6, 15,-2, 8,7, 0,4], '#2b0d09', .9)
      path(c, (col + row) % 2 ? '#c7472c' : '#e55c34', [0,0, 7,-9, 15,-6, 8,4])
      path(c, '#9d3420', [6,2, 13,-7, 15,-6, 8,4])
      path(c, '#ff9261', [0,0, 7,-9, 9,-8, 2,1])
      path(c, null, [0,0, 8,3.7], '#ffa16d', 1)
      c.restore()
    }
  }
}

function sapling(c) {
  const limbs = [
    [23,52, 29,47, 31,30, 30,16, 34,16, 35,32, 34,47, 40,51, 35,52, 32,56, 30,52, 27,54],
    [32,44, 21,35, 18,36, 16,33, 23,32, 31,39, 43,30, 48,33, 44,33, 34,43],
    [32,33, 19,25, 16,19, 20,19, 22,23, 32,29, 42,20, 45,21, 35,33],
  ]
  for (const limb of limbs) path(c, '#aa5925', limb, '#3a210f', 1)
  path(c, null, [27,51, 31,48, 32,21], '#e9a855', 1.5)
  path(c, null, [20,34, 31,41, 44,31], '#d78236', 1.5)
  for (const [x, y, angle] of [[17,22,-1],[33,18,.2],[45,22,.5],[17,36,-2],[47,34,1]]) {
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    for (const a of [-1.6, 1.45, -.4]) {
      c.save()
      c.rotate(a)
      path(c, '#4da91b', [0,1,-4,-3,-4,-7,1,-11,4,-6,4,-2], '#203c0d', 1)
      path(c, '#1b711e', [0,1,1,-11,4,-6,4,-2])
      path(c, '#9fdd37', [-4,-3,-4,-7,1,-11,0,-6])
      path(c, '#dbf75e', [-4,-7,1,-11,0,-9,-3,-6])
      c.restore()
    }
    c.restore()
  }
}

function crystals(c) {
  for (const [x,y,a,s] of [[24,44,-.58,.74],[40,44,.53,.73],[32,53,0,1.15],[39,52,.84,.47],[25,52,-.96,.5]]) {
    c.save()
    c.translate(x,y)
    c.rotate(a)
    c.scale(s,s)
    path(c, '#187fd1', [0,0,-6,-5,-7,-31,0,-40,7,-31,6,-6], '#092a63', 1)
    path(c, '#0052af', [0,0,-6,-5,-7,-31,0,-27])
    path(c, '#21e3ff', [0,-27,-7,-31,0,-40,7,-31])
    path(c, '#ecffff', [-7,-31,0,-40,0,-27])
    path(c, '#71f4ff', [0,-27,7,-31,0,-12])
    path(c, '#063380', [0,0,0,-12,6,-6])
    path(c, '#07b9fa', [-6,-5,0,-27,0,-12])
    path(c, null, [-6,-15,-7,-31,0,-40,7,-31,6,-9], '#aff6ff', .9)
    path(c, null, [0,-4,0,-27,-7,-31], '#ffffffdf', .9)
    c.restore()
  }
}

function lantern(c) {
  const halo = c.createRadialGradient(32,37,2,32,37,26)
  halo.addColorStop(0, '#ffde5c')
  halo.addColorStop(1, '#ff7d0000')
  c.fillStyle = halo
  c.fillRect(2, 7, 60, 56)
  const ring = [32,21,27,17,27,11,32,8,37,11,37,17,32,21]
  path(c, null, ring, '#131223', 3)
  path(c, null, ring, '#9897aa', 1)
  path(c, '#343037', [16,45, 32,37, 48,45, 48,49, 32,57, 16,49], '#120e0c', 1)
  path(c, null, [16,47, 32,55, 48,47], '#d19752', 1.3)
  for (const side of [-1,1]) {
    c.save()
    c.translate(32,32)
    c.scale(side,1)
    const light = c.createRadialGradient(6,7,1,6,7,12)
    light.addColorStop(0, side > 0 ? '#ffe870' : '#ffffde')
    light.addColorStop(.4,'#ffb110')
    light.addColorStop(1,'#a23809')
    path(c, light, [0,0, 14,-7, 14,13, 0,20], '#1a1312', 2)
    path(c, null, [2,17, 2,1, 12,-4], '#ffbb42', 1)
    path(c, null, [14,12, 14,-5], '#99683f', 1)
    path(c, null, [10,2, 10,7], '#fffad8b3', 1.6)
    c.restore()
  }
  path(c, '#393643', [15,25, 27,17, 37,17, 49,25, 49,28, 32,36, 15,28], '#130f12')
  path(c, '#19151b', [32,33, 37,17, 49,25, 49,28, 32,36])
  path(c, '#696879', [15,25, 27,17, 32,21, 32,33])
  path(c, '#443840', [20,25, 30,20, 32,30])
  path(c, null, [15,25, 32,33, 49,25], '#c1915b', 1.2)
  path(c, '#161520', [26,16, 32,13, 38,16, 38,20, 32,23, 26,20])
  path(c, null, [26,16, 32,19, 38,16], '#a4a7b3', 1)
}

const items = [
  ['Grass Block', c => block(c, earth)],
  ['Wood Planks', c => block(c, timber)],
  ['Stone', c => block(c, stone)],
  ['Roof Tiles', roof],
  ['Sapling', sapling],
  ['Crystal', crystals],
  ['Lantern', lantern],
]

export function createHUD(onSelect) {
  const root = document.createElement('div')
  root.className = 'rub-hud'
  root.style.setProperty('--rub-frame', frame(false))
  root.style.setProperty('--rub-gold-frame', frame(true))
  root.innerHTML = `
    <svg class="rub-hud-reticle" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M7 1H9V7H15V9H9V15H7V9H1V7H7Z" stroke="#181812" fill="#fffdf3"/>
    </svg>
    <div class="rub-hud-bar" role="group" aria-label="Inventory">
      <div class="rub-hud-name" aria-live="polite"></div>
    </div>`
  const bar = root.querySelector('.rub-hud-bar')
  const label = bar.querySelector('.rub-hud-name')
  const reticle = root.querySelector('.rub-hud-reticle')
  const slots = items.map(([name, draw], i) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'rub-hud-slot'
    button.setAttribute('aria-label', name)
    button.setAttribute('aria-keyshortcuts', i + 1)
    button.append(sprite(draw))
    button.onpointerdown = button.onmousedown = e => {
      e.stopPropagation()
      if (e.type === 'mousedown') e.preventDefault()
    }
    button.onclick = e => {
      e.stopPropagation()
      onSelect(i)
    }
    bar.append(button)
    return button
  })
  document.body.append(root)

  let fade
  function select(index, silent = false) {
    slots.forEach((el, i) => el.setAttribute('aria-pressed', i === index))
    fade?.cancel()
    if (silent) return
    label.textContent = items[index][0]
    fade = label.animate([
      { opacity: 0, transform: 'translateY(4px)' },
      { opacity: 1, transform: 'none', offset: .1 },
      { opacity: 1, offset: .72 },
      { opacity: 0 },
    ], 1350)
  }
  select(0, true)
  return {
    select,
    target(active) { reticle.classList.toggle('is-active', active) },
    show(visible) { root.hidden = !visible },
  }
}
