// r187 stores geometry in two shared GPU buffers. A scrolling terrain frees
// a strip of chunks just as another arrives. Reuse those ranges in place,
// keeping all surviving triangle addresses and draw tables stable.
class FreeRanges {
  constructor(){
    this.spans=[]
    this.end=0
  }
  take(size){
    const spans=this.spans
    let best=-1
    for(let i=0;i<spans.length;i++){
      const n=spans[i].size
      if(n===size)return spans.splice(i,1)[0].start
      if(n>size&&(best<0||n<spans[best].size))best=i
    }
    if(best===-1){
      const offset=this.end
      this.end+=size
      return offset
    }
    const block=spans[best]
    block.size-=size
    block.start+=size
    return block.start-size
  }
  release(start,size){
    const spans=this.spans
    let i=0
    while(i<spans.length&&spans[i].start<start)i++
    if(i<spans.length&&start+size===spans[i].start)size+=spans.splice(i,1)[0].size
    if(i>0&&spans[i-1].start+spans[i-1].size===start){
      const left=spans.splice(--i,1)[0]
      start=left.start
      size+=left.size
    }
    if(start+size===this.end)this.end=start
    else spans.splice(i,0,{start,size})
  }
}

export class StreamingPool {
  constructor(pool){
    this.pool=pool
    this.vertexNode=pool.vertexNode
    this.indexNode=pool.indexNode
    this.vertices=new FreeRanges()
    this.indices=new FreeRanges()
    this.live=0
  }
  get version(){return this.pool.version}
  add(clusters){
    const pool=this.pool
    const resident=pool.geometries.get(clusters)
    if(resident)return resident.triangleBase
    const v=this.vertices.take(clusters.vertexArray.length/4)
    const i=this.indices.take(clusters.indexArray.length)
    // Grow first with the actual high water marks, so a resize always
    // copies the entire used prefix. Then let Three upload just this range.
    pool.reserve(this.vertices.end,this.indices.end)
    pool.vertexEnd=v
    pool.indexEnd=i
    const base=pool.add(clusters)
    pool.vertexEnd=this.vertices.end
    pool.indexEnd=this.indices.end
    const record=pool.geometries.get(clusters)
    record.vertexBase=v
    this.live+=record.size
    return base
  }
  remove(clusters){
    const pool=this.pool
    const record=pool.geometries.get(clusters)
    if(!record)return
    this.vertices.release(record.vertexBase,clusters.vertexArray.length/4)
    this.indices.release(record.triangleBase*3,clusters.indexArray.length)
    pool.remove(clusters)
    pool.vertexEnd=this.vertices.end
    pool.indexEnd=this.indices.end
    this.live-=record.size
  }
  update(){
    const pool=this.pool
    // Keep Three's compaction policy for severe fragmentation. Only holes
    // that have not already been filled or trimmed count as waste.
    pool.wasted=pool.vertexEnd*4+pool.indexEnd-this.live
    const version=pool.version
    pool.update()
    if(version===pool.version)return
    // Native compaction packs geometries in insertion order.
    this.vertices.spans.length=this.indices.spans.length=0
    this.vertices.end=pool.vertexEnd
    this.indices.end=pool.indexEnd
    let vertex=0
    for(const [clusters,record] of pool.geometries){
      record.vertexBase=vertex
      vertex+=clusters.vertexArray.length/4
    }
  }
  dispose(){this.pool.dispose()}
}
