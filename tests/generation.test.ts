import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {parseMount} from '../src/view/horse.ts'
import {Batch} from '../src/view/geometry.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {cards,pack,plant,transfers,unpack} from '../src/view/generation/buffers.ts'
import {selectCourse} from '../src/race/course.ts'
import {courseData} from '../src/view/generation/course.ts'
import {trails,vegetation} from '../src/view/generation/valley.ts'

test('a flight transfers shared buffers once, preserving indices and all attributes',()=>{
 const g=new T.BoxGeometry()
 g.setAttribute('cloth',new T.Float32BufferAttribute([.25,.5,1],1))
 const original=g.clone(),raw=pack(g)
 const transfer=[...transfers([raw,raw])]
 assert.equal(transfer.length,Object.keys(g.attributes).length+1)
 const received=structuredClone(raw,{transfer})
 assert.equal(g.attributes.position.array.byteLength,0)
 const copy=unpack(received)
 assert.deepEqual(copy.index!.array,original.index!.array)
 for(const [name,a] of Object.entries(original.attributes)){
  assert.equal(copy.attributes[name].itemSize,a.itemSize)
  assert.deepEqual(copy.attributes[name].array,a.array)
 }
 assert.deepEqual(copy.boundingSphere,g.boundingSphere)
})

test('crossed and tilted cards retain native culling bounds and full matrices',()=>{
 const matrices=new Float32Array(48)
 for(let i=0;i<3;i++)new T.Matrix4().makeRotationY(i*1.57)
  .scale(new T.Vector3(2,4,1)).setPosition(i,1,7).toArray(matrices,i*16)
 const mesh=plant(cards(matrices,new Float32Array(9)),new T.MeshBasicMaterial())
 assert.equal(mesh.count,3)
 assert.equal(mesh.instanceMatrix.array,matrices)
 const bounds=mesh.boundingSphere!.clone()
 mesh.computeBoundingSphere()
 assert.deepEqual(mesh.boundingSphere,bounds)
})

test('every valley cell and all three selected routes survive transfer with finite bounds',()=>{
 const strips=trails(),grove=vegetation()
 assert.equal(strips.length,7)
 assert.equal(grove.detail.length,strips.length)
 for(const strip of strips){
  assert.equal(unpack(strip).attributes.track.itemSize,4)
  assert.ok(Number.isFinite(strip.radius))
 }
 for(const group of [...grove.verges,...grove.detail,...grove.canopies,...grove.forestGroups]){
  assert.equal(group.matrices.length/16,group.variation.length/3)
  assert.ok(group.radius>0&&Number.isFinite(group.radius))
 }
 try{
  for(const route of [0,1,2]){
   selectCourse(route)
   const src=courseData()
   const data=structuredClone(src,{transfer:[...transfers(src)]})
   assert.equal(!!data.stone,route!==2)
   assert.ok(data.plants.length>1)
   assert.ok(data.road.radius>0&&Number.isFinite(data.road.radius))
   assert.ok(unpack(data.flags).attributes.position.count>0)
   assert.equal(unpack(data.road).attributes.stripe.itemSize,3)
  }
 }finally{selectCourse(0)}
})

test('procedural mount retains every skinned attribute and joint from the study asset',async()=>{
 const bytes=gunzipSync(readFileSync('public/packs/mustang/sienna.glb.gz'))
 const full=await parseMount(Uint8Array.from(bytes).buffer,true)
 const ride=await parseMount(Uint8Array.from(bytes).buffer)
 assert.equal(full.animations.length,12)
 assert.equal(ride.animations.length,0)
 function meshes(scene:T.Group){
  const parts:T.SkinnedMesh[]=[]
  scene.traverse(obj=>{if(obj instanceof T.SkinnedMesh)parts.push(obj)})
  return parts
 }
 const original=meshes(full.scene),parts=meshes(ride.scene)
 assert.equal(original.length,7)
 assert.equal(original.length,parts.length)
 for(const [i,m] of parts.entries()){
  const ref=original[i]
  assert.deepEqual(m.skeleton.bones.map(b=>b.name),ref.skeleton.bones.map(b=>b.name))
  assert.deepEqual(m.skeleton.boneInverses,ref.skeleton.boneInverses)
  assert.deepEqual(m.geometry.index?.array,ref.geometry.index?.array)
  for(const [name,a] of Object.entries(ref.geometry.attributes))assert.deepEqual(m.geometry.attributes[name].array,a.array)
 }
})

test('direct rock transforms preserve the reference normals and positions',()=>{
 const b=new Batch()
 b.rock(2.2,.7,1.3,0x663322,40,2,-5,.14,.43,.92)
 const actual=b.bake()
 const ref=new T.DodecahedronGeometry(1).scale(2.2,.7,1.3)
 ref.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(.14,.43,.92,'YXZ')))
 ref.translate(40,2,-5)
 for(const name of ['normal','position'])assert.deepEqual(actual.attributes[name].array,ref.attributes[name].array)
})
