import {sin,vec3,positionLocal,positionWorld,diffuseColor} from 'three/tsl'
import {hash,home,ecotype,snowline} from './atlas.js'
import {random,pick,clock,material} from './blocks.js'

const spring=[0x88af3a,0x93bd32,0x9ac73b,0xadd74a]
const bracken=[0xa7b73a,0xb7be40,0xb4bf45,0xa9b63b]
const stone=[0x4c606c,0x677780,0x637681,0x5c6974,0x596771,0x859195]
const snow=[0xe8f1ff,0xfbfbff,0xf5f8ff]
const needles=[0x346039,0x185139,0x456832,0x376033,0x475f24,0x39624a]
const sunlit=[0x719b36,0x80a931,0x609132,0x78a535]
const maple=[0xffb335,0xd95120,0xce5326,0xe4751a,0xf89a29,0xfdda47]
const sakura=[0xeb657b,0xe9858a,0xff9990,0xffb9bb,0xffd0c4]
const flowers=[0xef675b,0xffe6dc,0xffd76c,0xfff9fa,0xac95ff]

const DESERT=1, MARSH=2, SCORCHED=3, MESA=4
const turn=Math.PI*2
const cactus=[0x398453,0x598d39,0x43936c,0x568b44]
const sage=[0x629e78,0x8dbf83,0x40775c,0x6da979]
const ochre=[0xc06440,0xab5541,0xc6734b,0xb95b32,0xd78e55]
const dune=[0xcf9862,0xecc17e,0xe4b374,0xffdb94]
const basalt=[0x352f3f,0x4c4146,0x2e2632,0x605262,0x393042]
const coals=[0xeb4422,0xff771a,0xffb432,0xfd3314]
const willowLeaves=[0x477953,0x537d34,0x35704a,0x5e8c43]
const willowsLight=[0x92be4d,0x82aa3f,0x6bac55,0x61975b]

// Only sparks and fireflies use this material. Their phase follows the
// absolute position, so rebuilding a neighbouring page never resets them.
const spark=material('wildSpark')
const phase=positionLocal.x.mul(1.7).add(positionLocal.z.mul(2.4)).add(clock.mul(1.31))
spark.positionNode=positionLocal.add(vec3(sin(phase).mul(.12),sin(phase.mul(.81)).mul(.16),sin(phase.mul(.63)).mul(.09)))
spark.emissiveNode=diffuseColor.rgb.mul(sin(positionWorld.x.mul(4.1).add(clock.mul(2.9))).mul(2.3).add(3.2))

// A short cuboid from the base to the end of a branch, leaf or palm frond.
function reach(box,x,y,z,a,r,dy,w,d,tint,kind='leaf') {
  box(x+Math.cos(a)*r*.5,y+dy*.5,z+Math.sin(a)*r*.5,
    Math.hypot(r,dy)+w*.2,w,d,tint,kind,0,-a,Math.atan2(dy,r))
}

function conifer(box,x,y,z,h,rng,white) {
  const size=h*(.12+rng()*.085)
  const base=pick(rng,needles), tip=pick(rng,sunlit)
  box(x,y+h*.435,z,h*.058,h*.88,h*.058,0x5b3826,'bark')
  for(let n=0;n<4;n++){
    const r=size*(1-n*.216), b=y+h*(.286+.18*n)
    const col=n===3?tip:n===0?0x234531:base
    const a=1.77*n+rng(),depth=h*(.16-.015*n)
    box(x,b,z,r*1.93,depth,r*.91,col,'leaf',0,a)
    box(x,b+.017*h,z,r*.84,depth,r*2.08,n<2?base:tip,'leaf',0,a)
    box(x+Math.cos(a)*r,b-depth*.27,z-Math.sin(a)*r,r*.48,depth*.84,r*.57,base,'leaf')
    if(white) {
      box(x,b+depth*.54,z,r*1.98,depth*.23,r*.94,0xeff8ff,'leaf',0,a)
      box(x,b+depth*.68,z,r*.87,depth*.23,r*2.09,0xe2edff,'leaf',0,a)
    } else box(x-.46*r,b+depth*.38,z+.49*r,.75*r,depth*.65,.78*r,tip,'leaf')
  }
  box(x,y+h*.932,z,size*.33,h*.16,size*.33,white?0xf9fcff:tip,'leaf')
}

function broadleaf(box,x,y,z,h,rng,palette) {
  box(x,y+.34*h,z,h*.089,h*.69,h*.089,0x583625,'bark')
  const s=h*.37, offset=turn*rng()
  for(let i=0;i<6;i++) {
    const a=offset+2.4*i,r=i===5?0:s*(.58+rng()*.34)
    const dx=Math.cos(a)*r,dz=Math.sin(a)*r
    const b=y+h*(i===5?.89:.58+.18*rng())
    const w=s*(.76+.41*rng())
    if(i<5) reach(box,x,y+.42*h,z,a,r,b-y-.42*h,h*.061,h*.061,0x613326,'bark')
    box(x+dx,b,z+dz,w,w*.69,w,pick(rng,palette),'leaf')
    box(x+dx+w*.33,b+w*.36,z+dz-.16*w,w*.61,w*.45,w*.72,pick(rng,palette),'leaf')
    box(x+dx-w*.39,b-.21*w,z+dz+w*.37,w*.48,w*.52,w*.54,pick(rng,palette),'leaf')
  }
}

function palm(box,x,y,z,h,rng) {
  const a=turn*rng(), dx=Math.cos(a)*h*.047, dz=Math.sin(a)*h*.047
  for(let j=0;j<4;j++) {
    const w=h*(.089-.008*j)
    box(x,y+h*(.114+.22*j),z,w,.239*h,w,j%2?0xa46232:0x905632,'bark')
    if(j<3){x+=dx;z+=dz}
  }
  const b=y+h*.87
  for(let j=0;j<7;j++) {
    const f=a+j*turn/7, r=h*(.145+.062*rng()),up=h*(j%2?.14:.064)
    const tint=pick(rng,sunlit)
    reach(box,x,b,z,f,r,up,h*.061,h*.15,tint)
    reach(box,x+Math.cos(f)*r,b+up,z+Math.sin(f)*r,f,r*.97,-h*.08,h*.053,h*.137,0x63a43d)
    reach(box,x+Math.cos(f)*r*1.97,b+up-h*.08,z+Math.sin(f)*r*1.97,f,r*.51,-h*.14,h*.04,h*.077,0x307443)
  }
  for(const s of [-1,1]) box(x+s*.07*h,b-.056*h,z,h*.071,h*.093,h*.074,0xa86821,'bark')
}

function saguaro(box,x,y,z,h,rng) {
  const c=pick(rng,cactus),w=.17+h*.075
  const a=Math.floor(rng()*4)*Math.PI*.5
  box(x,y+h*.5,z,w,h,w,c,'leaf')
  box(x,y+h*.51,z,w*1.17,h*.98,w*.56,0x629c44,'leaf')
  box(x,y+h*.49,z,w*.51,h*.97,w*1.17,0x4a8453,'leaf')
  for(let j=0;j<2;j++) {
    const f=a+j*(rng()<.22?Math.PI*.5:Math.PI), r=h*(.19+.13*rng())
    const b=y+h*((j===0?.23:.47)+rng()*.13),rise=h*(.17+.24*rng())
    const u=x+Math.cos(f)*r,v=z+Math.sin(f)*r
    reach(box,x,b,z,f,r,0,w*.71,w*.78,c)
    box(u,b+rise*.5-w*.3,v,w*.84,rise+w*.1,w*.84,c,'leaf')
    box(u,b+rise-w*.19,v,w*.73,w*.24,w*.73,0x97ba3c,'leaf')
    if(rng()<.41) box(u,b+rise,v,w*.46,w*.35,w*.48,0xef6c35,'leaf')
  }
  for(let n=0;n<3;n++) {
    const t=a+n*Math.PI*.5
    box(x+Math.cos(t)*w*.58,y+h*(.19+.28*n),z+Math.sin(t)*w*.58,w*.18,w*.13,w*.18,0xeaba6c,'leaf')
  }
  const tint=rng()<.53?0xf25546:0xffae26
  box(x,y+h+w*.14,z,w*.67,w*.28,w*.33,tint,'leaf')
  box(x,y+h+w*.14,z,w*.33,w*.29,w*.67,tint,'leaf')
  box(x,y+h+w*.28,z,w*.22,w*.18,w*.22,0xffc448,'leaf')
}

function willow(box,x,y,z,h,rng) {
  const s=h*.33,a=turn*rng(),b=y+h*.77
  box(x,y+h*.35,z,h*.12,h*.74,h*.12,0x594632,'bark')
  box(x,b,z,s*1.51,h*.39,s*1.41,0x4a7938,'leaf')
  for(let j=0;j<6;j++) {
    const t=j*turn/6+a,r=s*(.72+.35*rng()),c=Math.cos(t),d=Math.sin(t)
    const bx=x+c*r,bz=z+d*r,by=b+(rng()-.48)*s*.66
    if(j%2===0) reach(box,x,y+h*.27,z,t,h*.21,-h*.285,h*.066,h*.089,0x644636,'bark')
    reach(box,x,b-h*.35,z,t,r,by-b+h*.35,h*.071,h*.065,0x4b372a,'bark')
    box(bx,by,bz,s*1.1,s*.63,s*1.08,pick(rng,willowLeaves),'leaf')
    box(bx,by+s*.34,bz,s*.78,s*.4,s*.81,pick(rng,willowsLight),'leaf')
    if(j%2===0) box(bx+c*s*.48,by-s*.32,bz+d*s*.48,s*.36,s*.61,s*.36,0x71a439,'leaf')
    for(let n=0;n<2;n++) {
      const len=h*(.22+.46*rng()),u=bx+c*s*.42-d*n*s*.33,v=bz+d*s*.42+c*n*s*.33
      box(u,by-len*.5,v,s*(n?.075:.21),len,s*(n?.1:.24),pick(rng,n?willowsLight:willowLeaves),'leaf')
    }
    if(j%2===0) box(bx,y+h*(.21+.17*rng()),bz,.061,.061,.061,0xf5ff53,'wildSpark')
  }
}

function reeds(box,x,y,z,rng) {
  for(let j=0;j<3;j++) {
    const h=.52+rng()*.66+Math.max(-y,0),u=x+(rng()-.5)*.49,v=z+(rng()-.5)*.43
    box(u,y+h*.48,v,.047,h,.048,pick(rng,willowsLight),'leaf')
    if(j===0) box(u,y+h,v,.077,.24,.078,0x884530,'bark')
  }
  if(rng()<.22) box(x,.26+rng()+Math.max(y,0),z,.051,.056,.055,0xc5ff73,'wildSpark')
}

function pond(box,x,z,rng) {
  const a=turn*rng(),r=.38+.25*rng()
  box(x,.029,z,r,.038,r*.65,0x6eab48,'leaf',0,a)
  box(x,.031,z,r*.67,.038,r,0x79b548,'leaf',0,a)
  if(rng()>.46) return
  const c=rng()<.57?0xffb4d2:0xfff0e2
  for(let j=0;j<4;j++) reach(box,x,.051,z,a+j*Math.PI/2,r*.24,r*.12,r*.084,r*.16,c)
  box(x,.05+r*.097,z,r*.155,r*.19,r*.15,0xffbd2b,'leaf')
}

function charred(box,x,y,z,h,rng) {
  const a=turn*rng(),w=h*.081
  box(x,y+.32*h,z,w,h*.65,w,0x372930,'bark')
  for(let j=0;j<3;j++) {
    const t=a+j*2.38,l=h*(.16+.15*rng()),rise=h*(.1+.2*rng())
    const b=y+h*(.28+.17*j)
    reach(box,x,b,z,t,l,rise,w*.66,w*.67,0x30222b,'bark')
    const u=x+l*Math.cos(t),v=z+l*Math.sin(t)
    reach(box,u,b+rise,v,t+.69,l*.35,h*.19,w*.4,w*.41,0x211c28,'bark')
    reach(box,u,b+rise,v,t-.42,l*.57,h*.07,w*.31,w*.31,0x443335,'bark')
  }
  for(let j=0;j<3;j++) {
    const t=Math.floor((a+j*1.67)*2/Math.PI)*Math.PI*.5
    const h0=h*(.08+rng()*.31)
    box(x+w*.5*Math.cos(t),y+h0,z+w*.5*Math.sin(t),.039,h*(.05+.14*rng()),.033,pick(rng,coals),'glow')
  }
}

function fumarole(box,x,y,z,h,rng) {
  const a=turn*rng()
  for(let j=0;j<5;j++) {
    const t=a+j*turn/5,s=h*(.29+rng()*.65),r=.19+h*.115
    const u=x+r*Math.cos(t),v=z+r*Math.sin(t)
    box(u,y+s*.42,v,r,s,r,pick(rng,basalt),'stone',0,t)
    if(j%2===0) box(u,y+s*.92,v,r*.67,.047,r*.67,pick(rng,coals),'glow')
  }
  for(let j=0;j<5;j++) {
    const w=.026+rng()*.045
    box(x+(rng()-.5)*.67,y+h*(.87+.67*rng()),z+(rng()-.5)*.67,w,w,w,pick(rng,coals),'wildSpark')
  }
}

function yucca(box,x,y,z,h,rng) {
  const a=turn*rng()
  box(x,y+h*.31,z,h*.125,h*.64,h*.13,0x814832,'bark')
  for(let j=0;j<3;j++) {
    const t=a+j*turn/3,r=j===2?0:h*.34,rise=h*(.17+.12*rng())
    const b=y+h*(.34+j*.12),u=x+r*Math.cos(t),v=z+r*Math.sin(t)
    reach(box,x,b,z,t,r,rise,h*.092,h*.091,0x8f5636,'bark')
    box(u,b+rise,v,h*.21,h*.22,h*.19,0x687638,'leaf')
    for(let n=0;n<4;n++) reach(box,u,b+rise,v,t+n*turn/4,h*.135,h*(.12+.09*rng()),h*.06,h*.059,pick(rng,bracken))
  }
}

function hoodoo(box,x,y,z,h,rng) {
  const w=.36+h*.19, a=turn*rng()
  const widths=[1.33,1,.85,1.08,1.07+rng()*.54]
  for(let n=0;n<5;n++) {
    const s=widths[n]*w
    box(x,y+h*(n*.2+.1),z,s,h*.21,s*.96,n===4?0xdb8852:pick(rng,ochre),'stone',0,a)
  }
  box(x,y+h*1.027,z,w*widths[4]*.9,h*.047,w*widths[4]*.89,0xffbc70,'stone',0,a)
}

function succulent(box,x,y,z,rng) {
  const a=turn*rng(),r=.14+rng()*.12
  for(let n=0;n<5;n++) reach(box,x,y,z,a+n*turn/5,r,r*(.77+.53*rng()),r*.36,r*.47,pick(rng,sage))
  if(rng()<.42) {
    box(x,y+r,z,.033,r*2,.035,0x7d8f44,'leaf')
    box(x,y+2*r,z,r*.61,r*.79,r*.55,0xf87344,'leaf')
  }
}

function forest(box,x,y,z,rng) {
  if(y<.03||y>21) return
  const band=ecotype(x,z)
  const chance=x>-30&&x<40&&z<-38&&z>-80?.815:y>17?.25:band<.28?.6:band<.465?.14:band<.67?.79:.44
  if(rng()>chance) return
  const h=(2.88+3.74*rng())*(y>15?.73:1)
  if((z<-40&&z>-95&&Math.abs(x)<40)||y>11||rng()<(band<.28?.17:band>.67?.22:.93)) {
    conifer(box,x,y,z,h,rng,y>snowline(x,z)-5)
  } else broadleaf(box,x,y,z,h*.75,rng,band<.28?maple:sakura)
}

function canopy(box,zone,x,y,z,rng) {
  if(!zone) return forest(box,x,y,z,rng)
  const roll=rng()
  if(zone===MARSH) {
    if(y>=-.6&&roll<(y<0?.17:.32)) willow(box,x,y,z,4.1+rng()*2.9,rng)
  } else if(y>0) {
    if(zone===DESERT) {
      if(y<2.1&&roll<.4) palm(box,x,y,z,3.8+rng()*3.4,rng)
      else if(roll<.58) saguaro(box,x,y,z,1.41+rng()*2.88,rng)
    } else if(zone===SCORCHED) {
      if(roll<.34) charred(box,x,y,z,2.1+rng()*3.9,rng)
      else if(roll<.61) fumarole(box,x,y,z,.57+rng()*1.23,rng)
    } else if(zone===MESA) {
      if(roll<.25) yucca(box,x,y,z,1.6+rng()*2.01,rng)
      else if(roll<.51) hoodoo(box,x,y,z,1.1+rng()*1.97,rng)
      else if(roll<.66) saguaro(box,x,y,z,1.13+rng()*1.13,rng)
    }
  }
}

function groundCover(box,zone,x,y,z,rng,r,kind) {
  if(zone===MARSH) {
    if(y<0) {
      if(r<(y<-.8?.102:.061)) pond(box,x,z,rng)
      else if(y>-.8&&r<.098) reeds(box,x,y,z,rng)
    } else if(r<.055) reeds(box,x,y,z,rng)
    return
  }
  if(y<0) {
    if(y>-.8&&r<.036) reeds(box,x,y,z,rng)
    return
  }
  if(zone===SCORCHED) {
    const w=.12+rng()*.46
    box(x,y+w*.16,z,w,w*.48,w*.91,pick(rng,basalt),'stone')
    if(r<.052) {
      box(x+w*.38,y+w*.076,z,w*.56,w*.17,w*1.19,pick(rng,coals),'glow',0,rng()*1.24)
      box(x-w*.4,y+w*.27,z+w*.33,w*.36,w*.8,w*.41,pick(rng,basalt),'stone',0,.23,.22)
      if(r<.021) box(x,y+w+.32,z,.043,.058,.043,pick(rng,coals),'wildSpark')
    }
    return
  }
  if(zone===DESERT||zone===MESA) {
    if(r<.022) succulent(box,x,y,z,rng)
    else if(r<.052) {
      for(let j=-1;j<=1;j++) box(x+.07*j,y+.12,z,.051,.31,.043,pick(rng,dune),'leaf',0,0,-j*.52)
    } else {
      const w=.13+rng()*.43
      box(x,y+w*.19,z,w,w*.61,w*.88,pick(rng,zone===MESA?ochre:dune),'stone')
    }
    return
  }
  if(kind!==0||r<.013) {
    if(r<.065) {
      const w=.19+rng()*.47
      box(x,y+w*.16,z,w,w*.48,w*.91,pick(rng,y>23?snow:stone),'stone')
    }
    return
  }
  const band=ecotype(x,z),meadow=band>.28&&band<.465
  if(r>(meadow?.135:.073)) return
  for(let j=0;j<3;j++) {
    const h=.12+rng()*.28
    box(x+(rng()-.5)*.37,y+h*.49,z+(rng()-.5)*.29,.039,h,.041,pick(rng,spring),'leaf',0,0,(rng()-.5)*.55)
  }
  if(r<.033||(meadow&&r<.081)) {
    box(x,y+.19,z,.033,.41,.035,0x69932c,'leaf')
    const tint=pick(rng,flowers)
    box(x,y+.39,z,.158,.074,.071,tint,'leaf')
    box(x,y+.39,z,.071,.074,.158,tint,'leaf')
    box(x,y+.435,z,.052,.04,.05,0xffb11e,'glow')
  }
}

export function woodland(batch,i0,k0,count,terrain,roots) {
  const {box}=batch
  const {height,surface,read,center,zone}=terrain
  let planted=false
  function plant(x,y,z,w,h,d,color,kind,rx,ry,rz){
    if(roots&&!planted)roots.push([x,z])
    planted=true
    box(x,y,z,w,h,d,color,kind,rx,ry,rz)
  }
  // Generate each anchor on an absolute lattice. The page containing its
  // root owns the whole plant even when its branches cross the page border.
  const i1=i0+count,k1=k0+count
  for(let i=Math.floor(i0/6)*6;i<i1;i+=6) for(let k=Math.floor(k0/6)*6;k<k1;k+=6) {
    const rng=random(hash(i,k,512)*4294967296)
    const a=i+Math.floor(rng()*6), b=k+Math.floor(rng()*6)
    if(a<i0||a>=i1||b<k0||b>=k1||home(a,b)||!read(a,b)) continue
    const habitat=zone(a,b),kind=surface(a,b)
    if(kind===13||(!habitat&&kind!==0)) continue
    planted=false
    canopy(plant,habitat,center(a),height(a,b),center(b),rng)
  }
  for(let i=i0;i<i1;i++) for(let k=k0;k<k1;k++) {
    const r=hash(i,k,353)
    if(r>.135||home(i,k)||!read(i,k)) continue
    const kind=surface(i,k)
    if(kind===13) continue
    groundCover(box,zone(i,k),center(i),height(i,k),center(k),random(hash(i,k,13)*4294967296),r,kind)
  }
}
