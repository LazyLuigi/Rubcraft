import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { Scene, Vector3 } from 'three/webgpu'
import { zone } from '../src/atlas.js'
import { makeIsland } from '../src/islands.js'
import { designs, chapters, routes, sitePlan, siteFrame, buildSite, visitView } from '../src/sites.js'
import { CHUNK, S, center, top, terrain, elevation } from '../src/terrain.js'

const width = CHUNK * S

// A fresh save area for each test, shared by successive loads of the same world.
beforeEach(t => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const data = new Map()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value))
  } })
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  })
})

function geometry(group) {
  const hash = createHash('sha256')
  group.traverse(mesh => {
    if (!mesh.isMesh) return
    const { attributes, index } = mesh.geometry
    for (const attr of [...Object.values(attributes), index, mesh.instanceMatrix, mesh.instanceColor]) {
      if (attr) hash.update(attr.array)
    }
  })
  return hash.digest('hex')
}

test('All 40 journal entries resolve to distinct, built landmarks in the right regions', () => {
  const world = terrain(new Scene())
  assert.equal(routes.length, 40)
  assert.equal(designs.length, 40)
  assert.equal(new Set(routes.map(([i, k]) => i + ',' + k)).size, 40)
  assert.equal(new Set(designs.map(d => d.name)).size, 40)
  assert.deepEqual(chapters.flatMap(([, start, end]) =>
    Array.from({ length: end - start }, (_, i) => start + i)), routes.map((_, i) => i))

  const shapes = new Set()
  for (const [id, [ci, ck, rotation]] of routes.entries()) {
    const plan = sitePlan(ci, ck, width)
    assert.equal(plan.id, id)
    assert.equal(plan.rotation, rotation)
    assert.equal(plan.sky, id >= 20 && id < 27)
    const area = id < 14 ? 0 : id < 20 ? 2 : id < 32 ? 1 : id < 36 ? 3 : 4
    if (!plan.sky) assert.equal(zone(plan.x, plan.z), area, designs[id].name)

    const island = plan.sky && makeIsland(ci, ck, CHUNK, elevation, true)
    const frame = siteFrame(plan, world.ground, island && top(island.level))
    assert.equal(frame.name, designs[id].name)
    assert.equal(frame.pier, id >= 14 && id < 20)
    if (plan.sky) {
      // The four corners of the structure must rest on solid island columns.
      for (const u of [-1, 1]) for (const v of [-1, 1]) {
        const i = ci * CHUNK + CHUNK / 2 + u * 8
        const k = ck * CHUNK + CHUNK / 2 + v * 8
        assert.equal(world.read(i, island.level, k), island.cap)
        assert.equal(world.read(i, island.level + 1, k), -1)
      }
    } else assert.ok(frame.y > world.ground(plan.x, plan.z), frame.name)

    const building = buildSite(frame)
    const { group, roof, rotors } = building
    assert.deepEqual(group.position.toArray(), [frame.x, frame.y, frame.z])
    assert.equal(group.rotation.y, rotation * Math.PI / 2)
    assert.equal(group.name, frame.name)
    assert.ok(group.children.some(mesh => mesh.isInstancedMesh && mesh.count > 0))
    assert.ok(Number.isFinite(roof) && roof > 0)
    assert.ok(building.shapes.some(([, , , high]) => high > 1))
    for (const [a, b, low, high, c, d] of building.shapes)
      assert.ok(a < b && low < high && c < d, frame.name)
    for (const rotor of rotors) assert.ok(rotor.mesh.parent === group && rotor.speed !== 0)
    for (const aspect of [16 / 9, 9 / 16]) {
      const view = visitView(building, aspect)
      assert.ok([view.x, view.y, view.z, view.target].every(Number.isFinite))
      assert.ok(view.y > frame.y && view.target >= frame.y && view.target < frame.y + roof)
    }
    shapes.add(geometry(group))
  }
  assert.equal(shapes.size, 40)
})

test('Remote landmarks and islands are region-appropriate and independent of visit order', () => {
  // Sample all quadrants, well beyond the fixed journal routes, without streaming whole views.
  const cells = []
  for (let i = -32; i <= 32; i++) for (let k = -32; k <= 32; k++) {
    if (i || k) cells.push([i * 127, k * 127])
  }
  const planAt = ([i, k]) => sitePlan(i, k, width)
  const plans = cells.map(planAt)
  assert.deepEqual(cells.slice().reverse().map(planAt).reverse(), plans)

  const world = terrain(new Scene())
  const samples = new Map()
  for (const plan of plans) {
    if (!plan) continue
    const { x, z, id, sky } = plan
    const family = sky ? (id === -1 ? 'wild' : 'Sky Islands')
      : ['Hamlets', 'Desert', 'Marshes', 'Volcano', 'Canyons'][zone(x, z)]
    if (family !== 'wild') {
      const chapter = chapters.find(([, start, end]) => id >= start && id < end)
      assert.equal(chapter?.[0], family, `Unexpected structure at ${x}, ${z}`)
    }
    // Steep slopes can legitimately reject a candidate. Keep one usable site per family.
    if (!samples.has(family) && (sky || siteFrame(plan, world.ground))) {
      samples.set(family, [plan.ci, plan.ck])
    }
  }
  assert.deepEqual(new Set(samples.keys()), new Set(['wild', ...chapters.map(([name]) => name)]))

  function visit(order) {
    const fresh = terrain(new Scene())
    return order.map(coords => {
      const plan = planAt(coords)
      const island = plan.sky && makeIsland(plan.ci, plan.ck, CHUNK, fresh.base, plan.id >= 0)
      const site = siteFrame(plan, fresh.ground, island && top(island.level))
      assert.equal(Boolean(site), plan.id >= 0)
      if (island) {
        assert.ok(island.hi.some(h => h >= 0))
        if (site) assert.equal(site.y, top(island.level))
      }
      return [island, site?.seed, site && geometry(buildSite(site).group)]
    })
  }
  const order = [...samples.values()]
  assert.deepEqual(visit(order), visit(order.slice().reverse()).reverse())
})

function mounted(scene, world, id, aspect) {
  const { site } = world.visit(id, aspect)
  assert.equal(site.id, id)
  const chunk = scene.getObjectByName(`terrain:${site.ci},${site.ck}`)
  assert.ok(chunk?.parent === scene)
  const groups = chunk.children.filter(g => g.name === site.name)
  assert.equal(groups.length, 1)
  assert.deepEqual(groups[0].position.toArray(), [site.x, site.y, site.z])
  assert.equal(scene.children.length, world.stats().chunks)
  assert.equal(new Set(scene.children.map(c => c.name)).size, scene.children.length)
  return { site, group: groups[0] }
}

test('Travel mounts each site once, retires moving parts and collides with rotated supports', () => {
  const scene = new Scene(), world = terrain(scene)
  const palace = mounted(scene, world, 21, 16 / 9)
  const old = scene.children.slice()
  const rotor = palace.group.children.find(child => child.isGroup)
  const initial = rotor.quaternion.clone()
  world.animateSites(1)
  assert.ok(!rotor.quaternion.equals(initial))
  const last = rotor.quaternion.clone()

  const { site } = mounted(scene, world, 38, 9 / 16)
  assert.ok(old.every(chunk => !chunk.parent))
  world.animateSites(2)
  assert.ok(rotor.quaternion.equals(last))
  // The roadside inn faces sideways. Query actual world positions on its veranda.
  const floor = (u, y, v) => world.support(site.x + site.c*u + site.s*v, site.y + y,
    site.z + site.c*v - site.s*u, .2, 1.77)
  assert.equal(floor(0, 0, 3.6), site.y)
  assert.equal(floor(0, .1, 3.6), -Infinity, 'walkable under the balcony')
  assert.ok(floor(0, 2, 3.6) > site.y + 3, 'balcony blocks rising through it')
  assert.ok(floor(4.12, .1, 4.04) > site.y + 6, 'veranda post')
  assert.equal(floor(4.12, 8, 4.04), -Infinity, 'clear above the post')
})

test('A wild island regenerates identically and preserves mining and building across reloads', () => {
  const ci = 3, ck = -6
  const { sky, id, x, z } = sitePlan(ci, ck, width)
  assert.ok(sky && id === -1)
  const island = makeIsland(ci, ck, CHUNK, elevation, false)
  const i = ci * CHUNK + CHUNK / 2, k = ck * CHUNK + CHUNK / 2
  const t = (CHUNK / 2) * CHUNK + CHUNK / 2
  const low = island.lo[t], high = island.hi[t], placed = island.hi[t + 1] + 1
  const name = `terrain:${ci},${ck}`
  const down = new Vector3(0, -1, 0)
  const firstHit = (world, column, j) =>
    world.trace(new Vector3(center(column), top(j) + 2, center(k)), down).at

  const scene = new Scene(), world = terrain(scene)
  world.stream(x, z)
  const initial = scene.getObjectByName(name)
  const original = geometry(initial)
  assert.ok(low > world.base(i, k) + 1 && high > low)
  assert.equal(world.read(i, low - 1, k), -1)
  assert.equal(world.read(i, low, k), island.core)
  assert.equal(world.read(i, high, k), island.cap)
  assert.deepEqual(firstHit(world, i, high), [i, high, k])
  const underside = world.trace(new Vector3(center(i), top(low - 1) - 2, center(k)), new Vector3(0, 1, 0))
  assert.deepEqual(underside.at, [i, low, k])

  world.stream(-2400, 3200)
  assert.equal(initial.parent, null)
  world.stream(x, z)
  assert.equal(geometry(scene.getObjectByName(name)), original)
  assert.ok(world.write(i, high, k, -1))
  assert.ok(world.write(i + 1, placed, k, 1))
  const edited = geometry(scene.getObjectByName(name))
  assert.notEqual(edited, original)
  const newScene = new Scene(), fresh = terrain(newScene)
  fresh.stream(x, z)
  assert.equal(geometry(newScene.getObjectByName(name)), edited)
  assert.equal(fresh.stats().edits, 2)
  assert.equal(fresh.read(i, high, k), -1)
  assert.equal(fresh.read(i + 1, placed, k), 1)
  assert.deepEqual(firstHit(fresh, i, high), [i, high - 1, k])
  assert.deepEqual(firstHit(fresh, i + 1, placed), [i + 1, placed, k])
  assert.ok(fresh.write(i, high, k, island.cap))
  assert.ok(fresh.write(i + 1, placed, k, -1))
  assert.equal(fresh.stats().edits, 0)
  assert.equal(geometry(newScene.getObjectByName(name)), original)
})
