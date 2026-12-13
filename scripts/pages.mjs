// Bundle the site under any project prefix without changing the dev server
// or the standalone, offline builds. Run after npm run build.
import { readFile, writeFile, cp, mkdir } from 'node:fs/promises'
import { chapters } from '../src/flight.js'
import { buildWorker } from './pwa.mjs'

const site = 'dist/pages'
const film = site + '/film'
await mkdir(film, { recursive: true })
for (const name of ['assets', 'music', 'icons', 'manifest.webmanifest', 'blossom.svg',
  'favicon.svg', 'favicon-32.png', 'apple-touch-icon.png', 'THIRD_PARTY_NOTICES.txt']) {
  await cp('dist/' + name, site + '/' + name, { recursive: true })
}

const html = await readFile('dist/index.html', 'utf8')
const script = html.match(/src="\/(assets\/[^"]+\.js)"/)?.[1]
if (!script) throw new Error('Cannot locate Vite entry point')
const js = await readFile(site + '/' + script, 'utf8')
if (!js.includes('/music/')) throw new Error('Cannot locate the soundtrack')
await writeFile(site + '/' + script, js.replaceAll('/music/', './music/'))
await writeFile(site + '/index.html', html
  .replace(/(src|href)="\/(?!\/)/g, '$1="./')
  .replace('</head>', '<meta property="og:image" content="https://lazyluigi.github.io/Rubcraft/film/cover.jpg">\n  </head>'))

await buildWorker(site)

const views = ['valley','pagoda','lighthouse','palace','aqueduct','ember-gate','portal','falls']
if (views.length !== chapters.length) throw new Error('Check the film chapter thumbnails')
const cues = chapters.map(({start, name}, i) => ({start, name, image: views[i] + '.webp'}))
await writeFile(film + '/chapters.js', 'export default ' + JSON.stringify(cues, null, 2) + '\n')
await cp('film/index.html', film + '/index.html')
for (const name of ['rubcraft.svg','cover.jpg', ...cues.map(c => c.image)]) {
  await cp('media/' + name, film + '/' + name)
}
