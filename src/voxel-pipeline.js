import {StreamingPool} from './meshlet-pool.js'
import {Vector4} from 'three/webgpu'
import {MeshletDrawingPipeline} from 'three/addons/pipelines/MeshletDrawingPipeline.js'
import {MESHLET_SIZE} from 'three/addons/utils/MeshletGeometryUtils.js'

// r187 pulls vertices from one shared geometry pool. The terrain is already
// indexed in complete axis-aligned quads with UV seams. No welding or
// simplification is needed to produce the original two triangles per face.
const batchSize=MESHLET_SIZE/2
const attributeLayout=new Map(),instancedAttributes=[]
const heads=new Int32Array(64)
let next=new Int32Array(2048)

export function clusterQuads(geometry){
  const pos=geometry.attributes.position.array
  const normals=geometry.attributes.normal.array
  const uv=geometry.attributes.uv.array
  const indices=geometry.index.array
  const count=indices.length/6
  const groups=Math.ceil(count/batchSize)
  const vertexArray=new Float32Array(count*32)
  const indexArray=new Uint32Array(groups*MESHLET_SIZE*3)
  const chunkArray=new Float32Array(groups*8)
  const box=geometry.boundingBox
  const scale=geometry.voxelScale
  if(next.length<count)next=new Int32Array(count*2)
  heads.fill(-1)

  // Group neighbouring faces in 4x4 columns. Bucket rows alternate
  // direction so the last faces of a row meet the closest next bucket.
  for(let f=count-1;f>=0;f--){
    const i=f*12
    const x=Math.floor((pos[i]-box.min.x)*scale)
    const z=Math.floor((pos[i+2]-box.min.z)*scale)
    const bucket=(x<<3)+(x&1?7-z:z)
    next[f]=heads[bucket]
    heads[bucket]=f
    for(let n=0;n<4;n++){
      const a=i+3*n,b=f*32+n*8,c=f*8+n*2
      vertexArray[b]=pos[a]
      vertexArray[b+1]=pos[a+1]
      vertexArray[b+2]=pos[a+2]
      vertexArray[b+3]=uv[c]
      vertexArray[b+4]=normals[a]
      vertexArray[b+5]=normals[a+1]
      vertexArray[b+6]=normals[a+2]
      vertexArray[b+7]=uv[c+1]
    }
  }
  let write=0,slot=0,first=true
  let x0,y0,z0,x1,y1,z1,nx,ny,nz,parallel
  for(let k=0;k<heads.length;k++) for(let f=heads[k];f>=0;f=next[f]){
    const i=f*12
    if(first){
      x0=y0=z0=Infinity
      x1=y1=z1=-Infinity
      nx=normals[i];ny=normals[i+1];nz=normals[i+2]
      first=false
      parallel=true
    }
    parallel=parallel&&normals[i]===nx&&normals[i+1]===ny&&normals[i+2]===nz
    // Opposite corners 0 and 2 span the complete axis-aligned face.
    x0=Math.min(x0,pos[i],pos[i+6]);x1=Math.max(x1,pos[i],pos[i+6])
    y0=Math.min(y0,pos[i+1],pos[i+7]);y1=Math.max(y1,pos[i+1],pos[i+7])
    z0=Math.min(z0,pos[i+2],pos[i+8]);z1=Math.max(z1,pos[i+2],pos[i+8])
    for(let n=f*6;n<f*6+6;n++)indexArray[write++]=indices[n]
    if(write%(MESHLET_SIZE*3)===0||write===indices.length){
      const x=Math.fround((x0+x1)*.5),y=Math.fround((y0+y1)*.5),z=Math.fround((z0+z1)*.5)
      const dx=Math.max(x1-x,x-x0),dy=Math.max(y1-y,y-y0),dz=Math.max(z1-z,z-z0)
      chunkArray[slot++]=x;chunkArray[slot++]=y;chunkArray[slot++]=z
      chunkArray[slot++]=Math.sqrt(dx*dx+dy*dy+dz*dz)+.0001
      chunkArray[slot++]=nx;chunkArray[slot++]=ny;chunkArray[slot++]=nz
      chunkArray[slot++]=parallel?.001:1
      first=true
    }
  }
  // Trailing triangles degenerate at one vertex of the final cluster.
  indexArray.fill(indexArray[write-1],write)
  return {geometry,vertexArray,indexArray,stride:2,layoutKey:'|',attributeLayout,instancedAttributes,
    chunkArray,chunkCount:groups,maxChunks:groups,lodCount:1,
    lodOffsetValues:[new Vector4(0,indexArray.length/3,0,0)],
    boundingBox:box,boundingSphere:geometry.boundingSphere}
}

export class VoxelPipeline extends MeshletDrawingPipeline {
  constructor(options){
    super(options)
    this._geometryPool=new StreamingPool(this._geometryPool)
  }
  dispose(){
    super.dispose()
    this._geometryPool=new StreamingPool(this._geometryPool)
  }
  // A chunk is replaced (and disposed) in its entirety on any edit. While
  // resident its four immutable attributes need no per-view version list.
  _updateGeometry(geometry){
    if(!geometry.voxelScale)super._updateGeometry(geometry)
  }
  _getClusters(geometry,group=null){
    if(!geometry.voxelScale||group!==null)return super._getClusters(geometry,group,true)
    let clusters=this._clusters.get(geometry)
    if(!clusters){
      clusters=clusterQuads(geometry)
      this._clusters.set(geometry,clusters)
      geometry.addEventListener('dispose',this._onGeometryDispose)
    }
    return clusters
  }
  createBatch(entry,capacity,view,culling){
    // Keep r187's initial queue sized for the complete batch. A view of
    // the sky must not shrink the next frame's capacity for the canyon.
    entry.queueMeasured=true
    return super.createBatch(entry,capacity,view,culling)
  }
}
