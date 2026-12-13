import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three/webgpu'
import {vec3} from 'three/tsl'
import {random} from '../src/blocks.js'
import {cloudField,cloudMotion} from '../src/clouds.js'

const start=new Vector3(0,3.55,12)
const project=({pose:p})=>[p.x/-p.z,p.y/-p.z,p.w/-p.z]

test('Clouds retain the opening frame, with stronger parallax on lower banks',()=>{
  const low=cloudMotion(0,28,-108),high=cloudMotion(0,52,-108)
  for(const cloud of [low,high]){
    cloud.update(start,0)
    const [x,,size]=project(cloud)
    assert.equal(x,0)
    assert.ok(Math.abs(size-1/120)<1e-10)
    cloud.update(new Vector3(20,3.55,12),0)
  }
  assert.ok(project(low)[0]<project(high)[0]&&project(high)[0]<0)
  low.update(new Vector3(0,15,12),0)
  assert.ok(project(low)[1]<(28-start.y)/120)
  low.update(new Vector3(0,3.55,-4),0)
  assert.ok(project(low)[2]>1/120)
})

test('Cloud drift replays on seek and wrapping is invisible even at high speed',()=>{
  const bank=cloudMotion(0,31,-100)
  bank.update(start,10)
  const saved=bank.pose.clone()
  bank.update(start,11)
  assert.ok(project(bank)[0]>saved.x/-saved.z)
  let wraps=0
  const eye=new Vector3(0,90,12)
  for(let x=-3000;x<3000;x+=2){
    const {x:last,w:size}=bank.pose
    bank.update(eye.setX(x),23)
    assert.ok(bank.pose.y>0&&bank.pose.toArray().every(Number.isFinite))
    if(x>-3000&&Math.abs(bank.pose.x-last)>300){
      assert.equal(size,0)
      assert.equal(bank.pose.w,0)
      wraps++
    }
  }
  assert.ok(wraps>=5)
  bank.update(start,10)
  assert.deepEqual(bank.pose,saved)
})

test('Moving the entire sky keeps one draw and the same static voxel buffers',()=>{
  const rng=random(12)
  const {mesh,update}=cloudField((a,b)=>a+(b-a)*rng(),vec3(1))
  const {instanceMatrix,instanceColor,count}=mesh
  const copy=instanceMatrix.array.slice()
  assert.ok(mesh.isInstancedMesh&&count>5000)
  update(start,0)
  update(new Vector3(104852,77,-104853),74.5)
  assert.equal(mesh.count,count)
  assert.equal(mesh.instanceMatrix,instanceMatrix)
  assert.equal(mesh.instanceColor,instanceColor)
  assert.deepEqual(instanceMatrix.array,copy)
})
