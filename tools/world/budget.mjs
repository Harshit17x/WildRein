import {readFile,writeFile,readdir} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const files=[]
for(const path of (await readdir('dist',{recursive:true,withFileTypes:true})).filter(v=>v.isFile())){
 const name=(path.parentPath+'/'+path.name).replaceAll('\\','/').replace(/^dist\//,'')
 assert.match(name,/^(index\.html|assets\/index-[\w-]+\.(js|css)|packs\/(mustang\/(contacts\.json|sienna\.glb\.gz)|valley\/(field\.bin|meadow-?\d+\.bin|(grit|ao|alpine|flora)\.webp)))$/)
 const data=await readFile('dist/'+name)
 files.push({name,bytes:data.length,encoded:/\.(html|js|css|json)$/.test(name)?gzipSync(data).length:data.length})
}
const pack=await readFile('public/packs/mustang/sienna.glb.gz')
assert.ok((await readFile('dist/packs/mustang/sienna.glb.gz')).equals(pack))
const total=files.reduce((n,f)=>n+f.bytes,0),transferEstimate=files.reduce((n,f)=>n+f.encoded,0)
const offline=await readFile('output/Wildrein-Phase-9.3.html')
const stats={total,transferEstimate,horse:pack.length,offline:offline.length,sha256:createHash('sha256').update(offline).digest('hex')}
console.log(stats)
assert.ok(total<=8e6&&transferEstimate<=4e6&&pack.length<=2.4e6)
assert.ok(files.filter(f=>f.name.endsWith('.bin')).length===8&&files.filter(f=>f.name.endsWith('.webp')).length===4)
assert.ok(offline.includes(pack.toString('base64')))
await writeFile('review/P09.3/budget.json',JSON.stringify({...stats,files},null,2))
