import * as T from 'three/webgpu'
import {makeBatch,random,pick} from './blocks.js'
import {center,top} from './terrain.js'
import {addNature} from './nature.js'
import {skyColor} from './light.js'
import {cloudField} from './clouds.js'

export function landscape(scene,world,glow,skyRoot) {
  const rand=random(38139)
  const between=(a,b)=>a+(b-a)*rand()
  const front=makeBatch(),far=makeBatch()
  let target=front
  const nature=addNature(scene,{box:(...params)=>target.box(...params)},makeBatch,random(226))
  const {pine,cherry,meadow,lily}=nature
  const plants=[]
  const cliffs=[0x636e76,0x6a7074,0x545e69,0x7d848a,0x83827f,0x928c81]
  const moss=[0x6f942f,0x62812d,0x85a72d,0x55742c]
  nature.hero()
  for(let i=-40;i<40;i++) for(let k=-50;k<40;k++) {
    const x=center(i),z=center(k),y=top(world.base(i,k))
    if(y<0 || (x>8&&x<20&&z>-15&&z<-8)) continue
    const dist=Math.hypot(x,z-12)
    if(dist<1.6 || (x>16 && z>-12 && z<-9) || (x>3.5 && x<8.7 && z<-4.4 && z>-10.9)) continue
    if(rand()<(dist<8?.92:dist<19?.47:.19)) {
      world.decorate(i,k,batch=>{
        target=batch
        const n=dist<9?Math.ceil(rand()*3):1
        for(let l=0;l<n;l++) meadow(x+between(-.27,.27),y,z+between(-.27,.27),rand()<.31)
      })
    }
    if(dist<11 || rand()>.063 || (z<-26&&z>-39&&Math.abs(x-3)<6.2) || (z<-7&&z>-15&&x>5&&x<11) || (z<0&&z>-11&&x<-6&&x>-14) || (x>6&&x<21&&z>-18&&z<-7) || (x<-6&&z<-8&&z>-25&&x>-22)) continue
    if(plants.every(t=>Math.hypot(t[0]-x,t[1]-z)>2.35)) plants.push([x,z])
  }
  target=front
  for(const [x,z] of plants) {
    const y=world.ground(x,z),h=between(2.4,6.6)*(z<-34&&Math.abs(x-3)<6?.46:1)
    if(rand()<.078) cherry(x,y,z,h*.69)
    else pine(x,y,z,h,Math.hypot(x,z-12)<26)
  }
  for(const [x,z,h] of [[-10.85,-3.55,3.92],[-6.2,-17.5,2.9],[9.2,-16.2,3.25],[22.7,-8,3.8],[5.3,18.3,4.7]]) {
    if(world.ground(x,z)>0) cherry(x,world.ground(x,z),z,h)
  }
  for(const [x,z,h] of [[-4,-23,4.5],[-8,-18,3.3],[-13,-7,4.6],[-13,-5,3.9],[7.8,-13.6,4.9],[9.6,-16.2,6],[19.9,-12,6.8]]) {
    if(world.ground(x,z)>0) pine(x,world.ground(x,z),z,h)
  }
  for(const [x,z,f=true] of [[-1.42,.3],[-.44,.05],[-1.95,-.26,false],[3.23,3.29],[3.9,3,false],
    [-3.6,-4.5],[-2.63,-4.3,false],[10.6,-2.5],[11.52,-2.38,false],[12.35,-2.7],[11.6,-3.49],
    [5.3,-9.2],[-8,-10],[-7.6,-10.65,false],[8,6],[7,6.1,false],[7.3,5.3]]) lily(x,z,f)
  for(let j=0;j<52;j++) {
    const x=between(-10,22),z=between(-31,11)
    if(Math.hypot(x,z-10)>18 && world.ground(x,z)<0) lily(x,z,rand()<.6)
  }
  const accents=random(937)
  for(const [x,z,count] of [[-2.7,8.7,5],[-3.4,8.05,4],[-3.8,7.3,6],[-4.5,6.2,6],[-2.2,6.9,4],[-1.3,8.4,4],[-2.25,8.7,3],[-1.05,9.3,2],[-1.8,9.7,2]]) {
    for(let n=0;n<count;n++){
      const a=x+(accents()-.5)*.81,b=z+(accents()-.5)*.78
      const y=world.ground(a,b)
      if(y>0) world.decorate(Math.floor(a/.8),Math.floor(b/.8),batch=>{
        target=batch
        meadow(a,y,b,n%2===0)
      })
    }
  }
  target=front
  for(let i=0;i<62;i++) {
    const x=accents()*8.3-3.4,z=accents()*5.5+1.6
    const bottom=world.ground(x,z)
    if(bottom>-.45) continue
    const w=accents()**2*.72+.16
    front.box(x,bottom+w*.18,z,w,w*.93,w,pick(accents,[0x948672,0x758080,0x998b79]),'stone')
  }
  const falls=[],mist=[]
  const spray=random(997)
  const stream=makeBatch()
  const fall=(x,z,h,w)=>{
    for(let i=0;i<28;i++) {
      const t=i/27
      const xx=x+w*(t-.5), zz=z+Math.sin(t*7)*.09
      const dx=w/24
      const col=pick(rand,[0x8bc4e0,0xadd7ed,0x6facc6,0xc0e2f4,0x9cc9df])
      // Ballistic ribbons. Horizontal velocity stays nearly constant while
      // gravity accelerates the stream over the lip and into the pool.
      const throwZ=1.38+spray()*.43
      for(let m=0;m<13;m++) {
        const f=m/13,g=(m+1)/13
        const rise=h*(g*g-f*f), run=throwZ*(g-f)
        stream.box(xx,h*(1-(f*f+g*g)*.5),zz+throwZ*(f+g)*.5,
          dx*(1+.4*g),Math.hypot(run,rise)+.04,.086,col,'plain',-Math.atan2(run,rise))
      }
      front.box(xx,h-.05,zz-.46,dx,.16,1.08,col)
      for(let j=0;j<4;j++) falls.push({x:xx,z:zz+.08,throwZ:throwZ+between(.1,.24),h,
        dx:dx*between(.26,.97),dy:between(.24,1.77),speed:between(.55,.87),offset:rand()})
    }
    z+=1.55
    for(let n=0;n<18;n++) {
      const px=x+(spray()-.5)*w*1.72, pz=z+spray()*1.8
      const vapor=glow(px,.1,pz,2.7,0xa9d2ec,.17)
      vapor.material.blending=T.NormalBlending
      mist.push({vapor,x:px,z:pz,offset:spray(),v:.28+spray()*.31})
    }
    for(let n=0;n<12;n++) glow(x+between(-w,w),between(.1,.92),z+between(.2,.8),between(1.9,4.7),0xc9f0ff,.11)
    for(let n=0;n<135;n++) {
      const size=between(.04,.25)
      front.box(x+between(-w*.8,w*.8),rand()**3*.38,z+rand()**2*.91,size,size*.56,size,0xdbf8ff,undefined,rand(),rand(),rand())
    }
  }
  // The headwaters flow down the stepped basalt wall on the west bank.
  for(let i=0;i<44;i++) {
    const x=-29+i*.5
    const section=x<-14?1:0
    const height=section?10.3:7.6
    const h=height+between(-.9,1.24)+Math.cos(x*1.73)*.57 - Math.max(0,12+x)*.84
    const z=-20.8+Math.sin(x*.65)*.63
    const river=Math.abs(x+17.6)<1.46||Math.abs(x+11.9)<1.25
    const edge=river?-20.45:z+between(-.2,.89)
    const cap=river?height-.2:h
    front.box(x,cap*.5-.53,edge-3,.54,cap+1,6,pick(rand,cliffs),'stone')
    front.box(x,cap-.04,edge-3,.56,.27,6.04,pick(rand,moss),'grass')
    if(!river) {
      for(let j=0;j<20;j++){
        const w=.08+.27*accents(), shrub=accents()>.64
        const yy=shrub?cap+.24-1.6*accents()**2:accents()*cap
        front.box(x+accents()*.51-.26,yy,edge+.22,w,w*(.91+accents()*2.2),.59,
          shrub?pick(accents,moss):pick(accents,cliffs),shrub?'leaf':'stone')
      }
      if(accents()<.8 && (x<-11 || x>-8.9)) {
        const height=1.65+accents()*2.45
        const tint=pick(accents,[0x485f21,0x325635,0x507433])
        for(let l=0;l<5;l++) {
          const w=(1-l*.18)*height*.33
          front.box(x,cap+height*(.18*l+.2),edge-.5,w*.9,height*.24,w*.88,tint,'leaf')
        }
      }
    }
    for(let n=0;n<(river?0:5);n++){
      const extent=between(.14,.79)
      const hh=between(.17,.95)*h
      front.box(x,hh*.5,edge+.13+rand()*.36,.51,hh,extent,pick(rand,cliffs),'stone')
      if(rand()<.57) front.box(x,hh,edge+.33,.52,.13,extent+.09,pick(rand,moss),'leaf')
    }
    if(!river && rand()<.52 && (x<-12 || x>-9)) pine(x,cap,z-between(.6,3),between(1.7,3.3),true)
  }
  fall(-17.6,-19.81,10.3,2.35)
  fall(-11.9,-19.81,7.6,1.74)
  const sheets=stream.build(false,false)
  for(const mesh of sheets.children) {
    mesh.material=new T.MeshBasicMaterial({transparent:true,opacity:.58,depthWrite:false})
    mesh.renderOrder=1
  }
  scene.add(sheets)
  const cascade=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.59,color:0xe5faff,depthWrite:false}),falls.length)
  cascade.frustumCulled=false
  cascade.renderOrder=2
  scene.add(cascade)
  const drop=new T.Object3D()

  target=far
  // A small drifting orchard gives the skyline its silhouette.
  const island=(x,y,z,scale)=>{
    for(let i=-5;i<=5;i++) for(let k=-5;k<=5;k++) {
      const d=Math.hypot(i,k)+between(-.56,.54)
      if(d>5.28) continue
      const h=(.6+(1-d/6)**1.37*5.7+rand()*.9)*scale
      const a=x+i*.73*scale, b=z+k*.73*scale
      far.box(a,y-h*.5,b,.76*scale,h,.76*scale,pick(rand,cliffs),'stone')
      far.box(a,y+.14*scale,b,.77*scale,.31*scale,.77*scale,pick(rand,moss),'grass')
      if(d>3.5 && rand()<.3) pine(a,y+.25*scale,b,between(.7,1.82)*scale,false)
      if(d>4.5 && rand()<.46) far.box(a,y-scale,b,.21*scale,between(2.2,4.2)*scale,.23*scale,0x638d37,'leaf')
    }
    cherry(x,y+.28*scale,z,3.56*scale)
    for(let i=0;i<6;i++) {
      const a=x+between(-3.2,-1.7)*scale
      const length=(9.4+Math.sin(i*31.7)*2.1)*scale
      for(let j=0;j<12;j++) {
        const t=(j+.5)/12, w=(.095-.079*t)*scale
        far.box(a,y-length*t,z+2.72*scale,w,length/12+.006,w,j<5?0xb0e9fb:0x7dbbe6,'glow')
      }
    }
  }
  island(11.9,21.1,-45,.85)
  island(-41,24,33,1.1)

  const clouds=cloudField(between,skyColor)
  skyRoot.add(clouds.mesh)
  // Shadowed foothills guide the eye towards the break in the hills.
  target=front
  const grove=random(977)
  for(let n=0;n<185;n++){
    const x=grove()*30-14,z=-27-grove()*15
    const y=world.ground(x,z)
    if(y<.3||Math.abs(x-3)<3.15||x<-9&&z>-29) continue
    const h=(grove()**1.25*3.1+1.15)*(.86+.5*Math.min(1,Math.abs(x)*.1))
    if(n%4===0) pine(x,y,z,h,true)
    else {
      const r=h*.15
      front.box(x,y+.41*h,z,r*.35,h*.82,r*.35,0x563e33,'bark')
      for(let k=0;k<5;k++){
        const w=r*1.85*(1-k*.19)
        front.box(x,y+h*(.33+k*.15),z,w,.19*h,w,pick(grove,[0x234f2e,0x356536,0x477637,0x193e36]),'leaf')
        front.box(x-w*.27,y+h*(.41+k*.15),z,w*.4,h*.081,w*.63,0x739331,'pineTip')
      }
    }
  }
  // Young firs break up the steps of the sunlit bank above the outlet.
  const sapling=random(761)
  for(let n=0;n<325;n++){
    const x=5.8+sapling()*14,z=-29-sapling()*33,y=world.ground(x,z)
    if(y<.3||y>13) continue
    const h=.68+sapling()**1.3*2.7
    const c=pick(sapling,[0x173b38,0x405e3a,0x365235,0x294e34,0x274938])
    front.box(x,y+.28*h,z,h*.071,h*.57,h*.071,0x563e33,'bark')
    for(let k=0;k<5;k++) {
      const r=h*(.41-k*.073)
      front.box(x,y+h*(.29+k*.161),z,r,h*.18,r*.68,c,'leaf')
      front.box(x-r*.11,y+h*(.35+k*.161),z,r*.6,h*.17,r,k>2?0x688330:c,'leaf')
    }
  }
  // Fringes of river stones and sedges break up the shore.
  target=front
  for(const [x,z,r] of [[-7.6,-18.3,2.38],[-15.45,-18.9,1.37],[-12.6,-11.8,1.45],[7.45,-11.8,2.35],[8.65,-7.3,1.83],[16.4,-7.86,1.81],[19.1,-8.4,1.6],[-3.4,4.5,1.3]]) {
    for(let i=0;i<48;i++){
      const a=between(-1,1)*r, b=between(-1,1)*r
      const f=1-Math.hypot(a,b)/r
      if(f<0 || (x+a<8.65 && x+a>3.65 && z+b<-4.4 && z+b>-10.92)) continue
      const h=between(.12,.52)+r*.45*f
      const w=between(.28,.65)
      front.box(x+a,h*.5-.3,z+b,w,h+.6,w,pick(rand,cliffs),'stone')
      if(rand()<.74) {
        front.box(x+a,h,z+b,w+.02,.11,w+.02,pick(rand,moss),'grass')
        if(rand()<.54) meadow(x+a,h+.05,z+b,rand()<.22)
      }
    }
  }
  for(const [x,z,h] of [[-5.95,-22.3,4],[-7.75,-19.8,4.8],[6.1,-35,4.37],[8.1,-15.73,6.84],[-3,-33.5,4.5]]) {
    if(world.ground(x,z)>0) pine(x,world.ground(x,z),z,h)
  }
  for(const [x,z,w] of [[-11.9,-18.6,2.32],[-17.6,-18.67,2.5]]) {
    for(let n=0;n<9;n++) glow(x+between(-1,1)*w,between(.04,.44),z+rand(),between(1.5,3.5),0xd2f3ff,.24)
    for(let n=0;n<20;n++) {
      const t=between(-1,1)
      front.box(x+w*t,.035,z+between(.1,1.28),between(.12,.49),.019,.043,0xbae3fa,'glow',0,t*.32)
    }
  }
  const bank=front.build()
  scene.add(bank, far.build(false,false))
  world.build()
  return time=>{
    clouds.update(skyRoot.position,time)
    if(!scene.visible) return
    nature.update(time)
    for(let i=0;i<falls.length;i++){
      const b=falls[i], t=(b.offset+time*b.speed)%1
      drop.position.set(b.x+.09*t*Math.sin(i+time*3),b.h*(1-t*t),b.z+b.throwZ*t)
      drop.rotation.x=-Math.atan2(b.throwZ,2*b.h*t)
      drop.scale.set(b.dx,b.dy*(.07+.93*t),.035)
      drop.updateMatrix()
      cascade.setMatrixAt(i,drop.matrix)
    }
    cascade.instanceMatrix.needsUpdate=true
    for(const {vapor,x,z,offset,v} of mist) {
      const age=(offset+v*time)%1
      vapor.position.set(x+age*.88,.06+age*1.68,z+age)
      vapor.material.opacity=Math.sin(age*Math.PI)*.34
      vapor.scale.set(2.4+age*2,1.9+age*2.85,1)
    }
  }
}
