import * as T from 'three/webgpu'
import { makeBatch, random } from './blocks.js'
import { paintBlock, S, BASE } from './terrain.js'

function gauntlet() {
  const b = makeBatch()
  // The sleeve runs along the local Z axis, towards the player's elbow.
  const band = (z, length, size, color) => b.box(0,0,z, size,size*.83,length, color)
  band(2.31,2.4,.93,0x087f85)
  b.box(-.34,.394,2.27, .046,.02,2.11, 0x12a6a7)
  b.box(.34,.394,2.27, .046,.02,2.11, 0x12a6a7)
  band(1.23,.13,.95,0x10a5aa)
  band(1.11,.1,.97,0x095860)
  band(1.0,.13,.99,0xe89c41)
  band(.93,.035,1,0xffd277)
  band(.78,.28,1.02,0x40232a)
  band(.59,.12,1.04,0x613326)
  band(.51,.06,1.02,0x321f20)
  band(.28,.44,.93,0x744332)
  band(.17,.18,.96,0x4c2922)
  for (const x of [-.35, .35]) {
    b.box(x,.43,.75, .065,.032,.066, 0xf3b754)
  }
  for (let i=0; i<7; i++) {
    b.box(.112*i-.32,.39,.39, .061,.014,.017, 0xb57541)
  }
  const arm = b.build(false,false)
  arm.rotation.set(.66,.65,.4,'YXZ')
  arm.position.set(.29,-.405,.07)
  return arm
}

function grip(small) {
  const b = makeBatch()
  const x = small ? .34 : .63
  b.box(.26,-.43,.04, .77,.28,.52, 0x673826, null, .24,-.25,.12)
  // Fingertips curve around the far side of the block.
  for (let i=0; i<3; i++) {
    const z = i * .15 - (small ? .43 : .25), y = -i*.04 - (small ? .17 : 0)
    b.box(x,y-.2,z, .22,.53,.17, 0x683629, null,.08,-.14,.28)
    b.box(x-.04,y+.087,z, .21,.28,.17, 0xf2a275, null,.08,-.14,.34)
  }
  b.box(.115,-.49,.62, .36,.28,.24, 0x6a392a, null,.38,.35,-.48)
  b.box(.035,-.438,.66, .065,.29,.26, 0x4e2725, null,.38,.35,-.48)
  b.box(-.091,-.36,.72, .24,.25,.24, 0xf8ad7b, null,.38,.35,-.48)
  return b.build(false,false)
}

export function createHand() {
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-4,4,2.5,-2.5,.1,18)
  camera.position.set(0,5,7)
  const sunlight = new T.DirectionalLight(0xffe6bb, 3.35)
  sunlight.position.set(-5,8,2)
  scene.add(sunlight,new T.HemisphereLight(0xfff8f2,0xdfc9dc,1.86))

  const rig = new T.Group()
  const gripLarge = grip(false), gripSmall = grip(true)
  const held = new T.Group()
  held.rotation.set(.32,-.82,.14,'ZXY')
  rig.add(gauntlet(),gripLarge,gripSmall,held)
  scene.add(rig)

  const models = []
  let current = -1, now = 0, strike = -1, change = -1, edge = 0, lift = 0
  function select(index) {
    if (index === current) return
    if (current >= 0) {
      change = now
      held.remove(models[current])
    }
    if (!models[index]) {
      const b = makeBatch()
      paintBlock(b,0,0,0,index,random(13))
      const model = b.build(false,false)
      model.position.set(-S/2,-BASE-S/2,-S/2)
      models[index] = model
    }
    held.add(models[index])
    held.rotation.y = index === 5 ? -.35 : -.82
    held.scale.setScalar(index >= 4 ? 1.14 : 1)
    held.position.y = index >= 4 ? .065 : 0
    current = index
    gripLarge.visible = index < 4
    gripSmall.visible = !gripLarge.visible
  }
  function resize(aspect) {
    edge = 2.5 * aspect
    camera.left = -edge
    camera.right = edge
    camera.updateProjectionMatrix()
    rig.scale.setScalar(Math.min(1, aspect / 1.4))
    // On narrow screens the inventory extends under the player's palm.
    lift = .7 * T.MathUtils.smoothstep(1.48 - aspect, 0, .35)
  }
  function update(time, walkAmount = 0) {
    now = time
    const hit = Math.sin(Math.PI * Math.min(1, (time-strike)/.29))
    const dip = Math.sin(Math.PI * Math.min(1, (time-change)/.22))
    const walk = Math.sin(time*8) * walkAmount
    const size = rig.scale.x
    rig.position.set(
      edge - size*(1.31 + hit*1.07 + walk*.06),
      2.5 + size*(1.13 + lift + hit*.56 + walk*walk*.09 + Math.sin(time*2.15)*.024 - dip*.25),
      0
    )
    rig.rotation.set(hit*.2, walk*.045, hit*.28 + dip*.09)
  }
  resize(16/9)
  select(0)
  update(0)
  return {scene, camera, select, resize, update, swing() { strike = now }}
}
