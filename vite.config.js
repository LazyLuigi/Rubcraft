import {defineConfig} from 'vite'

// r187's public thresholds control selection, but its geometry builder still
// computes six meshes per chunk. Keep only the original level at build time
// to skip simplification, allocation and upload of unused geometry. Guard the
// integration point on upgrades; never patch the installed package on disk.
export default defineConfig({
  optimizeDeps:{exclude:['three/addons/pipelines/MeshletDrawingPipeline.js']},
  plugins:[{
    name:'rubcraft-full-resolution',
    enforce:'pre',
    transform(code,id){
      if(!id.split('?')[0].endsWith('/utils/MeshletGeometryUtils.js')) return
      const loop='for ( let i = 0; i < LOD_TARGETS.length; i ++ )'
      if(!code.includes(loop)) this.error('Check meshlet preprocessing against the installed Three.js revision.')
      return {code:code.replace(loop,'for ( let i = 0; i < 1; i ++ )'),map:null}
    }
  }]
})
