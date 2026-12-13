import * as T from 'three/webgpu'
import {species} from './fauna.js'
import {smallWildlife} from './ecology.js'
import {material} from './blocks.js'
import {hash,zone,lava,ecotype} from './atlas.js'
import {cell,center,level,CHUNK,S} from './terrain.js'

const tau=Math.PI*2
const {sin,cos,hypot,min,max,abs}=Math
const pitch=CHUNK*S, reach=70
const at=(list,value)=>list[Math.floor(value*list.length)]
const grazing=[1,2,10,11,12,41,43,37]
const woods=[0,1,2,3,4,5,6,7,8,9,34,41,42,43]
const mountain=[13,14,15,16,33,38,40]
const pools=[
  [],[17,18,19,48,49,38],[24,35,44,45,46,47],[23,39,49,40],[20,21,22,33,38,40,48]
]
function localSpecies(x,y,z,area,dice){
  if(y<0)return at(area===2?[25,28,29,30,35,36,44]:[25,26,27,28,30,31,32,36,44],dice)
  if(area)return at(pools[area],dice)
  if(y>18)return at(mountain,dice)
  const band=ecotype(x,z)
  return at(band>.28&&band<.465?grazing:woods,dice)
}

// Stay on one terrace. Test the footprint against the actual, edited blocks,
// rather than letting an animal walk through a wall or out over a cliff.
function room(world,x,z,water,y,r){
  const maxRadius=world.clearing(x,z,r)
  let free=maxRadius
  const j=level(y-.01)
  for(let i=cell(x-maxRadius);i<=cell(x+maxRadius);i++){
    const dx=max(0,abs(center(i)-x)-S*.5)
    for(let k=cell(z-maxRadius);k<=cell(z+maxRadius);k++){
      const dz=max(0,abs(center(k)-z)-S*.5)
      if(dx*dx+dz*dz>=free*free)continue
      const foot=world.read(i,j,k)
      if(water?foot>=0||world.read(i,j+1,k)>=0:
         foot<0||foot===13||world.read(i,j+1,k)>=0||world.read(i,j+2,k)>=0)free=hypot(dx,dz)
    }
  }
  return free
}
function resident(world,id,x,z,seed,scale=1,guaranteed=false) {
  const model=species[id],{mode,size}=model
  const wet=mode==='swim'||mode==='fish'
  const flying=mode==='fly',hover=mode==='hover'
  const ground=world.ground(x,z)
  let base=ground,r=0,speed=0
  if(flying){
    r=id===36?3.5:7+seed*3
    for(let i=0;i<16;i++){
      const a=i*tau/16
      base=max(base,world.ground(x+r*sin(a),z+r*.64*cos(a)))
    }
    base=max(base,0)+(id===36?1.54:id===37?5.3:9+seed*4)
    speed=2.5+seed*1.2
  }else if(hover){
    base=max(0,ground)+(id===44?.73:1.04+seed*.57)
    r=min(.68+seed*.61,max(0,world.clearing(x,z,2.4)-.85))
    speed=.47+seed*.46
  }else{
    if(!guaranteed&&(wet?ground>=0:ground<0))return null
    if(wet)base=mode==='fish'?-.14:.028
    const radius=room(world,x,z,wet,base,wet?3.7:3.3)
    const clearance=min(1.13,size*scale*.38)
    if(radius<clearance+.23&&!guaranteed)return null
    r=min(max(0,radius-clearance),wet?1.45+seed*.95:1.12+seed*.98)
    if(guaranteed&&id===25)r=min(r,1.16)
    if(id===31)r=min(r,.92)
    if(id===23)r=min(r,.31)
    speed=min(r*.7,(wet?.48:.35)+size*.15)
    if(id===48||id===49)speed*=.35
  }
  return {model,scale,seed,x,z,base,r,speed,wet,flying,hover,local:seed*34,age:0,
    px:x,py:base,pz:z,yaw:0,move:0,phase:0,watch:0}
}

// Path length drives the feet. A smooth stop at each grazing spot leaves
// the ears, neck and tail free to animate while the feet are planted.
function advance(a,dt){
  a.age+=dt
  a.watch=max(0,a.watch-dt)
  const rest=a.wet||a.flying||a.hover?1:T.MathUtils.smoothstep(sin(a.age*.66+a.seed*42),-.64,.17)
  const pace=rest*(1-T.MathUtils.smoothstep(a.watch,0,1)*(a.flying?.98:.955))
  a.local+=dt*pace
  const angle=a.seed*tau+a.local*a.speed/max(.01,a.r)
  const stretch=a.flying?.64:.72
  const wave=sin(angle),rise=cos(angle)
  a.px=a.x+a.r*wave
  a.pz=a.z+a.r*stretch*rise
  a.py=a.base
  a.yaw=Math.atan2(rise,-wave*stretch)
  a.move=a.r>0?pace:0
  a.phase=a.local*a.speed*tau/max(.48,a.model.size*.76)
  if(a.wet)a.py+=.024*sin(a.age*2.7+a.seed*12)
  if(a.flying)a.py+=.53*sin(angle*2.0)+.084*sin(a.age*3)
  if(a.hover)a.py+=.19*sin(a.age*2.9+a.seed*12)+.07*sin(angle*3)
}

// Keep familiar species in the middle distance, where the insects are
// already too small to see. Members of a group share a habitat, but have
// their own gait, size, resting places and constrained paths.
const social=new Set([1,2,10,11,12,13,14,18,19,20,24,25,26,27,30,31,32,35,37,43,45])
const skyBirds=[[37,34,33],[38,40],[35,36,37],[39,40],[33,38,40]]
function neighbors(world,i,k,x,z,first){
  const next=[]
  const dice=seed=>hash(i,k,seed)
  const family=first&&social.has(first.model.id)&&dice(8201)<.64
  const trials=family?2:1
  for(let n=0;n<trials;n++){
    for(let j=0;j<5;j++){
      const seed=n*23+j
      const u=center(cell(x+(dice(8400+seed)-.5)*16))
      const v=center(cell(z+(dice(8500+seed)-.5)*16))
      if(!world.inRange(cell(u),cell(v)))continue
      const area=zone(u,v)
      if(area===3&&lava(u,v))continue
      const h=world.ground(u,v)
      const id=family?first.model.id:localSpecies(u,h,v,area,dice(8600+seed))
      if(family&&area!==zone(first.x,first.z))continue
      const scale=family?.59+.26*dice(8700+seed):.83+dice(8700+seed)*.24
      const a=resident(world,id,u,v,dice(8800+seed),scale)
      if(!a)continue
      const near=b=>b&&abs(b.base-a.base)<2&&hypot(b.x-u,b.z-v)<b.r+a.r+(b.model.size+a.model.size)*.4
      if(near(first)||next.some(near))continue
      next.push(a)
      break
    }
  }
  // Flocks also make the skyline readable above steep or densely wooded
  // terrain where there is not enough flat ground for a herd.
  if(dice(8101)<.18||(!next.length&&!first)){
    const id=at(skyBirds[zone(x,z)],dice(8102))
    const bird=resident(world,id,x,z,dice(8103),.92)
    next.push(bird)
    if(dice(8104)<.52){
      const other=resident(world,id,x+2.6,z-1.6,dice(8103),.74)
      other.base=max(other.base,bird.base+1.25)
      other.age=.51
      next.push(other)
    }
  }
  return next
}

function ranges(world){
  const featured=new Map(),cells=new Map()
  // Smaller members of the family follow the same swimming arc.
  const companions=[[25,1.72,1.32,.56],[25,2.14,1.93,.48],[26,-2.46,-10.65,.85],
    [31,4.14,7.23,.72],[31,2.47,6.78,.59],[37,7.7,-18,.71],[37,3.8,-19,.72]]
  const extra=companions.map(([id,x,z,scale])=>({id,x,z,scale}))
  const homes=[...species,...extra]
  function load(cx,cz){
    for(const [key,a] of featured)if(hypot(a.x-cx,a.z-cz)>reach+12)featured.delete(key)
    for(const [key,cell] of cells)if(hypot(cell.x-cx,cell.z-cz)>reach+pitch)cells.delete(key)
    for(const [n,{id,x,z,scale}] of homes.entries()){
      if(featured.has(n)||hypot(x-cx,z-cz)>reach)continue
      const animal=resident(world,id,x,z,hash(id,91,4832),scale,true)
      advance(animal,0)
      featured.set(n,animal)
    }
    for(let i=Math.floor((cx-reach)/pitch);i<=Math.floor((cx+reach)/pitch);i++)
      for(let k=Math.floor((cz-reach)/pitch);k<=Math.floor((cz+reach)/pitch);k++){
        const key=i*65536+k,x=(i+.5)*pitch,z=(k+.5)*pitch
        if(cells.has(key)||hypot(x-cx,z-cz)>reach)continue
        const entry={x,z,animal:null,neighbors:[]}
        cells.set(key,entry)
        if(hypot(x,z)<48||!world.inRange(cell(x),cell(z)))continue
        const trials=hash(i,k,563)<.26?0:6
        for(let trial=0;trial<trials;trial++){
          const u=center(cell(x+(hash(i,k,640+trial)-.5)*12))
          const v=center(cell(z+(hash(i,k,750+trial)-.5)*12))
          if(!world.inRange(cell(u),cell(v))||homes.some(a=>(a.x-u)**2+(a.z-v)**2<7.5**2))continue
          const area=zone(u,v)
          if(area===3&&lava(u,v))continue
          const id=localSpecies(u,world.ground(u,v),v,area,hash(i,k,742+trial))
          const a=resident(world,id,u,v,hash(i,k,863),.86+hash(i,k,854)*.21)
          if(!a)continue
          entry.animal=a
          advance(a,0)
          break
        }
        entry.neighbors=neighbors(world,i,k,x,z,entry.animal)
      }
  }
  return {featured,cells,load}
}

// One dynamic box batch for all poses. Instance buffers are reused even
// across trips. Wildlife never invalidates the static terrain shadow map.
function flock(scene){
  const limit=8192,root=new T.Object3D(),part=new T.Object3D()
  const color=new T.Color(),palette=new Map()
  function batch(geometry,material,count,name){
    const object=new T.InstancedMesh(geometry,material,count)
    object.instanceMatrix.setUsage(T.DynamicDrawUsage)
    object.frustumCulled=false
    object.name=name
    scene.add(object)
    return object
  }
  const cube=new T.BoxGeometry()
  const colors=[]
  for(let i=0;i<cube.attributes.position.count;i++){
    const v=cube.attributes.position.getY(i)>.1?1:.73
    colors.push(v,v,v)
  }
  cube.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const animals=batch(cube,material('fur'),limit,'Wildlife')
  animals.receiveShadow=true
  animals.setColorAt(0,color)
  animals.instanceColor.setUsage(T.DynamicDrawUsage)
  const data=new Uint8Array(32*32*4)
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const r=hypot(x-15.5,y-15.5)/15.5
    data.set([255,255,255,255*(1-T.MathUtils.smoothstep(r,.18,.99))],(y*32+x)*4)
  }
  const shade=new T.DataTexture(data,32,32)
  shade.magFilter=T.LinearFilter
  shade.needsUpdate=true
  const dim=new T.MeshBasicMaterial({map:shade,transparent:true,opacity:.47,color:0x241f26,depthWrite:false})
  const shadows=batch(new T.CircleGeometry(1,12),dim,256,'Foot shadows')
  const foam=new T.MeshBasicMaterial({transparent:true,opacity:.44,color:0xc2ffff,depthWrite:false})
  const wakes=batch(new T.RingGeometry(.963,1,25),foam,512,'Ripples')
  wakes.renderOrder=2
  const basis=root.matrix.elements,matrices=animals.instanceMatrix.array
  const joint=new T.Matrix4(),angles=new T.Euler(),rotation=new T.Quaternion()
  const identity=new T.Matrix4().elements
  // The head, feathers and facial markings often share a joint rotation.
  // Cache its unscaled basis, then apply each box's own dimensions.
  function axis(offset,x,y,z){
    // Keep the homogeneous term to match Three's signed zeros as well.
    matrices[offset]=basis[0]*x+basis[4]*y+basis[8]*z+basis[12]*0
    matrices[offset+1]=basis[1]*x+basis[5]*y+basis[9]*z+basis[13]*0
    matrices[offset+2]=basis[2]*x+basis[6]*y+basis[10]*z+basis[14]*0
  }
  function box(x,y,z,w,h,d,rgb,rx=0,ry=0,rz=0){
    const n=animals.count++,i=n*16
    // Write only the affine columns. InstancedMesh initialises every
    // matrix to identity, and its bottom row never changes.
    let b=identity
    if(rx!==0||ry!==0||rz!==0){
      const order=part.rotation.order
      if(rx!==angles.x||ry!==angles.y||rz!==angles.z||order!==angles.order){
        angles.set(rx,ry,rz,order)
        joint.makeRotationFromQuaternion(rotation.setFromEuler(angles))
      }
      b=joint.elements
    }
    axis(i,b[0]*w,b[1]*w,b[2]*w)
    axis(i+4,b[4]*h,b[5]*h,b[6]*h)
    axis(i+8,b[8]*d,b[9]*d,b[10]*d)
    matrices[i+12]=basis[0]*x+basis[4]*y+basis[8]*z+basis[12]
    matrices[i+13]=basis[1]*x+basis[5]*y+basis[9]*z+basis[13]
    matrices[i+14]=basis[2]*x+basis[6]*y+basis[10]*z+basis[14]
    let tone=palette.get(rgb)
    if(!tone){
      // Preserve the feather and coat markings even under the bright alpine sun.
      tone=new T.Color(rgb)
      const luma=.3*tone.r+.58*tone.g+.12*tone.b
      palette.set(rgb,tone.multiplyScalar(1.09-.48*T.MathUtils.smoothstep(luma,.28,.97)))
    }
    animals.setColorAt(n,tone)
  }
  const params={box,time:0,phase:0,move:0}
  function draw(a,visibility=1){
    if(animals.count>limit-110)return
    const {model,age,px,py,pz,yaw}=a
    const scale=a.scale*visibility
    root.position.set(px,py,pz)
    root.rotation.set(0,yaw,a.flying?-.135*a.move:0,'YXZ')
    root.scale.setScalar(scale)
    root.updateMatrix()
    params.time=age+a.seed*30
    params.phase=a.phase
    params.move=a.move
    model.draw(params)
    if(model.mode==='walk'&&shadows.count<shadows.instanceMatrix.count){
      part.position.set(px,py+.012,pz)
      part.rotation.set(-Math.PI/2,yaw,0,'YXZ')
      part.scale.set(model.width*scale*.89,model.length*scale*.57,1)
      part.updateMatrix()
      shadows.setMatrixAt(shadows.count++,part.matrix)
    }else if(model.mode==='swim'&&wakes.count+2<=wakes.instanceMatrix.count){
      for(let j=0;j<2;j++){
        const u=(.38*age+a.seed+j*.5)%1
        const r=(.38+.44*u)*model.size*scale
        part.position.set(px-sin(yaw)*r*.35,.011,pz-cos(yaw)*r*.35)
        part.rotation.set(-Math.PI/2,yaw,0,'YXZ')
        part.scale.set(.65*r,r,1)
        part.updateMatrix()
        wakes.setMatrixAt(wakes.count++,part.matrix)
      }
    }
  }
  // Only upload the active prefix of each reused instance buffer.
  function upload(attribute,count){
    attribute.clearUpdateRanges()
    attribute.addUpdateRange(0,count*attribute.itemSize)
    attribute.needsUpdate=true
  }
  const groups=[animals,shadows,wakes]
  return {draw,begin(){for(const g of groups)g.count=0},end(){
    for(const g of groups){
      g.visible=g.count>0
      if(g.visible)upload(g.instanceMatrix,g.count)
    }
    if(animals.visible)upload(animals.instanceColor,animals.count)
  }}
}

// Pick a clear three-quarter view. Prefer the lit side and check for trees
// and ridges between the subject and the visitor, including on narrow screens.
function viewpoint(world,a,aspect){
  const {model,px,py,pz,yaw}=a
  const size=model.size
  const reach=max(model.high-model.low,size*(a.flying||a.hover?.95:.82))
  const radius=max(1.25,reach*1.52)*(aspect<.72?min(1.48,.72/aspect):1)
  const target=py+(model.high+model.low)*.5
  const site={x:px,z:pz,name:model.name}
  let choice,best=-Infinity
  for(const delta of [-.89,.89,-1.23,1.23,-.53,.53,-1.63,1.63]){
    const theta=yaw+delta,dx=radius*sin(theta),dz=radius*cos(theta)
    let eye=max(.8,target+radius*(model.mode==='fish'?1.05:a.wet?.42:a.flying?.2:.32))
    let score=-sin(theta)*.67-cos(theta)*.25-abs(abs(delta)-(a.flying?.63:.89))*1.4
    for(let i=1;i<=7;i++){
      const t=i/7,x=px+dx*t,z=pz+dz*t
      eye=max(eye,target+(world.ground(x,z)+(i===7?1.67:.1)-target)/t)
      if(!a.flying)score-=max(0,.84-world.clearing(x,z,1))*.8
    }
    score-=(eye-target)/radius*2
    if(score>best){
      choice={x:px+dx,z:pz+dz,y:eye,target,site}
      best=score
    }
  }
  return choice
}

export function wildlife(scene,world){
  const {featured,cells,load}=ranges(world)
  const batch=flock(scene),small=smallWildlife(world)
  const frustum=new T.Frustum(),matrix=new T.Matrix4(),sphere=new T.Sphere()
  let cull=false
  // The lake pass needs anything reflected across the Y=0 plane. Test both
  // images before paying for the articulated pose and per-part matrices.
  function visible(x,y,z,r){
    if(!cull)return true
    sphere.center.set(x,y,z)
    sphere.radius=r
    if(frustum.intersectsSphere(sphere))return true
    sphere.center.y=-y
    return frustum.intersectsSphere(sphere)
  }
  function show(a,dt,eye,extra=false){
    advance(a,dt)
    if(!visible(a.px,a.py,a.pz,a.model.size*a.scale+.85))return
    if(!extra)return batch.draw(a)
    const d=hypot(a.px-eye.x,a.py-(eye.y??0),a.pz-eye.z)
    const size=a.scale*a.model.size
    const reveal=T.MathUtils.smoothstep(d,size*.68+.35,size+1.1)*(1-T.MathUtils.smoothstep(d,48,59))
    if(reveal>0)batch.draw(a,reveal)
  }
  let cx=Infinity,cz=Infinity,previous
  function visit(id,aspect){
    const {x,z}=species[id]
    world.stream(x,z,true)
    load(x,z)
    const a=featured.get(id)
    a.watch=5.5
    return viewpoint(world,a,aspect)
  }
  function update(time,camera){
    const {x,z}=camera.position,dt=previous===undefined?0:max(0,min(time-previous,.09))
    previous=time
    if(hypot(x-cx,z-cz)>5){cx=x;cz=z;load(x,z)}
    cull=!!camera.isCamera
    if(cull){
      camera.updateMatrixWorld()
      matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      frustum.setFromProjectionMatrix(matrix,camera.coordinateSystem)
    }
    batch.begin()
    for(const a of featured.values())show(a,dt,camera.position)
    for(const {animal} of cells.values())if(animal)show(animal,dt,camera.position)
    for(const {neighbors} of cells.values())for(const a of neighbors)show(a,dt,camera.position,true)
    if(Number.isFinite(camera.position.y))small.update(time,camera.position,visible,batch.draw)
    batch.end()
  }
  return {visit,update}
}
