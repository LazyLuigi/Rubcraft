import {hash,zone,lava} from './atlas.js'
import {random,makeBatch,pick} from './blocks.js'
import {hamlets} from './hamlets.js'
import {sanctuaries} from './sanctuaries.js'
import {frontiers} from './frontiers.js'

export const designs=[...hamlets,...sanctuaries,...frontiers]
export const chapters=[
  ['Hamlets',0,14],['Marshes',14,20],['Sky Islands',20,27],
  ['Desert',27,32],['Volcano',32,36],['Canyons',36,40]
]
// The travel journal refers to a guaranteed example of each landmark.
// Locations are chunk coordinates and quarter-turns, chosen for relief,
// an open approach and the view back to the lake.
export const routes=[
  [-4,3,3],
  [0,3,3],
  [-6,6,0],
  [-7,-4,0],
  [3,0,3],
  [6,-3,0],
  [-10,2,2],
  [-1,6,3],
  [6,2,0],
  [3,7,2],
  [-3,8,2],
  [6,7,3],
  [-9,7,1],
  [1,-9,1],
  [13,3,3],
  [15,6,0],
  [12,-1,2],
  [18,2,0],
  [16,-4,0],
  [18,-1,3],
  [4,2,0],
  [-5,-4,1],
  [-2,8,3],
  [18,-7,2],
  [-19,2,0],
  [4,14,3],
  [11,-15,1],
  [-13,-1,2],
  [-18,5,0],
  [-17,-7,0],
  [-21,-1,2],
  [-14,3,2],
  [-6,16,3],
  [1,13,2],
  [4,17,2],
  [-2,22,2],
  [7,-12,2],
  [15,-12,2],
  [16,-16,3],
  [10,-18,0],
]
const key=(a,b)=>a*65536+b
const first=new Map(routes.map(([a,b],n)=>[key(a,b),n]))
const skySlots=[[3,-6],[-7,1],[1,6],[-10,-7],[7,10],[-16,4],[12,3],[-1,13]]
const wildSky=new Set(skySlots.map(([a,b])=>key(a,b)))
const skyIndex=id=>id>=20 && id<27

function anchor(ci,ck,spacing,salt){
  const u=Math.floor(ci/spacing),v=Math.floor(ck/spacing)
  const offset=n=>1+Math.floor(hash(u,v,salt+n)*(spacing-2))
  return ci===u*spacing+offset(0)&&ck===v*spacing+offset(1)
}
// The wider world gets a seeded sample of the same architectural families.
// No placement depends on the loaded neighbourhood or direction of travel.
export function sitePlan(ci,ck,width) {
  const x=(ci+.5)*width,z=(ck+.5)*width
  if(Math.abs(x)>104846||Math.abs(z)>104846) return null
  let id=first.get(key(ci,ck)),sky=false,rotation=0
  if(id!==undefined) {
    sky=skyIndex(id)
    rotation=routes[id][2]
  } else {
    const near=Math.max(Math.abs(x),Math.abs(z))<465
    const roll=hash(ci,ck,4141)
    sky=wildSky.has(key(ci,ck)) || Math.hypot(x,z)>190&&anchor(ci,ck,7,6811)&&
      (!near||routes.every(([a,b])=>Math.hypot(a-ci,b-ck)>2))
    if(sky) id=roll<.42&&!near?20+Math.floor(hash(ci,ck,511)*7):-1
    else {
      if(near||!anchor(ci,ck,5,7231)||roll<.23) return null
      const type=zone(x,z)
      if(type===3&&lava(x,z))return null
      const [,start,end]=chapters[[0,3,1,4,5][type]]
      id=start+Math.floor(hash(ci,ck,7289)*(end-start))
    }
    rotation=Math.floor(hash(ci,ck,521)*4)
  }
  return {x,z,ci,ck,id,sky,rotation}
}

function lantern(box){
  return (x,y,z,s=1)=>{
    box(x,y,z,.265*s,.385*s,.265*s,0xffb042,'glow')
    for(let i of [-1,1]) {
      box(x,y+i*.215*s,z,.386*s,.08*s,.386*s,0x502f23,'wood')
      for(let j of [-1,1])box(x+i*.139*s,y,z+j*.139*s,.03*s,.39*s,.03*s,0x674023,'wood')
    }
    box(x,y+.28*s,z,.17*s,.082*s,.17*s,0xc17b35)
  }
}
export function blueprint(id,seed,box,collide,spin){
  const lamp=lantern(box)
  function solid(x,y,z,w,h,d,c,mat) {
    box(x,y,z,w,h,d,c,mat)
    collide(x-w*.5,x+w*.5,y-h*.5,y+h*.5,z-d*.5,z+d*.5)
  }
  designs[id].build({box,solid,lamp,rng:random(seed),spin})
}

const sin=[0,1,0,-1],cos=[1,0,-1,0]
export function siteFrame(plan,ground,skyTop){
  const {x,z,id,sky,rotation,ci,ck}=plan
  if(id<0)return null
  const {w,d,name}=designs[id]
  const s=sin[rotation],c=cos[rotation]
  const localHeight=(u,v)=>ground(x+u*c+v*s,z+v*c-u*s)
  let y=skyTop, bottom=skyTop
  const pier=id>=14&&id<20
  const width=w+.85,depth=d+.85
  if(!sky){
    let high=-Infinity,low=Infinity
    for(let i=0;i<=Math.ceil(width/.76);i++) for(let k=0;k<=Math.ceil(depth/.76);k++){
      const h=localHeight(i*.76-width/2,k*.76-depth/2)
      high=Math.max(high,h)
      low=Math.min(low,h)
    }
    if(!first.has(key(ci,ck))&&(high-low>5.6 || (!pier&&high<0) || high>67)) return null
    y=Math.max(pier?.63:.26,high+(pier?.57:.28))
    bottom=low
  }
  return {...plan,name,w:width,d:depth,y,bottom,pier,c,s,localHeight,seed:hash(ci,ck,7829)*4294967296}
}

export function buildSite(site){
  const {x,y,z,w,d,bottom,pier,sky,seed,id,rotation,localHeight}=site
  const rng=random(seed+647)
  const batch=makeBatch(),{box}=batch
  const shapes=[],rotors=[]
  const collide=(...bounds)=>shapes.push(bounds)
  const stone=id>=36?[0xac5736,0xc07549,0x985032]:id>=32?[0x47343c,0x342a3a,0x604448]:
    id>=27?[0xe5ac61,0xd19661,0xf2bc76]:[0x696b6c,0x7d7b78,0x696668,0x8c867e]
  const dark=pier?0x66371f:stone[2]
  function step(x,y,z,w,h,d,col,kind) {
    box(x,y,z,w,h,d,col,kind)
    collide(x-w*.5,x+w*.5,y-h*.5,y+h*.5,z-d*.5,z+d*.5)
  }
  if(pier){
    step(0,-.13,0,w,.26,d,0x91512b,'planks')
    const n=Math.ceil(w/2.1)
    for(let l=0;l<=n;l++)for(const dz of [d*.45,-d*.45]){
      const dx=(w-.52)*(l/n-.5),h=y-localHeight(dx,dz)+.59
      step(dx,-h/2,dz,.37,h,.37,0x5c3923,'bark')
      box(dx,-.39,dz,.414,.126,.414,0xad6d32,'wood')
    }
    for(const v of [-1,1])box(0,-.31,v*d*.47,w+.04,.29,.26,0x78442c,'wood')
  }else if(!sky){
    const height=y-bottom+.33
    step(0,-height*.5,0,w-.17,height,d-.17,dark,'stone')
    // Individual courses and capstones follow the slope down to the bank.
    for(let f=0;f<4;f++){
      const side=f<2,sign=f%2?1:-1,length=side?w:d,span=side?d:w
      for(let row=0;row<Math.ceil(height/.5);row++){
        const count=Math.ceil(length/.87)+row%2
        for(let l=0;l<count;l++){
          const a=length*((l+.5)/count-.5),b=sign*(span*.5-.061)
          const u=side?a:b,v=side?b:a
          if(row>0&&y-row*.5<localHeight(u,v)-.56)continue
          box(u,-row*.5-.258,v,side?length/count-.014:.147,.48,side?.147:length/count-.014,pick(rng,stone),'stone')
        }
      }
    }
    box(0,-.087,0,w+.08,.169,d+.08,stone[1],'stone')
  }
  if(!sky) {
    const apron=Math.min(3.21,8.85-d*.5)
    const bank=localHeight(0,d*.5+apron)
    const drop=y-(pier?Math.max(.06,bank):bank)
    const steps=Math.max(2,Math.min(10,Math.ceil(drop/.39)))
    const stride=apron/steps
    for(let t=0;t<steps;t++){
      const v=d*.5+stride*(t+.5)
      const down=Math.max(0,Math.min(drop,(t+1)*drop/(steps+1)))
      const h=pier?.19:Math.max(.26,y-localHeight(0,v)-down+.36)
      step(0,-down-h*.5,v,2.1,h,stride+.007,pier?0xba7541:pick(rng,stone),pier?'planks':'stone')
      if(pier)box(0,-down-.112,v+stride*.5,2.16,.135,.071,0x6f3a23,'wood')
    }
    // Break up the edges of the terraces with local plants, parapets and lamps.
    const lamp=lantern(box),hot=id>=32&&id<36
    const trim=pier?0x77412b:stone[0],tex=pier?'wood':'stone'
    for(const sign of [-1,1]){
      for(const end of [-1,1]){
        const u=sign*(w*.5-.3), v=end*(d*.5-.3)
        const base=pier?1.18:.63
        step(u,base*.5-.14,v,.43,base+.28,.43,trim,tex)
        box(u,base+.045,v,.51,.12,.51,pier?0xb87438:stone[1],tex)
        if(end===1||pier)lamp(u,base+.41,v,1.26)
        if(!pier){
          const h=Math.max(.31,y-localHeight(u,v))
          box(u,-h*.5,v,.77,h+.04,.77,stone[0],tex)
          for(let l=.33;l<h;l+=.88)box(u,-l,v,.838,.165,.838,stone[1],tex)
        }
      }
      if(pier){
        const u=sign*(w*.5-.3)
        for(let l=-1;l<=1;l++)box(u,.416,l*d*.236,.184,.931,.184,trim,tex)
        for(const h of [.31,.84])box(u,h,0,.112,.12,d-.5,0xbf8144,tex)
        box(sign*1.14,-drop*.41-.103,d*.5+apron*.47,.156,.38,apron,trim,tex,Math.atan2(drop,apron))
        continue
      }
      for(let edge=0;edge<2;edge++){
        const side=edge===1, length=side?d:w*.5
        for(let a=1.36;a<length-.82;a+=.47+rng()*.49){
          if(rng()<.21)continue
          const u=sign*(side?w*.5-.063:a),v=side?a-d*.5:d*.5-.063
          const wide=.45+rng()*.39
          if(id<14){
            const greens=[0x47632a,0x93aa2e,0x3e7827,0x669429]
            const n=Math.min(2+Math.floor(rng()*7),Math.ceil((y-localHeight(u,v))/.27)+1)
            for(let j=0;j<n;j++){
              const t=wide*(1-j/(n+1)),dy=.16-j*.269
              box(u,dy,v,side?.39:t,.38,side?t:.39,pick(rng,greens),'leaf')
              if(rng()<.31)box(u+(side?sign*.22:.08),dy+.072,v+(side?0:.22),.159,.158,.147,
                pick(rng,[0xffbf36,0xffe6de,0xff6d81,0xffece9]))
            }
          } else {
            const h=.14+rng()**2*.65
            box(u,h*.5,v,wide,h,wide,pick(rng,stone),tex)
            if(hot)box(u,h+.026,v,wide*.74,.08,wide*.74,0xff5b13,'glow')
            else if(rng()<.44)for(let l=-1;l<=1;l++)
              box(u+.106*l,h+.168,v,.104,.43,.143,l===0?0x89b344:0x528839,'leaf',0,0,-.55*l)
          }
        }
      }
    }
  }
  let roof=0
  function arch(u,v,t,a,h,e,...rest){
    roof=Math.max(roof,v+h/2)
    box(u,v,t,a,h,e,...rest)
  }
  function spin(x,y,z,axis,speed,draw){
    const rotor=makeBatch()
    draw((u,v,t,a,h,e,...rest)=>{
      // Reserve the entire swept arc for the arrival camera.
      const rise=axis==='y'?v+h/2:Math.hypot(v,axis==='z'?u:t)+Math.hypot(a,h,e)/2
      roof=Math.max(roof,y+rise)
      rotor.box(u,v,t,a,h,e,...rest)
    })
    const mesh=rotor.build(false,true)
    mesh.position.set(x,y,z)
    rotors.push({mesh,axis,speed})
  }
  blueprint(id,seed,arch,collide,spin)
  const group=batch.build()
  for(const {mesh} of rotors)group.add(mesh)
  group.position.set(x,y,z)
  group.rotation.y=rotation*Math.PI/2
  group.name=site.name
  return {site,shapes,group,roof,rotors}
}

export function visitView({site,roof},aspect){
  const {x,y,z,sky,localHeight,c,s,w,d}=site
  const radius=Math.max(14.8,Math.max(w,d)*1.54,roof*1.38+(sky?5:1.75),sky?27:0)
  const span=radius*(aspect<.76?Math.min(1.7,.76/aspect):1)
  const u=(s>0||c>0?-1:1)*span*.34,v=span*.94
  const target=y+(sky?Math.max(.5,roof*.37-1.6):roof*.455)
  let eye=y+Math.max(5.5,roof*.62)+(sky?3:0)
  if(!sky)for(const t of [.6,.8,1]){
    eye=Math.max(eye,target+(localHeight(u*t,v*t)+(site.pier?10:6.7)-target)/t)
  }
  return {x:x+u*c+v*s,z:z+v*c-u*s,y:Math.min(104,eye),target}
}
