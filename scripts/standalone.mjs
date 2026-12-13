import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const load = name => readFile(resolve('dist',name), 'utf8')
let html = await load('index.html')
// A portable HTML file must never install a worker on its host.
html = html.replace(/<link rel="manifest"[^>]*>/, '')
const script = html.match(/<script [^>]*src="\/([^"]+)"><\/script>/)
const css = html.match(/<link rel="stylesheet" [^>]*href="\/([^"]+)">/)
if(!script || !css) throw Error('Format de sortie Vite inattendu')
let js = await load(script[1])
// Production and dev servers stream regular files. The portable game also
// has to play offline when opened directly from disk.
const music=new Set(js.match(/\/music\/[\w-]+\.mp3/g))
if(music.size!==2)throw Error('Missing soundtrack in the game bundle')
for(const url of music){
  const track=await readFile(resolve('dist',url.slice(1)))
  js=js.replaceAll(url,()=> 'data:audio/mpeg;base64,'+track.toString('base64'))
}
const style = await load(css[1])
for (const path of new Set(html.match(/\/[\w-]+\.(?:png|svg)(?=")/g))) {
  const type = path.endsWith('.png') ? 'image/png' : 'image/svg+xml'
  const data = await readFile(resolve('dist', path.slice(1)), 'base64')
  html = html.replaceAll('"' + path + '"', '"data:' + type + ';base64,' + data + '"')
}
const notice = (await readFile('node_modules/three/LICENSE','utf8'))
  .replace('three.js authors','three.js authors\nmeshoptimizer · Copyright (C) 2016-2026, by Arseny Kapoulkine (arseny.kapoulkine@gmail.com)')
html = html.replace(css[0],()=>'<style>'+style+'</style>')
  .replace(script[0],()=>'<script type="module">'+js.replaceAll('</script','<\\/script')+'</script>')
  .replace('</html>',()=>'<!-- Three.js\n'+notice+'-->\n</html>')
await writeFile('Rubcraft.html',html)

await writeFile('Rubcraft-FPV.html',html.replace('<body>','<body data-flight>'))
