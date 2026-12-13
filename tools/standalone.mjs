import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const license=await readFile('node_modules/three/LICENSE','utf8')
assert.ok(!license.includes('-->'))
const raw=await readFile('dist/index.html','utf8')
const entry=raw.includes('<!-- Three.js')?raw:raw.replace('</html>',()=>'<!-- Three.js\n'+license+'-->\n</html>')
await writeFile('dist/index.html',entry)
const script=entry.match(/<script type="module" crossorigin src="(.+?)"><\/script>/)
const style=entry.match(/<link rel="stylesheet" crossorigin href="(.+?)">/)
assert(script&&style,'Check the Vite entry for new dependencies')
const js=await readFile('dist/'+script[1],'utf8'),css=await readFile('dist/'+style[1],'utf8')
assert(!/<\/script/i.test(js))
const bytes=await readFile('public/packs/mustang/sienna.glb.gz')
const html=entry.replace('</body>',()=>'<script type="application/octet-stream" id="mare-bytes">'+bytes.toString('base64')+'</script></body>').replace(script[0],()=>'<script type="module">'+js+'</script>').replace(style[0],()=>'<style>'+css+'</style>')
await mkdir('output',{recursive:true})
const file='output/Wildrein-Phase-2.html'
await writeFile(file,html)
await writeFile('output/Wildrein-Mustang-Study.html',html.replace('<body>','<body data-study>').replace('The Mill Trail','Sienna'))
console.log(file,Buffer.byteLength(html),createHash('sha256').update(html).digest('hex'))
