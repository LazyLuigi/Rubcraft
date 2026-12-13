import { test as nodeTest } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { Raycaster, Vector3, Scene, Sprite } from 'three/webgpu'
import { terrain, elevation, CHUNK, LIMIT, MAX, MIN, S, top, center, cell } from '../src/terrain.js'
import { zone } from '../src/atlas.js'

// Keep saves across world instances in one test without touching the host's storage.
function test(name,run) {
  return nodeTest(name,t=>{
    const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
    const saves=new Map()
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
      getItem:key=>saves.get(key) ?? null,
      setItem:(key,value)=>saves.set(key,String(value))
    }})
    t.after(()=>{
      if(storage) Object.defineProperty(globalThis,'localStorage',storage)
      else delete globalThis.localStorage
    })
    return run()
  })
}

test('Ray traversal resolves the top face at positive and negative coordinates', () => {
  const world = terrain(new Scene())
  for(const [i,k] of [[0,14],[-1,14],[-15,-4],[1,1],[9,9],[-100000,100014],[LIMIT-1,-LIMIT]]) {
    const j = world.base(i,k)
    const eye = new Vector3(center(i),top(j)+2,center(k))
    const result = world.trace(eye,new Vector3(0,-1,0))
    assert.deepEqual(result.at,[i,j,k])
    assert.deepEqual(result.previous,[i,j+1,k])
    assert.ok(Math.abs(result.distance-2)<1e-6)
    assert.equal(world.trace(eye,new Vector3(0,1,0)),null)
  }
})

test('Placing and mining a block rebuilds both sides of a chunk boundary', () => {
  const scene=new Scene()
  const world=terrain(scene)
  // Both neighbouring chunks must be present for a boundary edit to rebuild them.
  world.stream(center(0),center(14))
  const initial=scene.children.slice()
  const j=world.base(0,14)+1
  assert.ok(world.write(0,j,14,1))
  assert.equal(initial.filter(group=>!group.parent).length,2)
  assert.equal(world.read(0,j,14),1)
  const eye = new Vector3(-.25, top(j)-S/2,center(14))
  const hit = world.trace(eye,new Vector3(1,0,0))
  assert.deepEqual(hit.at,[0,j,14])
  assert.deepEqual(hit.previous,[-1,j,14])
  const placed=scene.children.slice()
  assert.ok(world.write(0,j,14,-1))
  assert.equal(placed.filter(group=>!group.parent).length,2)
  assert.equal(scene.children.length,initial.length)
  assert.equal(world.read(0,j,14),-1)
  assert.equal(world.stats().edits,0)
})

test('The enlarged map accepts both outermost columns and protects its foundation',()=>{
  const world=terrain(new Scene())
  assert.equal(world.write(0,MIN,0,-1),false)
  assert.equal(world.write(0,MAX+1,0,2),false)
  for(const [i,k] of [[-LIMIT-1,0],[LIMIT,0],[0,-LIMIT-1],[0,LIMIT]]) {
    assert.equal(world.inRange(i,k),false)
    assert.equal(world.write(i,3,k,1),false)
    assert.equal(world.read(i,MIN,k),-1)
  }
  assert.equal(world.stats().edits,0)
  for(const [i,k] of [[-41,14],[90,1],[-LIMIT,LIMIT-1],[LIMIT-1,-LIMIT]]) {
    assert.ok(world.inRange(i,k))
    assert.ok(world.write(i,MAX,k,2))
    assert.equal(world.read(i,MAX,k),2)
  }
})

const regions=[
  // World coordinates in metres, zone ID, label and expected surface materials.
  [-320,0,1,'Golden Dunes',[10]],
  [320,0,2,'Misty Marshes',[11]],
  [0,320,3,'Scorched Lands',[12,13]],
  [230,-230,4,'Ocher Canyons',[14]]
]

test('Heights, surface materials and biomes do not depend on exploration order',()=>{
  const samples=[
    [0,14,'Cherry Blossom Valley'],[-5000,-5000,'Wildflower Meadows'],
    [-5000,-4434,'Frostbound Peaks'],[-5000,-3585,'Fir Forest'],
    [-5000,-2736,'Granite Highlands'],[-5000,-1604,'Pink Blossom Orchards'],
    [-5000,660,'Jade Waters'],[-5000,4056,'Amber Woods'],
    ...regions.map(([x,z,,name])=>[cell(x),cell(z),name])
  ]
  function visit(world,[i,k,name]) {
    const h=world.base(i,k), x=center(i), z=center(k)
    assert.equal(world.biome(x,z),name)
    assert.equal(world.ground(x,z),top(h))
    assert.equal(world.read(i,h+1,k),-1)
    if(name==='Frostbound Peaks') assert.equal(world.read(i,h,k),9)
    return [h,world.read(i,h,k),world.read(i,h-1,k)]
  }
  const a=terrain(new Scene()), b=terrain(new Scene())
  const forward=samples.map(place=>visit(a,place))
  const reverse=samples.slice().reverse().map(place=>visit(b,place))
  assert.deepEqual(forward,reverse.reverse())
})

test('Dunes, marshes, scorched land and canyons have distinct, targetable ground',()=>{
  const world=terrain(new Scene())
  assert.equal(zone(0,12),0)
  for(const [x,z,id,name,types] of regions) {
    assert.equal(zone(x,z),id)
    assert.equal(world.biome(x,z),name)
    // Sample a neighbourhood rather than fixing the position of individual lava pools.
    const missing=new Set(types)
    for(let i=cell(x)-70;i<=cell(x)+70 && missing.size;i+=2) {
      for(let k=cell(z)-70;k<=cell(z)+70 && missing.size;k+=2) {
        const px=center(i), pz=center(k)
        if(zone(px,pz)!==id) continue
        const h=world.base(i,k), type=world.read(i,h,k)
        if(!missing.has(type)) continue
        if(type===11 && top(h)>=0) continue // Marsh mud should also occur under water.
        const eye=new Vector3(px,top(h)+2,pz)
        const hit=world.trace(eye,new Vector3(0,-1,0))
        assert.deepEqual(hit.at,[i,h,k])
        assert.equal(hit.type,type)
        missing.delete(type)
      }
    }
    assert.deepEqual([...missing],[],`Missing surface materials in ${name}`)
  }
})

test('The four new landscapes retain their characteristic relief',()=>{
  const world=terrain(new Scene())
  const height=(i,k)=>top(world.base(i,k))
  assert.ok(height(-380,0)>height(-360,0)+3,'dune crest above the trough')
  assert.ok(height(400,0)>0 && height(360,0)<0,'island and submerged marsh')
  assert.ok(height(13,400)>height(0,400)+10,'volcano rim above the crater')
  const crater=world.base(0,400)
  assert.equal(world.read(0,crater,400),13,'lava at the crater floor')
  assert.equal(world.read(0,crater-1,400),12,'solid volcanic rock beneath the lava')
  assert.ok(height(262,-313)>height(312,-313)+10,'plateau above the canyon floor')
})

test('Columns sharing the former i * 1000 + k key keep distinct heights and edits',()=>{
  const world=terrain(new Scene())
  const cells=[[0,14],[1,-986],[-1,1014]]
  const heights=cells.map(([i,k])=>elevation(i,k))
  assert.equal(new Set(heights).size,3)
  assert.deepEqual(cells.map(([i,k])=>world.base(i,k)),heights)
  const j=Math.max(...heights)+1
  cells.forEach(([i,k],index)=>assert.ok(world.write(i,j,k,index+1)))
  assert.deepEqual(cells.map(([i,k])=>world.read(i,j,k)),[1,2,3])
  assert.ok(world.write(1,j,-986,-1))
  assert.deepEqual(cells.map(([i,k])=>world.read(i,j,k)),[1,-1,3])
})

test('Long-distance travel evicts meshes and height pages and rebuilds the same ground on return',()=>{
  const scene=new Scene(), world=terrain(scene)
  const first=[100000,-100014], second=[-100000,100014]
  function visit([i,k],full=false) {
    const previous=scene.children.slice()
    const x=center(i),z=center(k)
    world.stream(x,z,full)
    const {chunks,pages,pending,edits}=world.stats()
    assert.ok(previous.every(group=>!group.parent))
    assert.equal(scene.children.length,chunks)
    if(full) assert.equal(pending,0)
    // Include pending work in the budget so a stale queue cannot hide behind lazy loading.
    assert.ok(chunks>0 && chunks+pending<=512)
    assert.ok(pages>0 && pages<=640)
    assert.equal(edits,0)
    const h=world.base(i,k)
    return [h,world.biome(x,z),world.read(i,h,k)]
  }
  const home=visit([0,14])
  const east=visit(first,true)
  const west=visit(second,true)
  assert.deepEqual(visit(first),east)
  assert.deepEqual(visit(second),west)
  assert.deepEqual(visit([0,14]),home)
})

test('A remote lantern and a mined block survive unloading and a fresh save load',()=>{
  const scene=new Scene(), lights=[]
  const world=terrain(scene,()=>{
    const light=new Sprite()
    scene.add(light)
    lights.push(light)
    return light
  })
  const i=100000,k=-100014, x=center(i),z=center(k)
  world.stream(x,z)
  const j=world.base(i,k)+1
  assert.ok(world.write(i,j,k,6))
  assert.equal(lights.length,1)
  let disposed=false
  lights[0].material.addEventListener('dispose',()=>{disposed=true})
  world.stream(-x,-z)
  assert.ok(disposed)
  assert.equal(lights[0].parent,null)
  const mined=world.base(-i,-k)
  assert.ok(world.write(-i,mined,-k,-1))
  world.stream(x,z)
  assert.equal(lights.length,2)
  assert.equal(lights[1].parent,scene)
  const fresh=terrain(new Scene())
  for(const instance of [world,fresh]) {
    assert.equal(instance.stats().edits,2)
    assert.equal(instance.read(i,j,k),6)
    assert.equal(instance.read(-i,mined,-k),-1)
    const hit=instance.trace(new Vector3(x,top(j)+2,z),new Vector3(0,-1,0))
    assert.deepEqual(hit.at,[i,j,k])
    assert.equal(hit.type,6)
  }
  assert.ok(fresh.write(i,j,k,-1))
  const reloaded=terrain(new Scene())
  assert.equal(reloaded.stats().edits,1)
  assert.equal(reloaded.read(i,j,k),-1)
  assert.equal(reloaded.read(-i,mined,-k),-1)
})

test('A village save from before the expansion remains editable alongside distant blocks',()=>{
  localStorage.setItem('rubcraft:cerisiers-v1',JSON.stringify([['0,3,14',3],['-1,2,14',-1]]))
  const world=terrain(new Scene())
  assert.equal(world.read(0,3,14),3)
  assert.equal(world.read(-1,2,14),-1)
  assert.ok(world.write(1,MAX,-986,2))
  const reloaded=terrain(new Scene())
  assert.equal(reloaded.stats().edits,3)
  assert.equal(reloaded.read(0,3,14),3)
  assert.equal(reloaded.read(-1,2,14),-1)
  assert.equal(reloaded.read(1,MAX,-986),2)
})

function chunkAt(scene,i,k) {
  const name=`terrain:${Math.floor(i/CHUNK)},${Math.floor(k/CHUNK)}`
  const group=scene.getObjectByName(name)
  assert.ok(group?.isGroup,`Missing chunk ${name}`)
  return group
}

// Snapshot the actual draw buffers so that an in-place replacement is detected
// even when the group and the number of triangles stay the same.
function geometryDigest(group) {
  const hash=createHash('sha256')
  let meshes=0
  group.updateWorldMatrix(true,true)
  group.traverse(mesh=>{
    if(!mesh.isMesh) return
    meshes++
    const {attributes,index,drawRange,groups}=mesh.geometry
    hash.update(JSON.stringify([mesh.matrixWorld.elements,mesh.count,drawRange,groups]))
    const buffers={...attributes,index,instanceMatrix:mesh.instanceMatrix,instanceColor:mesh.instanceColor}
    for(const [name,attr] of Object.entries(buffers)) {
      if(!attr) continue
      hash.update(JSON.stringify([name,attr.itemSize,attr.count,attr.normalized]))
      hash.update(attr.array)
    }
  })
  assert.ok(meshes>0)
  return hash.digest('hex')
}

test('A resident chunk keeps its group and its exact geometry on the way out and back',()=>{
  const scene=new Scene(),world=terrain(scene)
  const i=-6*CHUNK, k=3*CHUNK
  const x=(i+CHUNK/2)*S, z=(k+CHUNK/2)*S
  world.stream(x,z)
  const group=chunkAt(scene,i,k)
  const original=geometryDigest(group)
  // Cross the old 40, 77 and 132 m thresholds, including the 7 m hysteresis.
  for(const distance of [49,86,142,120,67,32,0]) {
    world.stream(x+distance,z,true)
    assert.equal(world.stats().pending,0)
    assert.ok(chunkAt(scene,i,k)===group,`Chunk replaced at ${distance} m`)
    assert.equal(geometryDigest(group),original,`Geometry changed at ${distance} m`)
  }
})

test('A high placed block stays visible at a distance and vanishes when removed',()=>{
  const scene=new Scene(),world=terrain(scene)
  const i=601,k=-800,j=122
  const x=center(i),y=top(j),z=center(k)
  // Hit a point away from the face diagonal in both merged and instanced geometry.
  const ray=new Raycaster(new Vector3(x+.13*S,y+1,z+.22*S),new Vector3(0,-1,0),0,1.1)
  function visible() {
    const group=chunkAt(scene,i,k)
    group.updateWorldMatrix(true,true)
    return ray.intersectObject(group).filter(hit=>Math.abs(hit.point.y-y)<.001).length
  }
  world.stream(x,z)
  assert.ok(world.write(i,j,k,1))
  assert.equal(visible(),1)
  world.stream(x+123,z,true)
  assert.equal(visible(),1)
  world.stream(x,z)
  assert.ok(world.write(i,j,k,-1))
  world.stream(x+123,z,true)
  assert.equal(visible(),0)
  assert.equal(world.stats().edits,0)
})

test('Rain cover follows natural surfaces, suspended shelters and mined holes',()=>{
  const world=terrain(new Scene()),i=0,k=14
  const j=world.base(i,k)
  assert.equal(world.roof(LIMIT,0),-Infinity)
  assert.equal(world.roof(i,k),top(j))
  world.write(i,j+14,k,2)
  world.write(i,j+7,k,2)
  assert.equal(world.roof(i,k),top(j+14))
  world.write(i,j+14,k,-1)
  assert.equal(world.roof(i,k),top(j+7))
  world.write(i,j+7,k,-1)
  world.write(i,j,k,-1)
  assert.equal(world.roof(i,k),top(j-1))
  assert.equal(terrain(new Scene()).roof(i,k),top(j-1))
})

test('Water visibility uses the lowest ground in every patch, ignoring uncertain cover',()=>{
  const world=terrain(new Scene())
  for(const [ci,ck] of [[-1,0],[1,-1],[Math.floor((LIMIT-1)/CHUNK),0]]){
    const i=ci*CHUNK,k=ck*CHUNK
    world.stream(center(i),center(k))
    const expected=new Float32Array(16).fill(Infinity)
    for(let x=0;x<CHUNK;x++)for(let z=0;z<CHUNK;z++){
      const n=Math.floor(x/6)+Math.floor(z/6)*4
      const y=world.inRange(i+x,k+z)?top(elevation(i+x,k+z)):-Infinity
      expected[n]=Math.min(y,expected[n])
    }
    assert.deepEqual(world.waterTile(ci,ck),expected)
    const j=world.base(i,k)+3
    world.write(i,j,k,1)
    assert.equal(world.waterTile(ci,ck)[0],-Infinity)
    world.write(i,j,k,-1)
    assert.deepEqual(world.waterTile(ci,ck),expected)
  }
})

test('A return trip restores identical meshes and applies edits made while unloaded',()=>{
  const scene=new Scene(),world=terrain(scene)
  const i=-403,k=10,j=world.base(i,k)+21
  const x=center(i),z=center(k),ci=Math.floor(i/CHUNK)
  world.stream(x,z)
  const saved=geometryDigest(chunkAt(scene,i,k))
  const minima=world.waterTile(ci,0).slice()
  world.stream(1600,-2200)
  assert.equal(world.waterTile(ci,0),null)
  world.write(i,j,k,3)
  world.stream(x,z)
  assert.equal(world.read(i,j,k),3)
  assert.notEqual(geometryDigest(chunkAt(scene,i,k)),saved)
  world.write(i,j,k,-1)
  assert.deepEqual(world.waterTile(ci,0),minima)
  assert.equal(geometryDigest(chunkAt(scene,i,k)),saved)
})
