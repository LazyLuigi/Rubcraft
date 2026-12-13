import { Box3, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Sphere } from 'three/webgpu'

const identity = new Matrix4()
const worldBounds = new Box3()

// The terrain's decorations are affine transforms of a unit cube. Taking the
// absolute rows of the linear transform bounds all eight corners, even for
// sloping branches. Cache each source box through changes to its neighbors.
function bounds(mesh) {
  if (mesh.boundingBox) return mesh.boundingBox
  const box = new Box3(), { min, max } = box
  const m = mesh.instanceMatrix.array
  for (let j = 0; j < mesh.count * 16; j += 16) {
    const x = m[j+12], y = m[j+13], z = m[j+14]
    const dx = (Math.abs(m[j]) + Math.abs(m[j+4]) + Math.abs(m[j+8])) * .5
    const dy = (Math.abs(m[j+1]) + Math.abs(m[j+5]) + Math.abs(m[j+9])) * .5
    const dz = (Math.abs(m[j+2]) + Math.abs(m[j+6]) + Math.abs(m[j+10])) * .5
    min.x = Math.min(min.x, x-dx)
    min.y = Math.min(min.y, y-dy)
    min.z = Math.min(min.z, z-dz)
    max.x = Math.max(max.x, x+dx)
    max.y = Math.max(max.y, y+dy)
    max.z = Math.max(max.z, z+dz)
  }
  mesh.boundingBox = box
  return box
}

// Use the same bounds for the regular camera, reflected view and sun.
function intersectsFrustum(frustum) {
  return frustum.intersectsBox(this.matrixWorld.equals(identity) ? this.boundingBox :
    worldBounds.copy(this.boundingBox).applyMatrix4(this.matrixWorld))
}

function createBatch(source, count) {
  const mesh = new InstancedMesh(source.geometry, source.material, count)
  mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(count * 3), 3)
  mesh.castShadow = source.castShadow
  mesh.receiveShadow = source.receiveShadow
  mesh.layers.mask = source.layers.mask
  mesh.renderOrder = source.renderOrder
  mesh.boundingBox = new Box3()
  mesh.boundingSphere = new Sphere()
  mesh.intersectsFrustum = intersectsFrustum
  mesh.matrixAutoUpdate = false
  mesh.raycast = () => {} // Ray queries still hit the original chunk children.
  return mesh
}

function discard(mesh) {
  mesh.removeFromParent()
  mesh.dispose()
}

export function groves(scene) {
  const root = new Group()
  root.name = 'Groves'
  root.matrixAutoUpdate = false
  const tiles = new Map(), owners = new WeakMap(), dirty = new Set()

  function add(group, ci, ck) {
    const key = Math.floor(ci / 2) + ',' + Math.floor(ck / 2)
    let tile = tiles.get(key)
    if (!tile) {
      tile = { key, sources: new Map(), batches: new Map() }
      tiles.set(key, tile)
    }
    // The chunk surface, animated landmark subgroups and transparent
    // objects keep their own draw order and lifetimes.
    const sources = group.children.filter(m => m.isInstancedMesh && m.visible &&
      m.instanceColor && !m.material.transparent && m.geometry.type === 'BoxGeometry')
    tile.sources.set(group, sources)
    owners.set(group, tile)
    dirty.add(tile)
  }

  function remove(group) {
    const tile = owners.get(group)
    if (!tile) return
    for (const mesh of tile.sources.get(group)) mesh.visible = true
    tile.sources.delete(group)
    owners.delete(group)
    dirty.add(tile)
  }

  function rebuild(tile) {
    const parts = new Map()
    for (const sources of tile.sources.values()) for (const mesh of sources) {
      const key = mesh.material.id
      if (!parts.has(key)) parts.set(key, [])
      parts.get(key).push(mesh)
    }
    for (const [key, batch] of tile.batches) {
      if (parts.get(key)?.length > 1) continue
      discard(batch)
      tile.batches.delete(key)
    }
    for (const [key, list] of parts) {
      if (list.length === 1) {
        list[0].visible = true
        continue
      }
      const count = list.reduce((n, m) => n + m.count, 0)
      let batch = tile.batches.get(key)
      if (!batch || batch.instanceMatrix.count < count) {
        if (batch) discard(batch)
        batch = createBatch(list[0], count)
        tile.batches.set(key, batch)
        root.add(batch)
      }
      batch.boundingBox.makeEmpty()
      let first = 0
      for (const mesh of list) {
        batch.instanceMatrix.array.set(mesh.instanceMatrix.array, first * 16)
        batch.instanceColor.array.set(mesh.instanceColor.array, first * 3)
        batch.boundingBox.union(bounds(mesh))
        first += mesh.count
        mesh.visible = false
      }
      batch.count = first
      batch.boundingBox.getBoundingSphere(batch.boundingSphere)
      batch.instanceMatrix.needsUpdate = true
      batch.instanceColor.needsUpdate = true
    }
    if (tile.sources.size === 0) tiles.delete(tile.key)
  }

  // Multiple edits and unloads in one stream only touch each tile once.
  function flush() {
    if (!dirty.size) return
    for (const tile of dirty) rebuild(tile)
    dirty.clear()
    if (!root.children.length) root.removeFromParent()
    else if (!root.parent) scene.add(root)
  }

  return { add, remove, flush }
}
