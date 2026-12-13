// Each thumb keeps its own capture. Releasing the camera or jump button must
// never cancel a block edit or a second finger's movement.
export function hold(element, start, end, drag) {
  let id = null
  function reset() {
    if (id === null) return
    const previous = id
    id = null
    if (element.hasPointerCapture(previous)) element.releasePointerCapture(previous)
    end()
  }
  element.onpointerdown = e => {
    if (id !== null) return
    element.setPointerCapture(e.pointerId)
    id = e.pointerId
    start(e)
  }
  if (drag) element.onpointermove = e => {
    if (e.pointerId === id) drag(e)
  }
  element.onpointerup = element.onpointercancel = element.onlostpointercapture = e => {
    if (e.pointerId === id) reset()
  }
  return reset
}

export function stickInput(dx, dy, radius) {
  const d = Math.hypot(dx, dy)
  const dead = 5
  if (d <= dead) return { x: 0, y: 0, sprint: false }
  const scale = Math.min(1, (d - dead) / (radius * .82 - dead)) / d
  return { x: dx * scale, y: dy * scale, sprint: d > radius * 1.05 }
}

export function touchControls({ start, jump, act, toggleFly, toggleUI, toast }) {
  const get = id => document.getElementById(id)
  const root = get('touch'), move = get('move'), stick = get('stick')
  const blocks = get('blocks'), flight = get('flight'), swap = get('hand')
  const state = { x: 0, y: 0, sprint: false, up: false, down: false, action: null, build: true }
  root.querySelector('.touch-tools').append(get('help'))

  let x, y, radius
  const stopMove = hold(move, e => {
    start()
    const rect = move.getBoundingClientRect()
    radius = stick.offsetWidth / 2
    x = e.clientX
    y = e.clientY
    // Keep the ring on screen, even for a gesture starting at the edge.
    stick.style.left = Math.max(radius, Math.min(rect.width - radius, x - rect.left)) + 'px'
    stick.style.top = Math.max(radius, Math.min(rect.height - radius, y - rect.top)) + 'px'
  }, () => {
    state.x = state.y = 0
    state.sprint = false
    stick.style.left = stick.style.top = stick.firstElementChild.style.transform = ''
    stick.classList.remove('sprint')
  }, e => {
    const next = stickInput(e.clientX - x, e.clientY - y, radius)
    if (next.sprint && !state.sprint) toast('Sprint')
    Object.assign(state, next)
    stick.classList.toggle('sprint', state.sprint)
    stick.firstElementChild.style.transform = `translate(${state.x * radius * .56}px, ${state.y * radius * .56}px)`
  })

  function button(id, press, release) {
    const el = get(id)
    return hold(el, () => {
      start()
      el.classList.add('pressed')
      press()
    }, () => {
      el.classList.remove('pressed')
      release()
    })
  }
  const stopJump = button('jump', () => { state.up = true; jump() }, () => { state.up = false })
  const stopLower = button('lower', () => { state.down = true }, () => { state.down = false })
  function edit(id, action) {
    return button(id, () => {
      state.action = action
      act(action)
    }, () => {
      if (state.action === action) state.action = null
    })
  }
  const stopMine = edit('mine', 0), stopPlace = edit('place', 2)
  function reset() {
    stopMove()
    stopJump()
    stopLower()
    stopMine()
    stopPlace()
  }

  blocks.onclick = () => {
    start()
    stopMine()
    stopPlace()
    state.build = !state.build
    blocks.setAttribute('aria-pressed', state.build)
    document.body.classList.toggle('exploring', !state.build)
    toast(state.build ? 'Build' : 'Explore')
  }
  flight.onclick = () => { start(); toggleFly() }
  swap.onclick = () => {
    reset()
    swap.setAttribute('aria-pressed', root.classList.toggle('flip'))
  }
  get('photo').onclick = toggleUI
  function setFlight(enabled) {
    stopLower()
    stopJump()
    flight.setAttribute('aria-pressed', enabled)
    get('jump').setAttribute('aria-label', enabled ? 'Ascend' : 'Jump')
  }
  window.addEventListener('resize', reset)
  return { state, reset, setFlight }
}
