import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3,Vector4} from 'three/webgpu'
import {gradeAtlas,gradeWeights} from '../src/grading.js'
import {weather,updateWeather} from '../src/storm.js'
import {flightAt,duration,chapters} from '../src/flight.js'
import {precipitation} from '../src/precipitation.js'

test('Regional LUTs preserve neutral shadows and separate desert gold from alpine blue',()=>{
  const {image}=gradeAtlas()
  assert.deepEqual([image.width,image.height,image.depth],[32,32,192])
  const color=(id,r,g,b)=>{
    const start=4*((id*32+b)*32*32+g*32+r)
    return Array.from(image.data.slice(start,start+4))
  }
  for(let i=0;i<5;i++)assert.deepEqual(color(i,0,0,0),[0,0,0,255])
  const sand=color(0,22,22,22),snow=color(2,22,22,22)
  assert.ok(sand[0]>sand[1]&&sand[1]-sand[2]>35)
  assert.ok(snow[2]-snow[0]>14)
  const dome=color(0,4,22,22)
  assert.ok(dome[1]-dome[0]>125&&dome[2]-dome[0]>120)
})

test('Profiles can be locked, mixed, bypassed and restored independently of precipitation',()=>{
  const state={air:new Vector4(0,.64,0,0),alpine:.37}
  const blend=(mode,strength=1)=>gradeWeights(state,mode,strength,new Vector3())
  assert.deepEqual(blend('custom',1.25).toArray(),[5,1.25,0])
  assert.deepEqual(blend('alpine').toArray(),[2,1,0])
  assert.deepEqual(blend('auto',0).toArray(),[1,0,0])
  const {y,z}=blend('auto')
  assert.ok(y>0&&z>0&&y+z<1)
  assert.deepEqual(blend('auto',.5).toArray(),[1,y*.5,z*.5])
})

test('A fast pass over a snowfield smooths sunlight and reproduces all weather on seek',()=>{
  const sample=t=>{
    const {x,y,z}=flightAt(t)
    updateWeather(x,y,z,t,true)
    return [weather.sunlight,weather.cover,weather.snow,weather.rain]
  }
  const {depart,end}=chapters[3]
  const ridgeTime=(depart+end)/2+.7
  const ridge=sample(ridgeTime)
  assert.ok(ridge[2]>.5)
  let previous=sample(0),snow=0,rain=0
  for(let n=1;n<=duration*60;n++){
    const current=sample(n/60)
    for(let i=0;i<4;i++)assert.ok(Math.abs(current[i]-previous[i])<.055)
    if(current[2]>.5)snow++
    if(current[3]>.5)rain++
    previous=current
  }
  assert.ok(snow>180&&rain>600)
  assert.deepEqual(sample(ridgeTime),ridge)
  assert.deepEqual(sample(0),[1,0,0,0])
})

test('Weather batches reuse geometry and only refresh new cover strips or edits',()=>{
  let reads=0
  const scene=new Scene(),camera=new PerspectiveCamera()
  const world={editRevision:0,roof(){reads++;return 1},support:()=>0}
  const update=precipitation(scene,camera,world)
  const group=scene.getObjectByName('Precipitation')
  update(1,0,0)
  assert.equal(reads,0)
  assert.equal(group.visible,false)
  update(2,.7,0)
  const first=reads,drops=group.children[0]
  assert.ok(first>0&&drops.visible)
  update(3,0,.8)
  assert.equal(reads,first)
  assert.equal(drops.visible,false)
  camera.position.x=4
  update(4,.3,0)
  assert.ok(reads>first&&reads<2*first)
  const before=reads
  world.editRevision++
  update(5,.9,0)
  assert.equal(reads,before+first)
  assert.equal(group.children[0],drops)
  update(6,0,0)
  assert.equal(group.visible,false)
})
