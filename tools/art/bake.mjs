import * as T from 'three'
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
const base='assets-src/mustang/'
const vertices=new Float32Array(read(base+'surface.f32').buffer)
const index=new Uint32Array(read(base+'surface.u32').buffer)
await MeshoptSimplifier.ready
const [faces]=MeshoptSimplifier.simplify(index,vertices,3,14800*3,.0025)
const split=Number(read(base+'surface.count'))
const part=[]
const positions=[],indices=[],lookup=new Map()
for(const i of faces){
 if(!lookup.has(i)){lookup.set(i,positions.length/3);part.push(i>=split);positions.push(...vertices.subarray(i*3,i*3+3))}
 indices.push(lookup.get(i))
}
console.log('body',indices.length/3)
const geo=new T.BufferGeometry()
geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
geo.setIndex(indices)
geo.computeVertexNormals()
geo.computeBoundingBox()
console.log(geo.boundingBox)
if(process.argv.includes('--blockout')){
 write('review/P02/base.json',JSON.stringify({positions,indices}))
 process.exit()
}
import {sculpt} from './sculpt.mjs'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {gzipSync} from 'node:zlib'
globalThis.FileReader=class{
 readAsArrayBuffer(blob){blob.arrayBuffer().then(data=>{this.result=data;this.onloadend()})}
}
const {group,bones}=sculpt(geo,part)
const animations=process.argv.includes('--still')?[]:(await import('./clips.mjs')).bake(group,bones)
const glb=await new GLTFExporter().parseAsync(group,{binary:true,animations,trs:true})
write(base+'Sienna.glb',new Uint8Array(glb))
const gz=gzipSync(new Uint8Array(glb),{level:9})
write('public/packs/mustang/sienna.glb.gz',gz)
console.log('GLB',glb.byteLength,'gzip',gz.byteLength)
