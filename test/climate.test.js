import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector4} from 'three/webgpu'
import {climate} from '../src/atlas.js'
import {cell,elevation,top} from '../src/terrain.js'
import {duration,flightAt} from '../src/flight.js'
import {weatherAt} from '../src/climate.js'

const state=()=>({air:new Vector4(),rain:0,snow:0})

test('Weather reuses the atmosphere and replays after cache evictions and seeks',()=>{
  const out=state(),air=out.air,expected=new Vector4()
  const sample=(x,y,z,t)=>{
    assert.equal(weatherAt(x,y,z,t,out),out)
    assert.equal(out.air,air)
    climate(x,z,expected)
    assert.deepEqual(air,expected)
    return [out.marsh,out.alpine,out.rain,out.snow]
  }
  const origin=sample(-11.8,26,-111.3,107.5)
  for(let i=-16;i<=16;i++)sample(64*i-11.8,26,-111.3-128*i,230+i)
  sample(250,6,-5,1.3)
  assert.deepEqual(sample(-11.8,26,-111.3,107.5),origin)
  assert.deepEqual(sample(0,3.55,12,0),[0,0,0,0])
})

test('Wetlands have rain below the clouds. Gusts leave the lighting weights unchanged',()=>{
  const out=state()
  for(const [x,y,z,light,precipitation] of [
    [240,4,-10,'marsh','rain'],[109,57,-119,'alpine','snow']
  ]){
    const weight=weatherAt(x,y,z,0,out)[light]
    assert.ok(weight>.9)
    let low=1,high=0
    for(let i=0;i<60;i++){
      weatherAt(x,y,z,i*.5,out)
      assert.equal(out[light],weight)
      low=Math.min(low,out[precipitation])
      high=Math.max(high,out[precipitation])
    }
    assert.ok(low>.5&&high-low>.2)
  }
  const drizzle=weatherAt(320,35,0,0,out).marsh
  assert.ok(drizzle>0&&drizzle<1)
  assert.equal(weatherAt(320,55,0,0,out).rain,0)
})

test('Local snowfields support storms at ground level, altitude alone cannot start one',()=>{
  const out=state()
  for(const [x,z] of [[109,-119],[-63,-105],[-88,-29],[57,63],[0,-110]]){
    const feet=top(elevation(cell(x),cell(z)))
    weatherAt(x,feet+1.65,z,32,out)
    assert.ok(out.snow>.5,`weak snowfall at ${x},${z}`)
    assert.equal(out.rain,0)
  }
  for(const [x,z] of [[0,12],[118,104],[50,19],[11,320],[200,-330],[-300,0]]){
    for(const y of [8,25,48,70]){
      weatherAt(x,y,z,27,out)
      assert.equal(out.snow,0)
      assert.equal(out.rain,0)
    }
  }
})

test('The FPV route passes through both storms without frame-to-frame jumps',()=>{
  const out=state(),hz=60
  let rainy=0,snowy=0
  for(let i=0;i<=hz*duration;i++){
    const t=i/hz,{x,y,z}=flightAt(t)
    const {alpine,marsh}=out
    weatherAt(x,y,z,t,out)
    assert.ok(out.rain>=0&&out.rain<=out.marsh&&out.marsh<=1)
    assert.ok(out.snow>=0&&out.snow<=out.alpine&&out.alpine<=1)
    if(i){
      assert.ok(Math.abs(out.alpine-alpine)<.13,`snow jump at ${t}`)
      assert.ok(Math.abs(out.marsh-marsh)<.13,`rain jump at ${t}`)
    }
    if(out.rain>.5)rainy++
    if(out.snow>.5)snowy++
  }
  assert.ok(rainy>8*hz)
  assert.ok(snowy>2*hz)
})
