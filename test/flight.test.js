import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Euler,Quaternion} from 'three/webgpu'
import {chapters,flightAt,duration,createFlight} from '../src/flight.js'
import {terrain,cell,level} from '../src/terrain.js'

const orientation=p=>new Quaternion().setFromEuler(new Euler(p.pitch,p.yaw,p.roll,'YXZ'))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)

test('Close passes keep their timing and all seven cruise speeds drop by 30%',()=>{
  const original=createFlight('?fpv=1&cruise=100')
  assert.equal(original.duration,120)
  assert.equal(duration,140)
  const match=(t,source)=>{
    const now=flightAt(t),then=original.flightAt(source)
    for(const key of Object.keys(now))assert.ok(Math.abs(now[key]-then[key])<1e-8,key+' at '+t)
  }
  chapters.forEach(({start,depart,end},id)=>{
    const old=original.chapters[id]
    assert.ok(Math.abs((depart-start)-(old.depart-old.start))<1e-10)
    for(let i=0;i<depart-start;i+=1/30)match(start+i,old.start+i)
    match(depart,old.depart)
    if(end===depart)return
    // Sample symmetrically around the midpoint, outside the two speed ramps.
    const mid=(depart+end)/2,sourceMid=(old.depart+old.end)/2
    for(let i=depart+.7;i<end-.7;i+=1/30)match(i,sourceMid+.7*(i-mid))
  })
})

test('The flight returns to the opening composition and seeks to each chapter',()=>{
  assert.equal(chapters.length,8)
  const open=flightAt(0),finish=flightAt(duration)
  assert.equal(distance(open,finish),0)
  assert.ok(orientation(open).angleTo(orientation(finish))<1e-6)
  assert.equal(open.fov,finish.fov)
  assert.deepEqual(flightAt(180),finish)
  assert.deepEqual(flightAt(-3),open)
  chapters.forEach(({start,depart,end},id)=>{
    assert.equal(flightAt(start).id,id)
    assert.equal(flightAt(end-1/120).id,id)
    assert.ok(start<depart&&depart<=end)
    if(id)assert.equal(start,chapters[id-1].end)
  })
})

test('All 16,800 steps clear the ground and stay continuous, including across chapters',()=>{
  const world=terrain(new Scene())
  const lowPasses=chapters.slice(0,-1).map(()=>0)
  let prev=flightAt(0),length=0
  for(let n=1;n<=duration*120;n++){
    const t=n/120,p=flightAt(t)
    assert.ok(Object.values(p).every(Number.isFinite))
    assert.ok(p.y>.76&&p.fov>=52&&p.fov<=84.00001)
    assert.equal(world.read(cell(p.x),level(p.y),cell(p.z)),-1,'terrain at '+t)
    const step=distance(p,prev)
    assert.ok(step<150*.7/120,'speed at '+t)
    assert.ok(orientation(p).angleTo(orientation(prev))<.055,'rotation at '+t)
    assert.ok(Math.abs(p.fov-prev.fov)<.3,'zoom at '+t)
    if(t>=chapters[p.id].depart&&t<duration&&step*120>40*.7){
      const clearance=p.y-Math.max(0,world.ground(p.x,p.z))
      if(clearance<12)lowPasses[p.id]+=step
    }
    length+=step
    prev=p
  }
  lowPasses.forEach((metres,id)=>assert.ok(metres>80,chapters[id].name+' low pass'))
  assert.ok(length>4250&&length<4450)
})

test('Each crossing accelerates and brakes without breaking the camera tangent',()=>{
  const speed=t=>distance(flightAt(t-.005),flightAt(t+.005))*100
  const h=1e-5
  for(const {depart,end} of chapters.slice(0,-1)){
    let peak=0
    for(let t=depart;t<end;t+=1/60)peak=Math.max(peak,speed(t))
    assert.ok(peak>55*.7&&peak>Math.max(speed(depart),speed(end))*3*.7)
    for(const t of [depart,end]){
      const a=flightAt(t-h),b=flightAt(t),c=flightAt(t+h)
      for(const field of ['x','y','z','yaw','pitch','roll','fov']){
        const delta=(c[field]-2*b[field]+a[field])/h
        assert.ok(Math.abs(delta)<.01,field+' tangent at '+t)
      }
    }
  }
})

test('The roll carries through the portal in a single direction',()=>{
  const {depart}=chapters[6]
  let last=flightAt(depart-2).roll
  for(let t=depart-2;t<=depart+2.5;t+=1/120){
    const {roll}=flightAt(t)
    assert.ok(roll<=last+1e-8)
    last=roll
  }
  assert.ok(last < -Math.PI*1.9)
})

test('Moving prefetch loads a strip in front of the camera and reuses its geometry',()=>{
  const scene=new Scene(),world=terrain(scene)
  world.build()
  const key='terrain:13,0'
  assert.equal(scene.getObjectByName(key),undefined)
  const prepared=new Set()
  world.stream(0,12,true,{x:66,z:12},g=>prepared.add(g))
  const destination=scene.getObjectByName(key)
  assert.equal(destination.visible,true)
  assert.ok(destination.children.some(o=>prepared.has(o.geometry)))
  assert.equal(scene.getObjectByName('terrain:0,0').visible,true)
  world.stream(66,12,true,{x:129,z:12})
  assert.equal(scene.getObjectByName(key),destination)
  world.stream(270,12,true)
  assert.equal(scene.getObjectByName(key),destination)
  assert.equal(scene.getObjectByName('terrain:0,0'),undefined)
})

test('Cinematic camera limits turn speed, zoom and abrupt changes of direction at 60 fps',()=>{
  const fps=60,deg=180/Math.PI
  // Maximum rate in degrees/s, followed by acceleration in degrees/s².
  const limits={yaw:[100,140],pitch:[55,90],roll:[165,185],fov:[8,10]}
  let previous=flightAt(0)
  const rates={}
  for(let n=1;n<=duration*fps;n++){
    const current=flightAt(n/fps)
    for(const [field,[speed,acceleration]] of Object.entries(limits)){
      const rate=(current[field]-previous[field])*fps*(field==='fov'?1:deg)
      assert.ok(Math.abs(rate)<speed,field+' speed at frame '+n)
      if(n>1)assert.ok(Math.abs(rate-rates[field])*fps<acceleration,field+' acceleration at frame '+n)
      rates[field]=rate
    }
    previous=current
  }
})
