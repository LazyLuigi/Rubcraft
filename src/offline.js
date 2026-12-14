import { setSavedTracks } from './soundtrack.js'

const byId = id => document.getElementById(id)

function installGuide() {
  const guide = byId('install-guide'), install = byId('install-app'), help = byId('install-help')
  const standalone = matchMedia('(display-mode: standalone)')
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  let prompt, installed = false
  function render() {
    guide.hidden = installed || standalone.matches || navigator.standalone === true ||
      window.frameElement?.id === 'rubcraft-view'
    byId('offline-title').textContent = guide.hidden ? 'Play offline' : 'Install & play offline'
    install.hidden = !prompt
    if (prompt) help.textContent = 'Select Install Rubcraft below and confirm.'
    else if (apple) help.textContent = 'In Safari, tap Share → Add to Home Screen. Enable Open as Web App if shown, then tap Add.'
    else if (/Android/.test(navigator.userAgent)) help.textContent = 'Open Chrome’s ⋮ menu, then choose Install app or Add to Home screen.'
    else if (/Macintosh.*Version\/.*Safari/.test(navigator.userAgent)) help.textContent = 'In Safari, choose Share → Add to Dock and click Add.'
    else help.textContent = 'In Chrome or Edge, choose the install icon in the address bar or Install app in the browser menu.'
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    prompt = event
    render()
  })
  window.addEventListener('appinstalled', () => { installed = true; render() })
  standalone.addEventListener('change', render)
  install.onclick = async () => {
    const current = prompt
    prompt = null
    if (current) await current.prompt().catch(() => {})
    render()
  }
  render()
}

// Show the shortcuts once per session, never during the cinematic flight.
function launchTip() {
  const tip = byId('launch-tip')
  if (byId('install-guide').hidden || !navigator.onLine) return
  try {
    if (sessionStorage.getItem('rubcraft:install-tip')) return
    sessionStorage.setItem('rubcraft:install-tip', '1')
  } catch { /* Storage is optional for the hint. */ }
  tip.hidden = false
  const timer = setTimeout(hide, 10000)
  function hide(e) {
    if (e && tip.contains(e.target)) return
    tip.hidden = true
    clearTimeout(timer)
    document.removeEventListener('pointerdown', hide, true)
    document.removeEventListener('keydown', hide, true)
  }
  byId('launch-install').onclick = e => {
    e.preventDefault()
    hide()
    byId('help').click()
    byId('open-offline').click()
  }
  byId('launch-close').onclick = () => hide()
  document.addEventListener('pointerdown', hide, true)
  document.addEventListener('keydown', hide, true)
}

function ask(worker, action) {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel()
    const timeout = setTimeout(() => {
      channel.port1.close()
      reject(new Error('Offline request timed out'))
    }, action === 'download' ? 180000 : 30000)
    channel.port1.onmessage = ({ data }) => {
      clearTimeout(timeout)
      channel.port1.close()
      if (data.error) reject(new Error(data.error))
      else resolve(data)
    }
    worker.postMessage({ type: 'rubcraft-offline', action }, [channel.port2])
  })
}

export function offline() {
  // Hosted single-file exports have no manifest and must leave their host alone.
  if (!document.querySelector('link[rel=manifest]') || !/^https?:$/.test(location.protocol)) return
  const dialog = byId('offline'), open = byId('open-offline')
  const game = byId('offline-game'), track = byId('offline-track')
  const music = byId('offline-music'), retry = byId('offline-retry')
  const tour = byId('offline-fpv'), error = byId('offline-error')
  let sw
  try { sw = navigator.serviceWorker } catch { /* Storage blocked by the browser. */ }
  let ready = false, downloaded = false, busy = false
  open.hidden = false
  installGuide()

  function render() {
    open.classList.toggle('ready', ready)
    game.textContent = ready ? 'Ready offline' : busy ? 'Preparing…' : 'Online only'
    game.classList.toggle('ready', ready)
    retry.hidden = ready || busy || !sw
    music.disabled = busy || !ready || (!navigator.onLine && !downloaded)
    music.textContent = downloaded ? 'Remove' : 'Download'
    track.textContent = downloaded ? 'Saved offline · 11.3 MB' : '2 tracks · 11.3 MB'
    tour.disabled = !navigator.onLine && !ready
  }

  async function sync(action = 'status') {
    if (busy) return
    busy = true
    error.hidden = true
    render()
    if (action === 'download') music.textContent = 'Saving…'
    try {
      if (!sw) throw new Error('Unsupported')
      const url = new URL('./sw.js', location.href).href
      let worker = sw.controller
      if (worker?.scriptURL !== url) {
        const registration = await sw.register(url, { scope: './', updateViaCache: 'none' })
        worker = registration.active || registration.installing || registration.waiting
        if (!worker) throw new Error('No worker')
        if (worker.state !== 'activated') {
          await new Promise((resolve, reject) => {
            worker.addEventListener('statechange', () => {
              if (worker.state === 'activated') resolve()
              if (worker.state === 'redundant') reject(new Error('Install failed'))
            })
          })
        }
      }
      const result = await ask(worker, action)
      ready = result.game
      downloaded = result.music
      setSavedTracks(downloaded)
      if (!ready) throw new Error('Incomplete cache')
    } catch {
      error.hidden = false
      if (action === 'download' || action === 'remove') {
        error.textContent = action === 'remove' ? 'Could not remove music. Try again.'
          : 'Download failed. Check your connection and free space, then try again.'
      } else {
        ready = false
        error.textContent = sw ? 'Connect to the internet and retry to prepare offline play.'
          : 'Offline play requires HTTPS and a browser with service worker support.'
      }
    } finally {
      busy = false
      render()
    }
  }

  open.onclick = () => { dialog.showModal(); sync() }
  dialog.onkeydown = e => e.stopPropagation()
  byId('offline-close').onclick = () => dialog.close()
  const copy = byId('copy-install')
  copy.onclick = async () => {
    const url = new URL('./?install', location.href).href
    try {
      await navigator.clipboard.writeText(url)
      copy.textContent = 'Link copied'
      setTimeout(() => { copy.textContent = 'Copy installation link' }, 2000)
    } catch {
      window.prompt('Copy the installation link', url)
    }
  }
  retry.onclick = () => sync('repair')
  music.onclick = () => sync(downloaded ? 'remove' : 'download')
  tour.onclick = () => {
    const url = new URL(location.href)
    url.searchParams.delete('play')
    url.searchParams.set('fpv', '1')
    location.replace(url)
  }
  sw?.addEventListener('controllerchange', () => sync())
  window.addEventListener('online', () => sync(ready ? 'status' : 'repair'))
  window.addEventListener('offline', () => { if (!busy) render() })
  // An installed update takes over future navigations without reloading a game.
  if (sw?.controller && navigator.onLine) {
    sw.getRegistration().then(registration => {
      if (registration?.scope === new URL('./', location.href).href) return registration.update()
    }).catch(() => {})
  }
  sync()
  // The installation link is usable even while the GPU is warming up.
  const url = new URL(location.href)
  if (url.searchParams.has('install') && !url.searchParams.has('fpv')) {
    url.searchParams.delete('install')
    history.replaceState(history.state, '', url)
    dialog.showModal()
    return () => { if (dialog.open) byId('help').click() }
  }
  return launchTip
}
