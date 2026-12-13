import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Scene} from 'three/webgpu'
import {makeBatch} from '../src/blocks.js'
import {groves} from '../src/groves.js'

test('Grouped scenery keeps the original poses, tint, bounds and shadows after edits and eviction',()=>{
  const scene=new Scene(),batches=groves(scene)
  function add(i,k,color){
    const boxes=makeBatch()
    boxes.box(i,3,k,2,1.3,1,color,'leaf',.4,.51,-.14)
    boxes.box(i,1,k,.4,4,.4,0x523319,'bark')
    const group=boxes.build()
    scene.add(group)
    batches.add(group,i,k)
    return group
  }
  const first=add(-2,-2,0xaaff33),second=add(-1,-2,0x307056)
  batches.flush()
  const root=scene.getObjectByName('Groves')
  function verify(sources){
    assert.equal(root.children.length,2)
    for(const batch of root.children){
      const parts=sources.flatMap(g=>g.children.filter(m=>m.material===batch.material))
      assert.equal(batch.count,parts.length)
      const box=new Box3()
      for(const [index,p] of parts.entries()){
        assert.equal(p.visible,false)
        assert.equal(batch.castShadow,p.castShadow)
        assert.equal(batch.receiveShadow,p.receiveShadow)
        assert.deepEqual(batch.instanceColor.array.slice(3*index,3*index+3),p.instanceColor.array)
        assert.deepEqual(batch.instanceMatrix.array.slice(16*index,16*index+16),p.instanceMatrix.array)
        p.computeBoundingBox()
        box.union(p.boundingBox)
      }
      assert.ok(batch.boundingBox.min.distanceTo(box.min)<1e-5)
      assert.ok(batch.boundingBox.max.distanceTo(box.max)<1e-5)
    }
  }
  verify([first,second])
  batches.remove(second)
  second.removeFromParent()
  const replacement=add(-1,-2,0xff9020)
  batches.flush()
  verify([first,replacement])
  batches.remove(first)
  first.removeFromParent()
  batches.flush()
  assert.ok(replacement.children.every(o=>o.visible))
  assert.equal(scene.getObjectByName('Groves'),undefined)
})
