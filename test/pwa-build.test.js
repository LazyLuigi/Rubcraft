import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildWorker } from '../scripts/pwa.mjs'

test('A Pages release hashes the final HTML and keeps downloaded music across game updates', async t => {
  const root = await mkdtemp(join(tmpdir(), 'rubcraft-release-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const write = (name, data) => writeFile(join(root, name), data)
  for (const dir of ['icons', 'assets', 'music', 'film']) await mkdir(join(root, dir))
  for (const file of ['index.html', 'manifest.webmanifest', 'apple-touch-icon.png',
    'favicon.svg', 'favicon-32.png', 'blossom.svg', 'assets/game.js', 'icons/launcher.png',
    'film/valley.mp4', 'music/a.mp3', 'music/b.mp3']) await write(file, file)
  async function release() {
    await buildWorker(root)
    const source = await readFile(join(root, 'sw.js'), 'utf8')
    return JSON.parse(source.split('\n')[0].slice('const BUILD = '.length))
  }
  const first = await release()
  const html = '<script src="./assets/game.js"></script>'
  await write('index.html', html)
  const pages = await release()
  assert.notEqual(pages.version, first.version)
  assert.equal(pages.audioVersion, first.audioVersion)
  assert.equal(pages.assets['index.html'], 'sha256-' + createHash('sha256').update(html).digest('base64'))
  assert.ok(pages.assets['assets/game.js'] && pages.assets['icons/launcher.png'])
  assert.ok(!Object.keys(pages.assets).some(path => /^(film|music)\//.test(path)))
  assert.deepEqual(Object.keys(pages.music), ['music/a.mp3', 'music/b.mp3'])
  await write('music/a.mp3', 'new recording')
  const remix = await release()
  assert.equal(remix.version, pages.version)
  assert.notEqual(remix.audioVersion, pages.audioVersion)
})
