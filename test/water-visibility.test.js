import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,WebGPUCoordinateSystem} from 'three/webgpu'
import {waterVisibility} from '../src/water-visibility.js'

const tile=h=>new Float32Array(16).fill(h)
function vista(x=2.4){
  const dry=tile(.3), pages=new Map()
  const ground={waterTile(i,k){return pages.has(i+','+k)?pages.get(i+','+k):dry}}
  const camera=new PerspectiveCamera(60,1.5,.05,480)
  camera.position.set(x,6,2.4)
  camera.lookAt(x,0,-12)
  return {camera,pages,visible:waterVisibility(ground,camera)}
}

test('water visibility follows camera turns, loading and edits',()=>{
  const {camera,pages,visible}=vista()
  assert.equal(visible(),false)
  pages.set('0,-1',null)
  assert.equal(visible(),true)
  const shore=tile(.3)
  pages.set('0,-1',shore)
  assert.equal(visible(),false)
  shore[4]=-Infinity
  assert.equal(visible(),true)
  shore[4]=-.5
  camera.lookAt(2.4,0,20)
  assert.equal(visible(),false)
  camera.lookAt(2.4,0,-12)
  assert.equal(visible(),true)
})

test('only a ridge covering the complete sight cone can hide the water',()=>{
  for(const x of [2.4,-2.4]){
    const {camera,pages,visible}=vista(x)
    if(x<0){
      camera.coordinateSystem=WebGPUCoordinateSystem
      camera.updateProjectionMatrix()
    }
    const i=x<0?-1:0, ridge=tile(10)
    pages.set(i+',-3',tile(-.5))
    assert.equal(visible(),true)
    pages.set(i+',-1',ridge)
    assert.equal(visible(),false)
    for(let k=0;k<4;k++)ridge[4*k+(x<0?3:0)]=.3
    assert.equal(visible(),true)
    camera.position.y=35
    camera.lookAt(x,0,-42)
    ridge.fill(10)
    assert.equal(visible(),true)
  }
})

test('the last partially fogged water remains reflective',()=>{
  const {pages,visible}=vista()
  const shore=tile(.3)
  pages.set('0,-10',shore)
  shore[0]=-.5
  assert.equal(visible(),false)
  shore[4]=-.5
  assert.equal(visible(),true)
})
