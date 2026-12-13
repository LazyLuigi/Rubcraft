import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { species, habitats } from '../src/fauna.js'
import { portrait } from '../src/postcards.js'
import { cell, elevation, top } from '../src/terrain.js'
import { region } from '../src/atlas.js'
import { chapters, designs } from '../src/sites.js'

test('The field guide lists 50 distinct animals, each in exactly one habitat', () => {
  assert.equal(species.length, 50)
  const ids = species.map((_, i) => i)
  assert.deepEqual(species.map(animal => animal.id), ids)
  const names = species.map(animal => animal.name.trim().toLowerCase())
  assert.ok(names.every(Boolean))
  assert.equal(new Set(names).size, species.length)
  assert.deepEqual(new Set(species.map(a => a.mode)), new Set(['walk', 'swim', 'fish', 'fly', 'hover']))
  assert.equal(new Set(habitats.map(([title]) => title)).size, habitats.length)
  assert.ok(habitats.every(([title, entries]) => title.trim() && entries.length))
  assert.deepEqual(habitats.flatMap(([, entries]) => entries).sort((a, b) => a - b), ids)
})

test('Aquatic residents start in water and walkers start on dry ground', () => {
  for (const { name, mode, x, z } of species) {
    assert.ok(Number.isFinite(x) && Number.isFinite(z), name)
    const height = top(elevation(cell(x), cell(z)))
    if (mode === 'swim' || mode === 'fish') assert.ok(height < 0, name)
    if (mode === 'walk') assert.ok(height > 0, name)
  }
})

function pose(animal, time, phase, move) {
  const parts = []
  function box(x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0) {
    const geometry = [x, y, z, w, h, d, rx, ry, rz]
    assert.ok(geometry.every(Number.isFinite), animal.name)
    assert.ok(w > 0 && h > 0 && d > 0, animal.name)
    assert.ok(Number.isInteger(color) && color >= 0 && color <= 0xffffff, animal.name)
    parts.push(geometry)
  }
  animal.draw({ time, phase, move, box })
  assert.ok(parts.length > 1, animal.name)
  return JSON.stringify(parts)
}

test('All animal models have finite bounds and animate their geometry in motion', () => {
  for (const animal of species) {
    const { name, low, high, width, length, size } = animal
    assert.ok([low, high, width, length, size].every(Number.isFinite), name)
    assert.ok(high > low && width > 0 && length > 0 && size > 0, name)
    pose(animal, 0, 0, 0)
    pose(animal, 0.3, 0.6, 0.4)
    const moving = [0, 0.17, 0.49, 1.15, 2.4].map(t => pose(animal, t, t * 5, 1))
    assert.ok(new Set(moving).size >= 3, name)
  }
})

test('Every field guide card renders a distinct, nonempty animal portrait', t => {
  // Leave the background transparent. Only the real software rasterizer writes
  // pixels, so swapping scenery or card numbers cannot disguise duplicate models.
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const gradient = () => ({ addColorStop() {} })
  function createElement() {
    const canvas = { setAttribute() {}, getContext: () => ({
      createLinearGradient: gradient, createRadialGradient: gradient, fillRect() {},
      getImageData: (_, __, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData({ data }) { canvas.pixels = data }
    }) }
    return canvas
  }
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement } })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'document', original)
    else delete globalThis.document
  })

  const seen = new Map()
  for (const [group, [, ids]] of habitats.entries()) for (const id of ids) {
    const animal = species[id]
    const { pixels } = portrait(animal, group)
    assert.ok(pixels.some(value => value !== 0), animal.name)
    const digest = createHash('sha256').update(pixels).digest('hex')
    assert.ok(!seen.has(digest), animal.name + ' duplicates ' + seen.get(digest))
    seen.set(digest, animal.name)
  }
  assert.equal(seen.size, species.length)
})

test('The game, compass, travel journal and atlas use US English', () => {
  const source = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
  const html = source('index.html')
  const home = region(0, 12, 1.9)
  assert.equal(home, 'Cherry Blossom Valley')
  assert.match(html, /<html\b[^>]*\blang=["']en-US["']/i)
  assert.equal(html.match(/<title\b[^>]*>([^<]*)<\/title>/i)?.[1].trim(), 'Rubcraft · ' + home)
  assert.match(html, /\bResume\b/i)
  assert.match(html, /\bTravel Journal\b/i)
  assert.match(html, /aria-label=["']Compass["']/i)
  assert.match(html, /<text\b[^>]*>\s*W\s*<\/text>/)
  assert.match(source('src/hud.js'), /\bInventory\b/)
  assert.match(source('src/player.js'), /\bFast Flight\b/i)
  assert.match(source('src/journal.js'), /\b(?:Travel to|Visit|Go to)\b/i)
  assert.deepEqual(new Set(chapters.map(([title]) => title)),
    new Set(['Hamlets', 'Marshes', 'Sky Islands', 'Desert', 'Volcano', 'Canyons']))
  for (const { name } of designs) assert.doesNotMatch(name, /\b(?:des|du|aux|au|la|les)\b/i)
})

test('Wildlife travels with the player and reuses the same animated buffers',async()=>{
  const { Scene }=await import('three/webgpu')
  const { terrain }=await import('../src/terrain.js')
  const { wildlife }=await import('../src/wildlife.js')
  const scene=new Scene(),world=terrain(scene),animals=wildlife(scene,world)
  const batch=scene.getObjectByName('Wildlife'),matrices=batch.instanceMatrix
  let time=0
  for(const id of [25,0,14,18,29,39,42,49]){
    const view=animals.visit(id,16/9)
    assert.equal(view.site.name,species[id].name)
    assert.ok([view.x,view.y,view.z,view.target].every(Number.isFinite))
    animals.update(time+=.1,{position:view})
    assert.equal(batch.instanceMatrix,matrices)
    assert.ok(batch.count>0&&batch.count<matrices.count)
    const start=matrices.array.slice(0,batch.count*16)
    assert.ok(start.every(Number.isFinite))
    animals.update(time+=.1,{position:view})
    assert.notDeepEqual(matrices.array.subarray(0,start.length),start)
  }
  for(const [x,z] of [[4200,3000],[-2600,-7300],[0,12]]){
    world.stream(x,z,true)
    animals.update(time+=1,{position:{x,z}})
    assert.ok(batch.visible&&batch.count>0)
    assert.equal(scene.children.filter(o=>o.name==='Wildlife').length,1)
  }
})

test('A pose seen only in the lake retains its full transform after culling',async()=>{
  const { Scene, PerspectiveCamera, Vector3 }=await import('three/webgpu')
  const { terrain }=await import('../src/terrain.js')
  const { wildlife }=await import('../src/wildlife.js')
  const scene=new Scene(),animals=wildlife(scene,terrain(scene))
  const camera=new PerspectiveCamera(8,16/9,.05,480)
  camera.position.set(0,3.55,12)
  const batch=scene.getObjectByName('Wildlife'),matrices=batch.instanceMatrix.array
  // Find an elevated animal in the uncropped view. Aim narrowly at its
  // mirror image and keep simulation time fixed to compare the same pose.
  animals.update(0,{position:camera.position})
  const point=new Vector3()
  let reference
  for(let i=0;i<batch.count;i++){
    point.fromArray(matrices,16*i+12)
    if(point.y>8&&point.distanceTo(camera.position)<38){
      reference=matrices.slice(16*i,16*i+16)
      break
    }
  }
  assert.ok(reference)
  camera.lookAt(point.x,-point.y,point.z)
  animals.update(0,camera)
  assert.ok(Math.abs(point.clone().project(camera).y)>1)
  for(let i=0;i<batch.count;i++){
    if(point.equals(new Vector3().fromArray(matrices,16*i+12))){
      assert.deepEqual(matrices.subarray(16*i,16*i+16),reference)
      return
    }
  }
  assert.fail('Reflected animal was culled')
})
