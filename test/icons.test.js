import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('Rubcraft has a short launch name and dedicated browser and iPhone icons', () => {
  for (const [file, prefix] of [['index.html', '/'], ['film/index.html', '../']]) {
    const html = readFileSync(new URL('../' + file, import.meta.url), 'utf8')
    assert.match(html, /<title>Rubcraft<\/title>/)
    assert.match(html, /name="apple-mobile-web-app-title" content="Rubcraft"/)
    for (const [rel, name] of [['icon', 'favicon.svg'], ['icon', 'favicon-32.png'], ['apple-touch-icon', 'apple-touch-icon.png']]) {
      assert.ok(html.includes(`rel="${rel}" href="${prefix}${name}"`), file + ' · ' + name)
    }
  }
  for (const [file, size] of [['favicon-32.png', 32], ['apple-touch-icon.png', 180]]) {
    const png = readFileSync(new URL('../public/' + file, import.meta.url))
    assert.equal(png.toString('ascii', 1, 4), 'PNG')
    assert.equal(png.readUInt32BE(16), size)
    assert.equal(png.readUInt32BE(20), size)
  }
})
