import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Euler, Matrix4, Scene } from 'three/webgpu'
import { critters } from '../src/critters.js'
import { colony, smallWildlife } from '../src/ecology.js'
import { CHUNK, S, cell, level, terrain } from '../src/terrain.js'
import { routes, sitePlan } from '../src/sites.js'

const airborne = ['fly', 'bee', 'butterfly', 'moth', 'dragonfly', 'firefly']
const walkers = ['beetle', 'scorpion', 'lizard', 'crab', 'grasshopper']

test('Small animals have distinct, animated models with usable bounds', () => {
  const models = new Set()
  for (const kind of [...airborne, ...walkers]) {
    const model = critters[kind]
    assert.ok(model, kind)
    const { mode, width, length, low, high, size } = model
    assert.equal(mode, airborne.includes(kind) ? 'hover' : 'walk', kind)
    assert.ok([width, length, low, high, size].every(Number.isFinite), kind)
    assert.ok(width > 0 && length > 0 && high > low && size > 0 && size < 1.2, kind)

    const poses = new Set()
    for (const time of [0, .13, .52, .78, 1.5, 4.12]) {
      const parts = []
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
      function box(x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0) {
        const values = [x, y, z, w, h, d, rx, ry, rz]
        assert.ok(values.every(Number.isFinite) && Math.min(w, h, d) > 0, kind)
        assert.ok(Number.isInteger(color) && color >= 0 && color <= 0xffffff, kind)
        // Include the tips of rotated legs, tails and wings in the bounds.
        const m = new Matrix4().makeRotationFromEuler(new Euler(rx, ry, rz)).elements
        for (const [j, center] of [x, y, z].entries()) {
          const r = (Math.abs(m[j]) * w + Math.abs(m[j + 4]) * h + Math.abs(m[j + 8]) * d) / 2
          min[j] = Math.min(min[j], center - r)
          max[j] = Math.max(max[j], center + r)
        }
        parts.push(values)
      }
      model.draw({ box, time, phase: time * 5, move: time ? 1 : 0 })
      assert.ok(parts.length > 1, kind)
      assert.ok(max[0] - min[0] <= width + .005 && max[2] - min[2] <= length + .005, kind)
      assert.ok(min[1] >= low - .005 && max[1] <= high + .005, kind)
      if (mode === 'walk') assert.ok(Math.abs(min[1]) < .005, kind)
      poses.add(JSON.stringify(parts))
    }
    assert.ok(poses.size > 2, kind)
    models.add([...poses][0])
  }
  assert.equal(models.size, airborne.length + walkers.length)
})

test('Distant colonies regenerate independently of query order', () => {
  const world = terrain(new Scene()), other = terrain(new Scene())
  const samples = []
  for (let i = -650; i < -640; i++) for (let k = -500; k < -490; k++) {
    const group = colony(world, i, k)
    if (group) {
      assert.equal(group.region, world.biome(group.x, group.z))
      assert.ok(group.members.length > 0)
      assert.ok(group.members.every(a => a.model === critters[a.kind]))
    }
    samples.push([i, k, group])
  }
  assert.ok(samples.filter(([, , group]) => group).length > 15)
  for (const [i, k, group] of samples.reverse()) assert.deepEqual(colony(other, i, k), group)
})

// Sample areas, not fixed spawn points. Count each resident only in its
// own biome, since a camera can see across a shoreline or a forest edge.
const locations = [
  [-4000, -544, 'Misty Marshes', ['fly', 'dragonfly']],
  [-4000, -32, 'Golden Dunes', ['lizard', 'scorpion']],
  [-4000, -3296, 'Ocher Canyons', ['lizard', 'scorpion']],
  [-4000, 3232, 'Amber Woods', ['firefly', 'moth']],
  [-3936, -1504, 'Frostbound Peaks', ['moth', 'beetle']],
  [-3936, -672, 'Scorched Lands', ['scorpion', 'moth', 'firefly']],
  [-3872, -3936, 'Wildflower Meadows', ['bee', 'butterfly']],
  [-3872, -1696, 'Fir Forest', ['beetle', 'moth', 'firefly']],
  [-3552, 1248, 'Jade Waters', ['dragonfly', 'fly', 'firefly']],
  [-3552, 2976, 'Pink Blossom Orchards', ['bee', 'butterfly']],
  [-480, -3616, 'Granite Highlands', ['moth', 'grasshopper', 'beetle']]
]

const eye = (world, x, z) => ({ x, y: Math.max(0, world.ground(x, z)) + 1.6, z })
const visible = () => true

test('Player-height views far from spawn have plentiful, habitat-specific small wildlife', () => {
  const world = terrain(new Scene()), wildlife = smallWildlife(world)
  for (const [x, z, region, typical] of locations) {
    assert.equal(world.biome(x, z), region)
    const local = []
    wildlife.update(3, eye(world, x, z), visible, a => {
      if (world.biome(a.x, a.z) === region) local.push(a.kind)
    })
    assert.ok(local.length >= 6, region)
    assert.ok(local.filter(kind => typical.includes(kind)).length >= local.length / 4, region)
  }
})

test('Walkers stay on dry blocks throughout their patrols, including around lava', () => {
  const world = terrain(new Scene()), wildlife = smallWildlife(world)
  const seen = new Set()
  for (const [x, z] of [...locations, [0, 320], [320, 0]]) {
    const camera = eye(world, x, z)
    for (const time of [0, .35, 1.2, 5, 39.77, 120]) wildlife.update(time, camera, visible, a => {
      if (a.model.mode !== 'walk') return
      seen.add(a.kind)
      const i = cell(a.px), j = level(a.py - .01), k = cell(a.pz)
      const floor = world.read(i, j, k)
      assert.ok(a.py > 0 && floor >= 0 && floor !== 13, a.kind)
      assert.equal(world.read(i, j + 1, k), -1, a.kind)
    })
  }
  assert.deepEqual(seen, new Set(walkers))
})

test('Sky islands have residents at island altitude above the distant landscape', () => {
  const world = terrain(new Scene()), wildlife = smallWildlife(world)
  let populated = 0
  for (const [i, k] of routes) {
    const site = sitePlan(i, k, CHUNK * S)
    if (!site?.sky) continue
    const { x, z } = site
    world.stream(x, z)
    const y = world.islandTop(x, z)
    assert.ok(Number.isFinite(y) && y > world.ground(x, z))
    let residents = 0
    wildlife.update(2, { x, y: y + 1.6, z }, visible, a => {
      const surface = world.islandTop(a.x, a.z)
      if (surface === y && a.py >= surface && a.py < surface + 4) residents++
    })
    if (residents) populated++
  }
  assert.ok(populated >= 2)
})

test('Patrols move, respect visibility and replay after seeking or travelling far away', () => {
  const world = terrain(new Scene()), wildlife = smallWildlife(world)
  const camera = eye(world, -4000, -32)
  function snapshot(time) {
    const positions = []
    wildlife.update(time, camera, visible, (a, opacity) => {
      const pose = [a.px, a.py, a.pz, a.yaw, a.phase, a.move]
      assert.ok(pose.every(Number.isFinite))
      assert.ok(opacity > 0 && opacity <= 1)
      positions.push([a.kind, ...pose])
    })
    return positions.sort()
  }
  const first = snapshot(1)
  const moved = snapshot(2)
  assert.ok(first.length > 0 && moved.length > 0)
  assert.notDeepEqual(first.map(p => p.slice(0, 4)), moved.map(p => p.slice(0, 4)))
  assert.deepEqual(snapshot(1), first)
  wildlife.update(3, camera, () => false, () => assert.fail('Culled resident drawn'))

  const initial = wildlife.homes.size
  assert.ok(initial > 0)
  for (let i = 1; i <= 16; i++) {
    wildlife.update(i, eye(world, i * 1200, -i * 1700), visible, () => {})
    assert.ok(wildlife.homes.size <= 3 * initial, 'Resident cache grew with travel distance')
  }
  assert.deepEqual(snapshot(1), first)
})

test('Removing a supporting voxel invalidates a ground patrol while the camera stands still',()=>{
  const world=terrain(new Scene()), wildlife=smallWildlife(world)
  const camera=eye(world,-4000,-32)
  let walker
  wildlife.update(1,camera,visible,a=>{ if(!a.hover)walker=a })
  assert.ok(walker)
  const i=cell(walker.x),k=cell(walker.z)
  assert.ok(world.write(i,level(walker.base-.01),k,-1))
  wildlife.update(1,camera,visible,a=>{
    if(!a.hover)assert.ok(cell(a.x)!==i||cell(a.z)!==k)
  })
})
