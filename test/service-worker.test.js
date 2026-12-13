import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const scope = 'https://example.org/Rubcraft/'
const source = readFileSync(new URL('../src/service-worker.js', import.meta.url), 'utf8')

// Exercise the actual worker with in-memory CacheStorage and no network.
function worker() {
  const handlers = {}, storage = new Map(), downloads = []
  const BUILD = {
    version: 'v2', audioVersion: 'songs',
    assets: { 'index.html': '', 'assets/game.js': '' },
    music: { 'music/summer.mp3': '', 'music/spring.mp3': '' }
  }
  const caches = {
    keys: () => [...storage.keys()],
    has: name => storage.has(name),
    delete: name => storage.delete(name),
    match: async (url, { cacheName }) => storage.get(cacheName)?.get(url)?.clone(),
    open(name) {
      if (!storage.has(name)) storage.set(name, new Map())
      const items = storage.get(name)
      return {
        keys: () => [...items.keys()].map(url => new Request(url)),
        addAll(requests) {
          for (const { url } of requests) {
            downloads.push(url)
            items.set(url, new Response(url.endsWith('.mp3') ? '0123456789' : url))
          }
        }
      }
    }
  }
  const self = {
    registration: { scope },
    addEventListener(type, fn) { handlers[type] = fn },
    skipWaiting() {}, clients: { claim() {} }
  }
  runInNewContext(source, {
    BUILD, self, caches, Request, Response, URL, fetch: async () => new Response('network')
  })
  function event(type, data) {
    let result
    const handle = response => { result = response }
    handlers[type]({ ...data, waitUntil: handle, respondWith: handle })
    return result
  }
  async function message(action) {
    let result
    await event('message', {
      data: { type: 'rubcraft-offline', action },
      ports: [{ postMessage: value => { result = value } }]
    })
    return result
  }
  function request(path, range, method = 'GET') {
    const headers = range ? { Range: range } : {}
    return event('fetch', { request: new Request(new URL(path, scope), { method, headers }) })
  }
  return { event, storage, downloads, message, request }
}

test('Game navigation keeps the FPV and WebGL queries and leaves other pages alone', async () => {
  const { event, downloads, request } = worker()
  await event('install')
  assert.deepEqual(downloads, [scope + 'index.html', scope + 'assets/game.js'])
  for (const path of ['', '?fpv&cruise=100', 'index.html?webgl', '?install']) {
    assert.equal(await (await request(path)).text(), scope + 'index.html')
  }
  assert.equal(await (await request('assets/game.js')).text(), scope + 'assets/game.js')
  for (const path of ['film/', 'film/valley.mp4', 'sw.js', '../', 'https://other.example/Rubcraft/']) {
    assert.equal(request(path), undefined)
  }
  assert.equal(request('', null, 'POST'), undefined)
})

test('Upgrades and music removal preserve the game, sibling caches and unchanged recordings', async () => {
  const { event, message, storage, request } = worker()
  const old = 'rubcraft:' + scope + ':game:v1'
  const other = 'rubcraft:https://example.org/Other/:game:v1'
  storage.set(old, new Map())
  storage.set(other, new Map())
  await event('install')
  assert.equal((await message('status')).music, false)
  assert.equal(await (await request('music/summer.mp3')).text(), 'network')
  assert.equal((await message('download')).music, true)
  await event('activate')
  assert.ok(!storage.has(old) && storage.has(other))
  assert.equal((await message('status')).music, true)
  assert.equal((await message('remove')).music, false)
  assert.equal((await message('status')).game, true)
  assert.ok(storage.has(other))
})

test('Saved audio supports Safari probes, seeks, suffixes and unsatisfiable ranges', async () => {
  const { message, request } = worker()
  await message('download')
  const track = 'music/summer.mp3'
  assert.equal(await (await request(track)).text(), '0123456789')
  const head = await request(track, null, 'HEAD')
  assert.equal(head.headers.get('Content-Length'), '10')
  assert.equal(await head.text(), '')
  for (const [range, bounds, body] of [
    ['0-1', '0-1', '01'], ['5-', '5-9', '56789'], ['-3', '7-9', '789'], ['8-50', '8-9', '89']
  ]) {
    const res = await request(track, 'bytes=' + range)
    assert.equal(res.status, 206)
    assert.equal(res.headers.get('Accept-Ranges'), 'bytes')
    assert.equal(res.headers.get('Content-Length'), String(body.length))
    assert.equal(res.headers.get('Content-Range'), 'bytes ' + bounds + '/10')
    assert.equal(await res.text(), body)
  }
  for (const range of ['10-', '5-3', '-0']) {
    const res = await request(track, 'bytes=' + range)
    assert.equal(res.status, 416)
    assert.equal(res.headers.get('Content-Range'), 'bytes */10')
  }
})
