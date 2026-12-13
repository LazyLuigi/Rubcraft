import {Data3DTexture, LinearFilter, Vector3} from 'three/webgpu'
import {Fn, If, texture3D, uniform, vec3, vec4} from 'three/tsl'
import {smooth, clamp01} from './atlas.js'

// Display-referred colour transforms. Work in sRGB after the HDR shoulder,
// so an imported .cube sees the same colours as a capture from the game.
// Shadows, sunlit midtones, saturation, contrast, exposure, green -> gold.
const profiles={
  dunes:  [[.055,.019,-.012], [.109,.071,-.142],1.02,1.055,.016,.28],
  marsh:  [[-.022,.022,.038],[-.046,.008,.031],.84,1.115,-.009,-.12],
  alpine: [[-.015,.014,.052],[-.037,.007,.054],.79,1.096,.006,-.08],
  ember:  [[.012,-.01,.021],[.068,-.011,-.038],1.07,1.059,.004,.13],
  canyon: [[.002,.007,.022],[.044,.009,-.035],1.05,1.04,.008,.15]
}
const slots=[...Object.keys(profiles),'custom']
const side=32, stride=4*side**3
const alpine=slots.indexOf('alpine'), custom=slots.indexOf('custom')
const byte=c=>Math.round(255*clamp01(c))

export function gradeAtlas(){
  const data=new Uint8Array(stride*slots.length)
  let n=0
  for(const [name,[shadow,light,sat,contrast,exposure,gold]] of Object.entries(profiles)){
    for(let b=0;b<side;b++) for(let g=0;g<side;g++) for(let r=0;r<side;r++){
      const red=r/(side-1), green=g/(side-1), blue=b/(side-1)
      const l=.25*red+.66*green+.09*blue
      const dark=smooth(.008,.225,l)*(1-smooth(.24,.62,l))
      const lit=smooth(.18,.65,l)*(1-smooth(.77,1,l)*.92)
      const leaf=Math.max(0,green-Math.max(red,blue))
      // Keep lanterns warm in fog, and leave the palace's turquoise mosaic
      // luminous even as neighbouring sandstone shifts towards saffron.
      const warm=smooth(.08,.39,red-blue)*smooth(.025,.25,red-green)
      const turquoise=smooth(.05,.42,Math.min(green,blue)-red)
      const preserve=name==='dunes'?turquoise*.82:warm*.77
      const luma=l+4*l*(1-l)*((l-.44)*(contrast-1)+exposure)
      const scale=1+(sat-1)*(1-preserve)
      const w=lit*(1-preserve)
      data[n++]=byte(luma+(red-l)*scale+shadow[0]*dark+light[0]*w+gold*leaf)
      data[n++]=byte(luma+(green-l)*scale+shadow[1]*dark+light[1]*w)
      data[n++]=byte(luma+(blue-l)*scale+shadow[2]*dark+light[2]*w-gold*leaf*.24)
      data[n++]=255
    }
  }
  const map=new Data3DTexture(data,side,side,side*slots.length)
  map.magFilter=map.minFilter=LinearFilter
  map.needsUpdate=true
  return map
}

// The atlas field has one active province at any point. Snow can overlap
// its foothills. Both fade into the original valley grade at zero weight.
export function gradeWeights({air,alpine},mode,strength,out){
  if(mode!=='auto') return out.set(slots.indexOf(mode),strength,0)
  const ice=smooth(0,.95,alpine)
  const region=air.y>0?1:air.z>0?3:air.w>0?4:0
  const influence=Math.max(air.x,air.y,air.z,air.w)
  return out.set(region,influence*(1-ice)*strength,ice*strength)
}

export function grading(){
  const map=gradeAtlas()
  const volume=texture3D(map)
  const weights=uniform(new Vector3())
  let mode='auto',strength=1,last=null
  function select(profile,amount,cube){
    if(cube&&cube!==last){
      map.image.data.set(cube,custom*stride)
      map.needsUpdate=true
      last=cube
    }
    mode=profile
    strength=amount
  }
  function apply(input){
    return Fn(()=>{
      const rgb=input.rgb.toConst()
      const result=rgb.toVar()
      // The blue coordinate stays inside the first and last texel centres
      // of one volume, including white. Never interpolate across two LUTs.
      const coord=rgb.clamp(0,1).mul((side-1)/side).add(.5/side)
      const sample=slot=>volume.sample(vec3(coord.xy,coord.z.add(slot).div(slots.length))).level(0).rgb
      If(weights.y.greaterThan(0),()=>{
        result.addAssign(sample(weights.x).sub(rgb).mul(weights.y))
      })
      If(weights.z.greaterThan(0),()=>{
        result.addAssign(sample(alpine).sub(rgb).mul(weights.z))
      })
      return vec4(result.max(0),input.a)
    })()
  }
  return {apply,select,update:state=>gradeWeights(state,mode,strength,weights.value)}
}
