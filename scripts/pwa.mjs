// Finalize each distribution *after* rewriting its URLs. The release key
// covers the HTML, hashed Vite assets, icons, manifest and worker logic.
import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const hash = data => createHash('sha256').update(data).digest('base64')

export async function buildWorker(root) {
  const worker = await readFile(new URL('../src/service-worker.js', import.meta.url), 'utf8')
  const shell = ['index.html', 'manifest.webmanifest', 'apple-touch-icon.png',
    'favicon.svg', 'favicon-32.png', 'blossom.svg']
  for (const dir of ['assets', 'icons']) {
    for (const file of (await readdir(join(root, dir))).sort()) shell.push(dir + '/' + file)
  }
  const tracks = (await readdir(join(root, 'music'))).filter(f => f.endsWith('.mp3')).sort()
  if (tracks.length !== 2) throw Error('Expected both Rubcraft recordings')
  async function files(paths) {
    const entries = {}
    for (const path of paths) {
      entries[path] = 'sha256-' + hash(await readFile(join(root, path)))
    }
    return entries
  }
  const assets = await files(shell)
  const music = await files(tracks.map(f => 'music/' + f))
  const version = hash(worker + JSON.stringify(assets)).slice(0, 16)
  const audioVersion = hash(JSON.stringify(music)).slice(0, 16)
  const config = JSON.stringify({ version, audioVersion, assets, music })
  await writeFile(join(root, 'sw.js'), 'const BUILD = ' + config + '\n' + worker)
}
