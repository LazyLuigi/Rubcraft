import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const file = new URL('../public/manifest.webmanifest', import.meta.url)
const manifest = JSON.parse(readFileSync(file, 'utf8'))

test('Rubcraft launches at its own project path on both root and subdirectory hosts', () => {
  assert.equal(manifest.name, 'Rubcraft')
  assert.equal(manifest.short_name, 'Rubcraft')
  assert.equal(manifest.display, 'standalone')
  assert.equal(manifest.orientation, 'landscape')
  for (const root of ['https://example.org/', 'https://example.org/Rubcraft/']) {
    const url = new URL('manifest.webmanifest', root)
    const start = new URL(manifest.start_url, url)
    assert.equal(start.href, root)
    assert.equal(new URL(manifest.scope, url).href, root)
    // A relative id resolves against the origin, while an omitted id inherits start_url.
    const id = manifest.id === undefined ? start : new URL(manifest.id, start.origin)
    assert.equal(id.href, root)
    assert.ok(manifest.shortcuts.some(s => new URL(s.url, url).href === root + '?fpv'))
  }
})

test('Install and shortcut icons resolve to opaque PNGs at their advertised sizes', () => {
  for (const [size, purpose] of [[192, 'any'], [512, 'any'], [512, 'maskable']]) {
    assert.ok(manifest.icons.some(icon => icon.sizes === `${size}x${size}` && icon.purpose === purpose))
  }
  const icons = [...manifest.icons, ...manifest.shortcuts.flatMap(s => s.icons)]
  for (const icon of icons) {
    assert.equal(icon.type, 'image/png')
    const url = new URL(icon.src, file)
    assert.ok(url.href.startsWith(new URL('icons/', file).href))
    const bytes = readFileSync(url)
    assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a')
    assert.equal(icon.sizes, `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`)
    assert.equal(bytes[25], 2, 'Expected truecolour RGB without an alpha channel')
  }
})
