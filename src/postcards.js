import {Matrix4,Euler} from 'three/webgpu'
import {blueprint,designs,routes} from './sites.js'
import {random} from './blocks.js'
import {hash} from './atlas.js'

// These miniature views draw the same blueprints as the world. A tiny
// orthographic software rasterizer keeps the game’s WebGPU canvas and
// its shadow, reflection and post-processing passes completely separate.
const worlds=[
  ['#6399bc','#f9d99d','#738da1','#536e68','#273f3a','#628139'],
  ['#2d8193','#e8f4c2','#7aa393','#40766b','#205353','#4d969f'],
  ['#4c68c0','#ffc9b1','#aa89b0','#605692','#3b3e78','#456994'],
  ['#5991bc','#ffe0a2','#df9c50','#cb7739','#97442e','#e7b967'],
  ['#302740','#ff9156','#93463a','#633840','#342330','#4b3740'],
  ['#568bb8','#ffce97','#dc8153','#a95439','#7b3430','#ae683d']
]
const width=408,height=240
const faces=[[4,5,6],[1,0,3],[5,1,7],[0,4,2],[6,7,2],[0,1,4]]
const cache=new Map()
function scenery(ctx,palette,seed,air){
  const rng=random(seed)
  const grad=ctx.createLinearGradient(0,0,0,height*.85)
  grad.addColorStop(0,palette[0]);grad.addColorStop(.9,palette[1])
  ctx.fillStyle=grad
  ctx.fillRect(0,0,width,height)
  const x=42+rng()*68,y=35+rng()*59
  const halo=ctx.createRadialGradient(x,y,10,x,y,105)
  halo.addColorStop(0,'#ffe79dc0');halo.addColorStop(1,'#ffb78500')
  ctx.fillStyle=halo;ctx.fillRect(0,0,width,height)
  ctx.fillStyle='#fffae0';ctx.fillRect(x|0,y|0,20,20)
  for(let n=0;n<12;n++){
    ctx.fillStyle='#fffaef38'
    const a=width*rng(),b=height*.4*rng()+12
    ctx.fillRect(a,b,24+rng()*64,3+rng()*5)
    ctx.fillRect(a+12,b-4,9+rng()*34,5)
  }
  for(let layer=0;layer<3;layer++){
    const phase=rng()*7
    ctx.fillStyle=air?['#ffe2d975','#ffe2d98c','#fff0e272'][layer]:palette[layer+2]
    for(let i=0;i<width;i+=5){
      const h=height*.52+layer*29+Math.sin(i*.036+phase)*18+Math.sin(i*.092+phase)*5+rng()*10+(air?25:0)
      ctx.fillRect(i,h|0,5,height)
      if(!air&&rng()<.22&&layer>0)ctx.fillRect(i+1,h-8,3,14)
    }
  }
  ctx.fillStyle=palette[5]
  if(!air)ctx.fillRect(0,height-50,width,50)
}
const habitats=[
  ['#598795','#ffdda3','#789789','#406960','#25483f','#799048'],
  ['#59a4c6','#ffe5bb','#9fad87','#7c9a60','#536833','#9bae4e'],
  ['#5082b5','#dce9fc','#e4eef6','#96acbf','#708393','#d3e2ef'],
  ['#df8a61','#ffdd8d','#d0895c','#bb6642','#8a4236','#e29a5b'],
  ['#4f9d99','#e7dfad','#69a299','#4a8579','#295751','#538859'],
  ['#57a8d7','#ffdfb6','#82adc0','#3e808c','#245d66','#309eaa']
]
function render(id,group,animal){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const ctx=canvas.getContext('2d')
  const [a,b]=animal?[id,group]:routes[id],seed=hash(a,b,7829)*4294967296
  const {w,d}=animal||designs[id]
  const palette=animal?habitats[group]:worlds[group]
  scenery(ctx,palette,seed,animal?animal.mode==='fly':group===2)
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity
  const boxes=[],rotation=new Matrix4(),euler=new Euler()
  const yaw=animal?.86:.52, pitch=animal?.205:.323, cos=Math.cos(yaw),sin=Math.sin(yaw),lift=Math.sin(pitch),fall=Math.cos(pitch)
  const box=(x,y,z,sx,sy,sz,color,kind,rx=0,ry=0,rz=0)=>{
    const m=rotation.makeRotationFromEuler(euler.set(rx,ry,rz)).elements
    const vertices=[]
    for(let i=0;i<8;i++){
      const u=(i&1?.5:-.5)*sx,v=(i&2?.5:-.5)*sy,k=(i&4?.5:-.5)*sz
      const X=x+m[0]*u+m[4]*v+m[8]*k,Y=y+m[1]*u+m[5]*v+m[9]*k,Z=z+m[2]*u+m[6]*v+m[10]*k
      const H=X*cos+Z*sin,V=Z*cos-X*sin,J=V*lift-Y*fall
      minX=Math.min(minX,H);maxX=Math.max(maxX,H)
      minY=Math.min(minY,J);maxY=Math.max(maxY,J)
      vertices.push([H,J,V*fall+Y*lift])
    }
    const cols=[]
    for(let axis=0;axis<3;axis++)cols.push(-.56*m[4*axis]+.73*m[4*axis+1]+.31*m[4*axis+2])
    boxes.push({vertices,color,cols,lit:kind==='glow'})
  }
  if(animal){
    animal.draw({time:1.6,phase:.68,move:.7,box:(x,y,z,w,h,d,c,rx,ry,rz)=>box(x,y,z,w,h,d,c,null,rx,ry,rz)})
  }else{
    box(0,-.28,0,w+.8,.52,d+.8,group===1?0x885534:group===2?0x8db756:0x947159)
    if(group===2)for(let l=0;l<3;l++)box(0,-.75-l*.41,0,w*(.88-l*.27),.46,d*(.88-l*.27),0x726583)
    blueprint(id,seed,box,()=>{},(x,y,z,axis,speed,draw)=>draw((a,b,c,...args)=>box(a+x,b+y,c+z,...args)))
  }
  const scale=Math.min((width-(animal?83:28))/(maxX-minX),(height-(animal?54:20))/(maxY-minY))
  let bottom=height-8
  if(animal){
    const rng=random(seed), wet=animal.mode==='swim'||animal.mode==='fish'
    if(animal.mode==='fly'||animal.mode==='hover')bottom=(height+(maxY-minY)*scale)/2
    else {
      bottom=height-32
      if(wet){ctx.fillStyle='#419ea6';ctx.fillRect(0,height-52,width,52)}
      for(let j=0;j<90;j++){
        ctx.fillStyle=rng()>.5?'#ffffff33':'#0000001a'
        ctx.fillRect(Math.floor(rng()*width),height-47+Math.floor(rng()*46),rng()*(wet?30:14)+4,3)
      }
      ctx.fillStyle=wet?'#14466570':'#1e2b3280'
      const radius=scale*(maxX-minX)*.46
      for(let row=-3;row<=3;row++){
        const r=Math.floor(radius*Math.sqrt(1-row*row/13))
        ctx.fillRect(width/2-r,bottom-5+row*4,r*2,4)
      }
    }
  }
  const depth=new Float32Array(width*height).fill(-Infinity)
  const frame=ctx.getImageData(0,0,width,height)
  const pixels=frame.data
  for(const {vertices,color,lit,cols} of boxes){
    for(const v of vertices){
      v[0]=(v[0]-(minX+maxX)*.5)*scale+width*.5
      v[1]=(v[1]-maxY)*scale+bottom
    }
    for(let f=0;f<6;f++){
      const [ia,ib,ic]=faces[f],a=vertices[ia],b=vertices[ib],c=vertices[ic]
      const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1]
      const det=dx*ey-dy*ex
      if(det>=-.00001)continue
      const dz=b[2]-a[2],ez=c[2]-a[2]
      const light=cols[[2,0,1][f>>1]]*(f%2?-1:1)
      const k=lit?1.5:.64+Math.max(0,light)*.67
      const r=((color>>16)&255)*k,g=(color>>8&255)*k,blue=(color&255)*(k*.86+.145)
      const x0=Math.floor(a[0]+Math.min(0,dx)+Math.min(0,ex)),x1=Math.ceil(a[0]+Math.max(0,dx)+Math.max(0,ex))
      const y0=Math.floor(a[1]+Math.min(0,dy)+Math.min(0,ey)),y1=Math.ceil(a[1]+Math.max(0,dy)+Math.max(0,ey))
      for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
        const sx=x+.5-a[0],sy=y+.5-a[1]
        const u=(sx*ey-sy*ex)/det,v=(sy*dx-sx*dy)/det
        if(u<0||u>1||v<0||v>1)continue
        const n=y*width+x,z=a[2]+u*dz+v*ez
        if(z<depth[n])continue
        depth[n]=z
        const shade=lit?1:.92+.08*v+.028*((x*7+y*13)%5)
        pixels[4*n]=r*shade;pixels[4*n+1]=g*shade;pixels[4*n+2]=blue*shade
      }
    }
  }
  ctx.putImageData(frame,0,0)
  canvas.setAttribute('aria-hidden','true')
  return canvas
}
export function postcard(id,group){
  if(!cache.has(id))cache.set(id,render(id,group))
  return cache.get(id)
}

export function portrait(animal,group){
  const key='wild'+animal.id
  if(!cache.has(key))cache.set(key,render(animal.id,group,animal))
  return cache.get(key)
}
