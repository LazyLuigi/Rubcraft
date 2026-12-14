import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mountLandscape } from '../src/landscape.js'

function device() {
  const events = {}, locks = [], styles = {}
  const view = {
    addEventListener(name, fn) { events[name] = fn },
    contentDocument: { documentElement: { style: {
      setProperty(key, value) { styles[key] = value }
    } } }
  }
  const host = {
    navigator: { standalone: true, maxTouchPoints: 5 },
    location: { href: 'https://example.org/Rubcraft/?fpv&webgl' },
    matchMedia: () => ({ matches: false }),
    screen: { orientation: { async lock(value) { locks.push(value); throw Error('Unsupported') } } },
    addEventListener: view.addEventListener,
    getComputedStyle: () => ({ getPropertyValue: key => key === '--safe-left' ? '47px' : '0px' }),
    document: {
      querySelector: () => ({}),
      createElement: tag => { assert.equal(tag, 'iframe'); return view },
      body: { replaceChildren(child) { host.child = child } },
      addEventListener: view.addEventListener
    }
  }
  host.top = host
  return { host, view, events, locks, styles }
}

test('Browser tabs, desktop, subframes and portable exports keep their own orientation', () => {
  for (const change of [
    host => { host.navigator.standalone = false },
    host => { host.navigator.maxTouchPoints = 0 },
    host => { host.top = {} },
    host => { host.document.querySelector = () => null }
  ]) {
    const { host, locks } = device()
    change(host)
    assert.equal(mountLandscape(host), false)
    assert.equal(host.child, undefined)
    assert.deepEqual(locks, [])
  }
})

test('Installed touch apps preserve the flight and game viewport when native locking fails', () => {
  const { host, view, events, locks, styles } = device()
  assert.ok(mountLandscape(host))
  assert.equal(host.child, view)
  const url = new URL(view.src)
  assert.equal(url.pathname, '/Rubcraft/')
  assert.ok(url.searchParams.has('fpv') && url.searchParams.has('webgl'))
  events.load()
  assert.equal(styles['--pwa-left'], '47px')
  host.document.hidden = true
  events.visibilitychange()
  assert.deepEqual(locks, ['landscape'])
  host.document.hidden = false
  events.visibilitychange()
  events.resize()
  assert.deepEqual(locks, ['landscape', 'landscape'])
  assert.equal(host.child, view)
})

test('The standalone display mode also works without a Screen Orientation API', () => {
  const { host, view } = device()
  delete host.navigator.standalone
  delete host.screen.orientation
  host.matchMedia = query => ({ matches: query === '(display-mode: standalone)' })
  assert.ok(mountLandscape(host))
  assert.equal(host.child, view)
})
