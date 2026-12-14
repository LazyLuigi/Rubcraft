// Only the installed touch app owns screen orientation. A normal tab, an
// embedded game and the portable HTML exports keep their original viewport.
export function mountLandscape(host = window) {
  const { document, navigator, screen } = host
  if (host.top !== host || !document.querySelector('link[rel=manifest]')) return false
  if (!navigator.standalone && !host.matchMedia('(display-mode: standalone)').matches) return false
  if (!navigator.maxTouchPoints && !host.matchMedia('(pointer: coarse)').matches) return false

  async function lock() {
    if (document.hidden) return
    try { await screen.orientation?.lock?.('landscape') }
    catch { /* The landscape viewport also works without native rotation. */ }
  }
  lock()
  document.addEventListener('visibilitychange', lock)

  // Give the game a real landscape viewport even with portrait lock on.
  // The browser maps pointer coordinates, media queries and dialogs into it.
  // Only the child starts Three.js. Resizing never recreates its scene.
  const view = document.createElement('iframe')
  view.id = 'rubcraft-view'
  view.title = 'Rubcraft'
  view.allowFullscreen = true
  const url = new URL(host.location.href)
  url.searchParams.set('viewport', 'landscape')
  view.src = url.href

  // A subframe doesn't inherit the device cutouts from the host viewport.
  function insets() {
    const root = view.contentDocument?.documentElement
    if (!root) return
    const style = host.getComputedStyle(view)
    for (const edge of ['left', 'right', 'top', 'bottom']) {
      root.style.setProperty('--pwa-' + edge, style.getPropertyValue('--safe-' + edge))
    }
  }
  view.addEventListener('load', insets)
  host.addEventListener('resize', insets)
  document.body.replaceChildren(view)
  return true
}
