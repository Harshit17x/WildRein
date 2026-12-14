// Reuse the original skin, normals, weights and colours. Store only replacement indices.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptSimplifier as reduce} from 'three/addons/libs/meshopt_simplifier.module.js'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const raw=readFileSync('assets-src/mustang/Sienna.glb')
const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(raw).buffer,'')
await reduce.ready
const count=[],data=[]
for(const tier of [0,1]){
 let base=0
 const faces=[]
 scene.traverse(o=>{
  if(!o.isSkinnedMesh)return
  const g=o.geometry,name=o.material.name
  const pct=({Hide:[.52,.159],Hair:[.36,.118],Horn:[.55,.26],Glass:[.44,0],Leather:[.48,.2],Brass:[.2,0],Felt:[.8,.48]})[name][tier]
  if(pct){
   const p=g.attributes.position
   const xyz=new Float32Array(p.count*3)
   for(let i=0;i<p.count;i++)xyz.set([p.getX(i),p.getY(i),p.getZ(i)],i*3)
   const [indices]=reduce.simplify(g.index.array,xyz,3,3*Math.floor(pct*g.index.count/3),.12)
   for(const id of indices)faces.push(id+base)
  }
  base+=g.attributes.position.count
 })
 assert.ok(base<65536&&faces.length%3===0)
 console.log(tier,base,faces.length/3)
 count.push(faces.length)
 data.push(Buffer.from(new Uint16Array(faces).buffer))
}
const bytes=gzipSync(Buffer.concat([Buffer.from(new Uint32Array(count).buffer),...data]),{level:9})
writeFileSync('public/packs/valley/field.bin',bytes)
console.log(bytes.length)
