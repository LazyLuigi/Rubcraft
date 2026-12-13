import {hash} from './atlas.js'
import {pick,random} from './blocks.js'

// Island ownership uses absolute chunk coordinates. A one-column border
// keeps the hanging rock and its exposed faces in the same sector.
const skins=[
  [0,2,0x597390,0x8dbbe7,0x5bddff,0xaedc39],
  [0,2,0x63586e,0x908497,0xff85c4,0xe37584],
  [9,2,0x607492,0xafccec,0x7addff,0xd1efff],
  [10,14,0xab5537,0xea9d55,0xffcc66,0xbd8639],
  [0,2,0x586679,0x927ea2,0xcc8dff,0x689a35]
]
export function makeIsland(ci,ck,n,base,settled){
  const u=ci*n,v=ck*n
  const rng=random(hash(ci,ck,7142)*4294967296)
  const style=Math.floor(rng()*skins.length)
  const [cap,core]=skins[style]
  const rx=settled?11:5+rng()*6,rz=settled?11:Math.min(11,rx*(.71+.51*rng()))
  const twist=6.28*rng(),depth=rx*(.69+rng()*.69)
  const lo=new Int16Array(n*n).fill(-1),hi=new Int16Array(n*n).fill(-1)
  let mountain=0
  for(let i=1;i<n-1;i++)for(let k=1;k<n-1;k++) mountain=Math.max(mountain,base(u+i,v+k))
  const level=Math.max(mountain+Math.ceil(depth)+19,Math.floor(43+37*rng()))
  for(let i=1;i<n-1;i++)for(let k=1;k<n-1;k++){
    const dx=i+.5-n/2,dz=k+.5-n/2
    const a=Math.atan2(dz,dx),r=Math.hypot(dx/rx,dz/rz)
    const irregular=.083*Math.sin(a*3+twist)+.055*Math.cos(a*5-twist)+.076*(rng()-.5)
    let ridge=1-r+irregular
    if(settled) ridge=Math.max(ridge,1-Math.max(Math.abs(dx),Math.abs(dz))/9.2)
    if(ridge<0)continue
    const t=k*n+i
    hi[t]=level+(settled?0:Math.floor(1.7*ridge+Math.cos(dx*.58+twist)*.71+.61*Math.sin(dz*.75)))
    lo[t]=hi[t]-1-Math.floor(depth*Math.pow(ridge,1.48)+rng()*2.2)
  }
  return {lo,hi,level,style,cap,core,settled}
}

export function paintIsland(b,sky,i0,k0,n,world){
  const {center,top,read}=world
  const {hi,lo,style,settled}=sky
  const [, , rock,tip,crystal,crown]=skins[style]
  const rng=random(hash(i0,k0,5472)*4294967296)
  const {box}=b
  let trees=[]
  for(let i=1;i<n-1;i++)for(let k=1;k<n-1;k++){
    const t=k*n+i,h=hi[t]
    if(h<0)continue
    const a=i0+i,c=k0+k,x=center(a),z=center(c),y=top(h),low=top(lo[t]-1)
    const border=hi[t-1]<0||hi[t+1]<0||hi[t+n]<0||hi[t-n]<0
    // Each column consumes its own stream, including when a block was mined.
    const dice=random(rng()*4294967296)
    if(read(a,lo[t],c)>=0 && dice()<.32) {
      const w=.23+dice()*.52,len=.36+dice()**2*2.7
      box(x,low-len*.41,z,w,len,w,pick(dice,[rock,tip,rock]),'stone')
      if(dice()<.37) {
        box(x,low-len*1.02,z,w*.45,len*.38,w*.45,crystal,'glow',0,.75)
        box(x,low-len*1.23,z,w*.22,len*.17,w*.22,crystal,'glow',0,.75)
      }
    }
    if(read(a,h,c)!==sky.cap||read(a,h+1,c)>=0)continue
    if(border){
      const dx=hi[t-1]<0?-.44:hi[t+1]<0?.44:0,dz=hi[t-n]<0?-.44:hi[t+n]<0?.44:0
      if(dice()<.39) {
        const len=2+Math.floor(dice()*12)
        for(let l=0;l<len;l++){
          const w=.24-.009*l
          const color=style===2?0xa9d6ff:style===3?0xe2a451:pick(dice,[0x417136,0x4c7326,0x8eb530])
          box(x+dx+.065*Math.sin(l),y-l*.34,z+dz,w,.4,w,color,'leaf')
          if(dice()<.21)box(x+dx*1.3,y-l*.34,z+dz*1.3,.16,.17,.16,crystal,'glow')
        }
      }
      if(dice()<.56)box(x,y+.13,z,.59,dice()*.61+.2,.57,crown,'leaf')
    }
    if(settled)continue
    if(dice()<.052&&trees.length<4&&trees.every(p=>Math.hypot(p[0]-x,p[1]-z)>2.7)){
      trees.push([x,z])
      const s=1.9+dice()*2.8
      box(x,y+s*.42,z,s*.128,s*.87,s*.128,0x644436,'bark')
      if(style===3){
        for(let j=0;j<7;j++){
          const angle=6.28*j/7
          box(x+Math.cos(angle)*.74,y+s*.88,z+Math.sin(angle)*.74,2.1,.37,.45,0x95ae43,'leaf',0,-angle,.18)
        }
      } else {
        for(let j=0;j<19;j++){
          const a=j*2.38,r=(1-j/19)*s*.36,w=s*(.21+dice()*.23)
          const tint=style===1?pick(dice,[0xff8493,0xffc7c9,0xc35375]):style===2?pick(dice,[0xcbeaff,0x407169,0x6da2aa]):pick(dice,[crown,0x518537,0x76a931])
          box(x+Math.cos(a)*r,y+s*(.7+j*.023),z+Math.sin(a)*r,w,w*.72,w,tint,'leaf')
        }
      }
    } else if(dice()<.085) {
      const scale=.31+dice()*.79
      for(let j=-1;j<=1;j++){
        const s=j===0?scale:scale*.65
        box(x+j*.18,y+s*.44,z,.19,s,.18,crystal,'glow',0,.48,-j*.31)
        box(x+j*.26,y+s*.96,z,.112,.14,.12,0xfff9d1,'glow')
      }
    } else if(dice()<.26){
      for(let j=-1;j<=1;j++) box(x+.1*j,y+.095,z,.042,.28,.05,crown,'leaf',0,0,-.3*j)
      box(x,y+.24,z,.18,.1,.18,dice()<.5?0xffbe5c:0xffe6f4)
    }
  }
}
