// scripts/pwa.mjs prepends BUILD with the exact files and digests for this release.
const scope = self.registration.scope
const prefix = 'rubcraft:' + scope
const shellPrefix = prefix + ':game:'
const gameCache = shellPrefix + BUILD.version
const musicCache = prefix + ':music:' + BUILD.audioVersion
const absolute = path => new URL(path, scope).href
const entry = absolute('index.html')
const assets = new Set(Object.keys(BUILD.assets).map(absolute))
const tracks = new Set(Object.keys(BUILD.music).map(absolute))

async function save(name, files) {
  const cache = await caches.open(name)
  // addAll commits atomically. Reject stale CDN files and incomplete audio.
  await cache.addAll(Object.entries(files).map(([path, integrity]) =>
    new Request(absolute(path), { cache: 'no-cache', integrity })))
}

self.addEventListener('install', event => {
  event.waitUntil(save(gameCache, BUILD.assets).then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // GitHub Pages shares an origin with other projects. Only retire our
    // own superseded files, never the player's edits or a sibling app.
    for (const name of await caches.keys()) {
      if (name.startsWith(shellPrefix) && name !== gameCache) await caches.delete(name)
      if (name.startsWith(prefix + ':music:') && name !== musicCache) await caches.delete(name)
    }
    await self.clients.claim()
  })())
})

async function complete(name, urls) {
  if (!await caches.has(name)) return false
  const files = await (await caches.open(name)).keys()
  const keys = new Set(files.map(r => r.url))
  return [...urls].every(url => keys.has(url))
}

let downloading
self.addEventListener('message', event => {
  const port = event.ports[0]
  if (!port || event.data?.type !== 'rubcraft-offline') return
  const action = event.data.action
  event.waitUntil((async () => {
    try {
      if (action === 'download') {
        downloading ??= save(musicCache, BUILD.music).finally(() => { downloading = null })
        await downloading
      } else if (action === 'remove') {
        await downloading
        await caches.delete(musicCache)
      } else if (action === 'repair') {
        await save(gameCache, BUILD.assets)
      }
      const game = await complete(gameCache, assets)
      const music = await complete(musicCache, tracks)
      port.postMessage({ game, music })
    } catch (error) {
      port.postMessage({ error: error.name })
    }
  })())
})

// Safari probes the first two bytes and later seeks inside a recording.
// Slice the compressed file instead of decoding minutes of PCM into memory.
async function recording(response, request) {
  const range = request.headers.get('Range')
  if (!range && request.method !== 'HEAD') return response
  const blob = await response.blob()
  const size = blob.size
  const headers = { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes' }
  if (request.method === 'HEAD') {
    return new Response(null, { headers: { ...headers, 'Content-Length': String(size) } })
  }
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range.trim())
  // Ignore unsupported (e.g. multipart) ranges and return the full file.
  if (!match || (!match[1] && !match[2])) return new Response(blob, { headers })
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]))
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1
  if (start > end || start >= size) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } })
  }
  headers['Content-Length'] = String(end - start + 1)
  headers['Content-Range'] = `bytes ${start}-${end}/${size}`
  return new Response(blob.slice(start, end + 1), { status: 206, headers })
}

async function fromCache(name, url, request) {
  const response = await caches.match(url, { cacheName: name }).catch(() => undefined)
  if (!response) return fetch(request)
  return name === musicCache ? recording(response, request) : response
}

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET' && request.method !== 'HEAD') return
  const url = new URL(request.url)
  url.search = ''
  url.hash = ''
  if (tracks.has(url.href)) {
    event.respondWith(fromCache(musicCache, url.href, request))
    return
  }
  if (request.method !== 'GET') return
  // Only game URLs share the HTML. The film and unrelated requests pass through.
  const key = url.href === scope ? entry : url.href
  if (assets.has(key)) event.respondWith(fromCache(gameCache, key, request))
})
