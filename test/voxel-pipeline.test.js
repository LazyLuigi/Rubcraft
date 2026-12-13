import test from 'node:test'
import assert from 'node:assert/strict'
import {S,BASE,LIMIT,CHUNK} from '../src/terrain.js'
import {surfaceMesh} from '../src/surface.js'
import {clusterQuads,VoxelPipeline} from '../src/voxel-pipeline.js'
import {random} from '../src/blocks.js'

function quads(n,offset=0){
  const grid=surfaceMesh(S,BASE)
  for(let f=0;f<n;f++){
    grid.face(offset+f%CHUNK,Math.floor(f/(CHUNK*CHUNK)),Math.floor(f/CHUNK)%CHUNK-offset,
      f%6,f%15,f%8,f%4)
  }
  return grid.finish().geometry
}

test('Full resolution meshlets preserve every triangle, UV and normal even near the world limits',()=>{
  for(const n of [1,31,32,33,717,2081,16385]){
    const g=quads(n,n%2?LIMIT-CHUNK:-LIMIT+CHUNK)
    const {indexArray,vertexArray,chunkArray,lodCount}=clusterQuads(g)
    const {position,uv,normal}=g.attributes
    assert.equal(lodCount,1)
    assert.equal(indexArray.length,Math.ceil(n/32)*192)
    const seen=new Set()
    for(let i=0;i<6*n;i+=6){
      const offset=6*(indexArray[i]/4)
      assert.ok(!seen.has(offset))
      seen.add(offset)
      for(let j=0;j<6;j++){
        const vi=indexArray[i+j]
        assert.equal(vi,g.index.array[offset+j])
        const k=vi*8,c=Math.floor(i/192)*8
        let d2=0
        for(let a=0;a<3;a++){
          assert.equal(vertexArray[k+a],position.array[vi*3+a])
          assert.equal(vertexArray[k+4+a],normal.array[vi*3+a])
          d2+=(vertexArray[k+a]-chunkArray[c+a])**2
        }
        assert.ok(d2<=chunkArray[c+3]**2)
        assert.equal(vertexArray[k+3],uv.array[vi*2])
        assert.equal(vertexArray[k+7],uv.array[vi*2+1])
      }
    }
    assert.equal(seen.size,n)
    for(let i=n*6;i<indexArray.length;i++) assert.equal(indexArray[i],indexArray[n*6-1])
  }
})

test('Unloading, reusing and compacting pooled ranges never aliases another resident chunk',()=>{
  const pipeline=new VoxelPipeline()
  const buffers=pipeline._geometryPool, native=buffers.pool
  const keep=[],rng=random(8025)
  function add(n){
    const geometry=quads(n,Math.floor(rng()*100))
    const entry=pipeline._getClusters(geometry)
    assert.equal(pipeline._getClusters(geometry),entry)
    const base=buffers.add(entry)
    assert.equal(buffers.add(entry),base)
    keep.push(entry)
    return base
  }
  function release(i){
    const [item]=keep.splice(i,1)
    item.geometry.dispose()
    assert.ok(!native.geometries.has(item))
  }
  function verify(){
    buffers.update()
    assert.equal(native.geometries.size,keep.length)
    let scalars=0
    for(const entry of keep){
      const {vertexBase,triangleBase}=native.geometries.get(entry)
      const off=vertexBase*4
      assert.deepEqual(native.vertexArray.subarray(off,off+entry.vertexArray.length),entry.vertexArray)
      for(let i=0;i<entry.indexArray.length;i++)assert.equal(native.indexArray[triangleBase*3+i],vertexBase+entry.indexArray[i]*2)
      scalars+=entry.indexArray.length+entry.vertexArray.length
    }
    assert.equal(scalars,buffers.live)
  }
  add(1)
  const hole=add(401)
  add(1)
  release(1)
  assert.equal(add(400),hole)
  release(2)
  verify()
  assert.ok(buffers.version>0)
  for(let i=0;i<180;i++){
    if(keep.length>14||keep.length>0&&rng()<.4)release(Math.floor(rng()*keep.length))
    else add(1+Math.floor(rng()*451))
    if(i%9===0)verify()
  }
  verify()
  while(keep.length)release(0)
  verify()
  assert.equal(native.vertexEnd+native.indexEnd,0)
  pipeline.dispose()
})
