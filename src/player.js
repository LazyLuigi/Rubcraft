import * as T from 'three/webgpu'
import {S, MAX, center, top, cell, level} from './terrain.js'
import {createHUD} from './hud.js'
import {createAudio} from './audio.js'
import {journal} from './journal.js'

const EYE=1.65, RADIUS=.225, FLIGHT_CEILING=105
const clamp=T.MathUtils.clamp
const byId=id=>document.getElementById(id)
const barrier = [
  [12.4,19.1,-14.95,-9.15,7.65], [10,12.4,-14.95,-11.65,5.75],
  [10.69,15.2,-8.4,-6.8,4.4], [12.33,14.4,-7.2,-6.4,2],
  [-5.91,-4.96,5.71,6.65,5.15],[-29,-7.23,-26.2,-19.7,9.85]
]
const deck = [
  [3.85,8.5,-6.3,-4.55,.55], [6.8,8.61,-10.8,-8.8,1.55],
  [8.6,19.01,-15,-8.8,1.55], [19,29,-11.8,-9.6,1.55]
]
function boxTop(x,z) {
  let h=-Infinity
  if(x>=6.8&&x<8.5&&z>=-8.8&&z<-6.3) h=.55+(-6.3-z)*.4
  for(const [x0,x1,z0,z1,y] of deck) if(x>=x0&&x<=x1&&z>=z0&&z<=z1) h=Math.max(h,y)
  return h
}

// Floating islands only catch the player when crossing the surface from above.
function islandFloor(x,z,y) {
  if(y>=21.34 && (x-11.9)**2+(z+45)**2 <= 3.1**2) return 21.34
  if(y>=24.31 && (x+41)**2+(z-33)**2 <= 4.1**2) return 24.31
  return -Infinity
}

function navigation(world,p,camera,toast) {
  const compass=byId('compass'), guide=byId('guide')
  const rose=byId('rose'), letters=rose.querySelectorAll('text')
  const bearing=byId('mill-bearing'), distance=byId('mill-distance')
  const region=byId('region'), coords=byId('coordinates')
  let enabled=false, zone='', candidate='', entered=0, nextSample=0, lastYaw
  function reset() {
    zone=candidate=world.biome(p.x,p.z)
    region.textContent=zone
    nextSample=0
  }
  function toggle() {
    enabled=!enabled
    guide.setAttribute('aria-pressed',enabled)
    nextSample=0
  }
  function update(time,visible) {
    const show=visible && enabled
    if(show && compass.hidden) {
      compass.hidden=false
      nextSample=0
    } else if(!show && !compass.hidden) compass.hidden=true
    if(time>=nextSample) {
      nextSample=time+.1
      // Brief crossings at a meandering biome boundary should not retrigger notices.
      const name=world.biome(p.x,p.z)
      if(name!==candidate) {candidate=name;entered=time}
      if(name!==zone && time-entered>.28) {
        zone=name
        region.textContent=name
        if(visible && !enabled && byId('status').hidden) toast(name,true)
      }
      if(show) {
        const x=Math.round(p.x), y=Math.round(p.y), z=Math.round(p.z)
        const position=`X ${x}\u2003Y ${y}\u2003Z ${z}`
        if(coords.textContent!==position) coords.textContent=position
        const meters=Math.round(Math.hypot(15-p.x,-12-p.z))
        const label=meters<1000 ? meters+' m' : (meters/1000).toFixed(2)+' km'
        if(distance.textContent!==label) distance.textContent=label
      }
    }
    if(!show) return
    // North is -Z. Rotate the dial underneath a fixed forward arrow.
    const yaw=T.MathUtils.radToDeg(camera.rotation.y)
    if(yaw!==lastYaw) {
      rose.setAttribute('transform',`rotate(${yaw})`)
      for(const letter of letters) letter.setAttribute('transform',`rotate(${-yaw})`)
      lastYaw=yaw
    }
    const direction=T.MathUtils.radToDeg(Math.atan2(15-p.x,12+p.z))
    bearing.setAttribute('transform',`rotate(${yaw+direction})`)
  }
  guide.onclick=toggle
  return {update,toggle,reset,hide(){compass.hidden=true}}
}

function burst(scene) {
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),30)
  mesh.visible=false
  mesh.frustumCulled=false
  const obj=new T.Object3D()
  let fragments=[],start=0
  scene.add(mesh)
  return {
    pop(x,y,z,type,now){
      start=now
      mesh.visible=true
      const color=[0x88af32,0xc18951,0x93938c,0xdc6537,0x5ca92d,0x26ddff,0xffbb33,0x94613a,0xd1c396,0xf2f9ff,0xeab668,0x697738,0x403842,0xff6313,0xce6536,0x635232][type]
      fragments=Array.from({length:mesh.count},(_,i)=>{
        mesh.setColorAt(i,new T.Color(type===0&&i%2===0?0x94613a:color).multiplyScalar(.52+Math.random()*.77))
        return {x,z,y,dx:(Math.random()-.5)*3.3,dy:Math.random()*2.9,dz:(Math.random()-.5)*3.3}
      })
      mesh.instanceColor.needsUpdate=true
    },
    update(now) {
      if(!mesh.visible) return
      const t=now-start
      if(t>.42) {mesh.visible=false;return}
      fragments.forEach((v,i)=>{
        obj.position.set(v.x+v.dx*(t+.13),v.y+v.dy*t-t*t*8,v.z+v.dz*(t+.13))
        obj.scale.setScalar(.095*(1-t/.42))
        obj.rotation.set(i+t*7,i+t*9,t*8)
        obj.updateMatrix()
        mesh.setMatrixAt(i,obj.matrix)
      })
      mesh.instanceMatrix.needsUpdate=true
    }
  }
}

export function createPlayer({camera,scene,canvas,hand,animals,world,sun,backend}) {
  const volume=byId('music-volume')
  const sound=createAudio({
    onTitle(title){byId('music-title').textContent=title},
    volume:volume.valueAsNumber/100
  })
  volume.oninput=()=>sound.musicVolume(volume.valueAsNumber/100)
  byId('music-next').onclick=sound.nextTrack
  const menus=document.getElementById('pause')
  const help=document.getElementById('help')
  const status=document.getElementById('status')
  const touch=document.getElementById('touch')
  const hud=createHUD(select)
  const input=new Set(), joystick=new T.Vector2()
  const p=new T.Vector3(), dir=new T.Vector3(), velocity=new T.Vector3()
  const marker=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(S+.012,S+.012,S+.012)),
    new T.LineBasicMaterial({color:0xfff7ce,transparent:true,opacity:.81}))
  marker.visible=false
  scene.add(marker)
  const particles=burst(scene)
  let selected=0, flying=false, fastFlight=false, grounded=true, swimming=false, showUI=true
  let hit=null, held=null, pointer=null, lastAction=0, lastSpace=-1
  let now=0, stepOffset=0, walk=0, toastTimer, hintTimer
  let locked=false, active=false, leavingWater=false
  const touchMode=matchMedia('(pointer:coarse)').matches
  const nav=navigation(world,p,camera,toast)
  let fromPause=false
  const book=journal(p,travel,closeBook)
  function openBook(wild=false){
    fromPause=!menus.hidden
    if(!fromPause)pause()
    menus.inert=true
    book.show(wild)
  }
  function closeBook(){
    book.hide()
    menus.inert=false
    if(fromPause)byId(book.animals()?'open-wild':'open-book').focus()
    else resume()
  }
  function travel(index,wild) {
    const view=(wild?animals:world).visit(index,camera.aspect)
    walkingReset()
    p.set(view.x,view.y-EYE,view.z)
    while(intersects(p.x,p.y,p.z)&&p.y<FLIGHT_CEILING) p.y+=S
    camera.position.set(p.x,p.y+EYE,p.z)
    camera.lookAt(view.site.x,view.target,view.site.z)
    velocity.set(0,0,0)
    stepOffset=0
    flying=true
    fastFlight=swimming=grounded=leavingWater=false
    hit=null
    nav.reset()
    sun.shadow.needsUpdate=true
    book.hide()
    menus.inert=false
    resume()
    if(showUI)toast(view.site.name,true)
  }
  document.body.classList.toggle('has-touch',touchMode)
  byId('device').textContent=backend
  function select(index){
    selected=(index+7)%7
    hand.select(selected)
    hud.select(selected)
    sound.play('select')
  }
  function toast(text,arrival=false) {
    status.classList.toggle('arrival',arrival)
    status.textContent=text
    status.hidden=false
    for(const animation of status.getAnimations()) animation.cancel()
    if(arrival) status.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.75},{opacity:0}],2100)
    clearTimeout(toastTimer)
    toastTimer=setTimeout(()=>status.hidden=true,arrival?2100:1450)
  }
  function spawn() {
    input.clear()
    velocity.set(0,0,0)
    p.set(0,1.9,12)
    while(intersects(p.x,p.y,p.z) && p.y<top(MAX)) p.y+=S
    camera.position.set(p.x,p.y+EYE,p.z)
    camera.rotation.set(-.105,0,0,'YXZ')
    stepOffset=0
    flying=false
    fastFlight=false
    leavingWater=false
    status.hidden=true
    nav.reset()
    walkingReset()
  }
  function walkingReset(){
    input.clear()
    held=pointer=null
    joystick.set(0,0)
    walk=0
  }
  function setFlight(enabled,fast=false){
    flying=enabled
    fastFlight=fast
    velocity.y=0
    const mode=fast?'Fast Flight':'Free Flight'
    toast(flying?mode+(touchMode?' · ↑   ↓':' · Space ↑   Ctrl ↓'):'Walking')
  }
  const toggleFly=()=>setFlight(!flying)
  const toggleSpeed=()=>setFlight(true,!fastFlight)
  function pause(){
    active=false
    walkingReset()
    byId('sound').textContent=sound.enabled?'Sound On':'Sound Off'
    byId('fly').textContent=flying?'Walk':'Fly'
    byId('swift').textContent=fastFlight?'Normal Flight':'Fast Flight'
    menus.hidden=false
    hud.show(false)
    nav.hide()
    status.hidden=true
    hand.scene.visible=false
    marker.visible=false
    help.hidden=true
    touch.hidden=true
    if(document.pointerLockElement===canvas) document.exitPointerLock()
  }
  function resume(){
    active=true
    menus.hidden=true
    hud.show(showUI)
    hand.scene.visible=showUI
    help.hidden=!showUI
    touch.hidden=!showUI
    sound.start()
    canvas.focus()
    if(!touchMode && !locked) {
      try { canvas.requestPointerLock?.()?.catch(()=>{}) } catch { /* drag fallback */ }
    }
  }
  function toggleUI(){
    showUI=!showUI
    hand.scene.visible=showUI
    hud.show(showUI)
    help.hidden=!showUI
    touch.hidden=!showUI
    if(!showUI) {nav.hide();status.hidden=true}
  }
  byId('resume').onclick=resume
  byId('open-book').onclick=()=>openBook()
  byId('open-wild').onclick=()=>openBook(true)
  byId('spawn').onclick=()=>{spawn();resume()}
  byId('sound').onclick=e=>{sound.toggle();e.currentTarget.textContent=sound.enabled?'Sound On':'Sound Off'}
  byId('fly').onclick=()=>{toggleFly();resume()}
  byId('swift').onclick=()=>{toggleSpeed();resume()}
  help.onclick=pause
  document.addEventListener('pointerlockchange',()=>{
    locked=document.pointerLockElement===canvas
    if(!locked && active) pause()
    help.classList.toggle('playing',locked)
  })
  window.addEventListener('blur',walkingReset)
  document.addEventListener('visibilitychange',()=>{if(document.hidden) walkingReset()})
  function look(dx,dy) {
    camera.rotation.y-=dx
    camera.rotation.x=clamp(camera.rotation.x-dy,-1.545,1.545)
  }
  function jump() {
    if(!flying && (grounded||swimming)) {
      leavingWater=swimming
      velocity.y=swimming?8.35:7.1
      grounded=false
      sound.play('jump')
    }
  }
  function act(button){
    if(!menus.hidden) return
    lastAction=now
    hand.swing()
    if(!hit) return
    if(button===1) {select(hit.type<=6?hit.type:0);return}
    const removing=button===0
    const [i,j,k]=removing?hit.at:hit.previous
    const x=center(i),y=top(j),z=center(k)
    if(!removing && Math.abs(p.x-x)<S/2+RADIUS && Math.abs(p.z-z)<S/2+RADIUS &&
      y>p.y+.01 && y-S<p.y+EYE+.12) return
    if(world.write(i,j,k,removing?-1:selected)) {
      if(removing) particles.pop(x,y-S/2,z,hit.type,now)
      sound.play(removing?'break':'place')
      sun.shadow.needsUpdate=true
      hit=null
    }
  }
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('pointerdown',e=>{
    if(!menus.hidden) return
    if(e.pointerType==='touch'||!locked) {
      const wasActive=active
      if(!active) resume()
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,wasActive,button:e.button,t:now}
      if(e.pointerType==='touch') canvas.setPointerCapture(e.pointerId)
      return
    }
    held=e.button
    act(held)
  })
  document.addEventListener('pointermove',e=>{
    if(!menus.hidden) return
    if(locked) {look(e.movementX*.00235,e.movementY*.00235);return}
    if(pointer && pointer.id===e.pointerId) {
      const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
      if(Math.abs(dx)+Math.abs(dy)>1) pointer.moved=true
      pointer.x=e.clientX
      pointer.y=e.clientY
      look(dx*.004,dy*.004)
    } else if(!touchMode && showUI) {
      help.classList.add('peek')
      clearTimeout(hintTimer)
      hintTimer=setTimeout(()=>help.classList.remove('peek'),2200)
    }
  })
  document.addEventListener('pointerup',e=>{
    if(pointer?.id===e.pointerId) {
      if(pointer.wasActive && !pointer.moved && !locked && now-pointer.t<.35) act(pointer.button)
      pointer=null
    }
    held=null
  })
  document.addEventListener('pointercancel',walkingReset)
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    if(menus.hidden) select(selected+Math.sign(e.deltaY))
  },{passive:false})
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.repeat) return
    const code=e.code
    if(code==='KeyJ'||code==='KeyB'){
      e.preventDefault()
      const wild=code==='KeyB'
      if(!book.visible())openBook(wild)
      else if(book.animals()===wild)closeBook()
      else book.show(wild)
      return
    }
    if(book.visible()){
      if(code==='Escape'||code==='KeyP'){e.preventDefault();closeBook()}
      return
    }
    if(code==='Escape'||code==='KeyP'||code==='F1'||e.key==='?') {
      e.preventDefault()
      if(menus.hidden) pause()
      else if(code!=='Escape' || !locked) resume()
      return
    }
    if(!menus.hidden) return
    if(!active&&code!=='KeyM')sound.start()
    if(code==='Space'||code.startsWith('Arrow')) e.preventDefault()
    input.add(code)
    if(code.startsWith('Digit') && +code.slice(-1)>=1 && +code.slice(-1)<=7) select(+code.slice(-1)-1)
    if(code==='Space') {
      if(now-lastSpace<.27) toggleFly()
      else jump()
      lastSpace=now
    }
    if(code==='KeyF') toggleFly()
    if(code==='KeyV') toggleSpeed()
    if(code==='KeyG') nav.toggle()
    if(code==='KeyH') toggleUI()
    if(code==='KeyR') spawn()
    if(code==='KeyM') {sound.toggle();toast(sound.enabled?'Sound On':'Sound Off')}
    if(code==='KeyE') act(2)
    if(code==='KeyX') act(0)
  })
  document.addEventListener('keyup',e=>input.delete(e.code))

  const stick=byId('stick')
  function drag(e){
    const r=stick.getBoundingClientRect()
    joystick.set((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1).clampLength(0,1)
    stick.firstElementChild.style.transform='translate('+joystick.x*33+'px,'+joystick.y*33+'px)'
  }
  stick.onpointerdown=e=>{sound.start();stick.setPointerCapture(e.pointerId);drag(e)}
  stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId)) drag(e)}
  stick.onlostpointercapture=()=>{joystick.set(0,0);stick.firstElementChild.style.transform='none'}
  for(const b of touch.querySelectorAll('button')){
    b.onpointerdown=e=>{
      sound.start()
      b.setPointerCapture(e.pointerId)
      if(b.id==='jump') {jump();input.add('Space')}
      else if(b.id==='lower') input.add('ControlLeft')
      else {held=b.id==='mine'?0:2;act(held)}
    }
    b.onlostpointercapture=()=>{input.delete(b.id==='lower'?'ControlLeft':'Space');held=null}
  }

  function intersects(x,y,z) {
    for(let i=cell(x-RADIUS);i<=cell(x+RADIUS);i++)
      for(let k=cell(z-RADIUS);k<=cell(z+RADIUS);k++) {
        if(!world.inRange(i,k)) return true
        for(let j=level(y+.002);j<=level(y+EYE+.12);j++) if(world.read(i,j,k)>=0) return true
      }
    for(const [x0,x1,z0,z1,h] of barrier)
      if(y<h&&x+RADIUS>x0&&x-RADIUS<x1&&z+RADIUS>z0&&z-RADIUS<z1) return true
    return y+.01<boxTop(x,z)||world.support(x,y,z,RADIUS,EYE+.12)>y+.001
  }

  function move(dt) {
    const key=(...codes)=>Number(codes.some(c=>input.has(c)))
    look((key('ArrowRight')-key('ArrowLeft'))*dt*1.72,(key('ArrowDown')-key('ArrowUp'))*dt*1.45)
    const forward=key('KeyW','KeyZ')-key('KeyS')-joystick.y
    const right=key('KeyD')-key('KeyA','KeyQ')+joystick.x
    const yaw=camera.rotation.y
    if(velocity.y<=0||flying) leavingWater=false
    swimming=p.y<-.12&&!flying&&!leavingWater
    const speed=(fastFlight?23:flying?7.2:swimming?2.9:4.7)*(key('ShiftLeft','ShiftRight')?1.67:1)
    const scalar=speed/Math.max(1,Math.hypot(forward,right))
    const friction=1-Math.exp(-dt*15)
    velocity.x+=((right*Math.cos(yaw)-forward*Math.sin(yaw))*scalar-velocity.x)*friction
    velocity.z+=((-right*Math.sin(yaw)-forward*Math.cos(yaw))*scalar-velocity.z)*friction
    if(flying) velocity.y=(key('Space')-key('ControlLeft','ControlRight','KeyC'))*speed
    else if(swimming) velocity.y=clamp(velocity.y+((-.93-p.y)*38-velocity.y*6)*dt,-3.3,5)
    else velocity.y=Math.max(-20,velocity.y-21*dt)
    for(const axis of ['x','z']) {
      const start=p[axis]
      p[axis]+=velocity[axis]*dt
      if(intersects(p.x,p.y,p.z)) {
        const ledge=world.support(p.x,p.y,p.z,RADIUS,EYE+.12)
        const nextFoot=Number.isFinite(ledge)?ledge:top(level(p.y+.006))
        const step=Math.max(nextFoot,boxTop(p.x,p.z),swimming?.3:-Infinity)-p.y
        if(!flying && (grounded||swimming) && step>.001 && step<=(swimming?1.58:.82) && !intersects(p.x,p.y+step,p.z)){
          p.y+=step
          stepOffset+=step
        } else {p[axis]=start;velocity[axis]=0}
      }
    }
    const next=Math.min(p.y+velocity.y*dt,FLIGHT_CEILING)
    const island=islandFloor(p.x,p.z,p.y)
    grounded=false
    if(next<=island && !intersects(p.x,island,p.z)) {
      p.y=island
      velocity.y=0
      grounded=true
    } else if(!intersects(p.x,next,p.z)) p.y=next
    else {
      if(velocity.y<=0) {
        grounded=true
        const ledge=world.support(p.x,next,p.z,RADIUS,EYE+.12)
        const height=Math.max(Number.isFinite(ledge)?ledge:top(level(next+.002)),boxTop(p.x,p.z))
        if(Math.abs(height-p.y)<.26 && !intersects(p.x,height,p.z)) p.y=height
      }
      velocity.y=0
    }
    stepOffset*=Math.exp(-dt*14)
    walk+=(Math.min(1,Math.hypot(velocity.x,velocity.z)/speed)*(grounded?1:0)-walk)*friction
  }
  spawn()
  return (time,dt)=>{
    now=time
    particles.update(now)
    if(!menus.hidden) {sound.update(time,p,false,false);return}
    // Keep each boosted descent within the ground snapping tolerance.
    const count=Math.ceil(dt/(fastFlight ? .006 : .009))
    for(let i=0;i<count;i++) move(dt/count)
    camera.position.set(p.x,Math.max(.32,p.y+EYE-stepOffset+Math.sin(time*14)*.034*walk),p.z)
    nav.update(time,showUI)
    camera.getWorldDirection(dir)
    hit=world.trace(camera.position,dir)
    marker.visible=!!hit&&showUI
    if(hit) marker.position.set(center(hit.at[0]),top(hit.at[1])-S*.5,center(hit.at[2]))
    hud.target(!!hit)
    if((held===0 || held===2) && time-lastAction>.245) act(held)
    document.body.classList.toggle('in-flight',flying)
    hand.update(time,walk)
    sound.update(time,camera.position,walk>.28||(swimming&&Math.hypot(velocity.x,velocity.z)>.4),swimming)
  }
}
