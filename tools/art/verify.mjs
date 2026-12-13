import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mount} from '../../src/view/horse.ts'
import {RiderCamera} from '../../src/view/camera.ts'
import {horse,stepHorse} from '../../src/ride/horse.ts'
import {feet} from '../../src/ride/footfall.ts'
import {strideLength} from '../../src/ride/stride.ts'
import {world,B} from '../../src/world/surface.ts'

const raw=read('assets-src/mustang/Sienna.glb'),pack=read('public/packs/mustang/sienna.glb.gz')
assert.ok(gunzipSync(pack).equals(raw))
const meta=JSON.parse(read('public/packs/mustang/contacts.json','utf8'))
const asset=await new GLTFLoader().parseAsync(Uint8Array.from(raw).buffer,'')
const scene=new T.Scene(),a=mount(scene,asset),b=mount(scene,asset,false)
const info={glb:raw.length,gzip:pack.length,joints:Object.keys(a.motion.b).length,clips:[],triangles:0,meshes:0,
 maxLoopDrift:0,closestVertex:Infinity,reinError:0,planted:[],height:0}
const bounds=new T.Box3().setFromObject(a.model,true)
info.height=bounds.max.y
assert.ok(info.height<2.06&&info.height>1.97&&bounds.max.x<.6&&bounds.min.z< -1.5)
a.root.traverse(o=>{
 if(o.isMesh){info.meshes++;info.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}
})
const skin=a.model.getObjectByName('Mare_Hide'),other=b.model.getObjectByName('Mare_Hide')
assert.notEqual(skin.skeleton,other.skeleton)
a.model.traverse(node=>{if(node.isSkinnedMesh)assert.equal(node.skeleton,skin.skeleton)})
assert.equal(skin.geometry,other.geometry)
assert.notEqual(a.motion.b.EarL,b.motion.b.EarL)
const left=a.motion.b
for(const name of ['EarL','EarR','BitL','BitR','Saddle','StirrupL','StirrupR','RiderEye','HandL','HandR','Jaw','Tail'])assert.ok(left[name]?.isBone)
assert.equal(asset.animations.length,12)
for(const clip of asset.animations){
 const entry=meta.takes.find(t=>t.name===clip.name)
 assert.ok(entry&&Math.abs(entry.duration-clip.duration)<1e-5)
 info.clips.push(clip.name)
 for(const track of clip.tracks){
  assert.ok([...track.values].every(Number.isFinite))
  if(!entry.loop)continue
  const n=track.getValueSize()
  for(let j=0;j<n;j++)info.maxLoopDrift=Math.max(info.maxLoopDrift,Math.abs(track.values[j]-track.values[track.values.length-n+j]))
 }
}
assert.ok(info.maxLoopDrift<.00001)
const hooves=a.model.getObjectByName('Mare_Horn'),g=hooves.geometry
const samples=feet.map(id=>{
 const sole=hooves.skeleton.bones.findIndex(b=>b.name===id+'Hoof')
 const indexes=[]
 for(let j=0;j<g.attributes.position.count;j++){
  if(g.attributes.skinIndex.getX(j)===sole&&g.attributes.position.getY(j)<.002)indexes.push(j)
 }
 assert.ok(indexes.length>10)
 return indexes
})
const pos=new T.Vector3()
for(const [gait,speed] of [['walk',1.94],['trot',4.17],['canter',7.78],['gallop',12.5],['gallop',18.06],['walk',-1.2]]){
 for(const lead of [-1,1]){
  const h=Object.assign(horse(0,-B+5),{speed,gait,lead})
  const lock=[null,null,null,null]
  let max=0,observations=0,steps=0
  const length=strideLength(Math.abs(speed),gait)
  for(let j=0;j<Math.ceil(length*120/Math.abs(speed));j++){
   h.cycle=j*Math.abs(speed)/60/length;h.z=-B+5-j*speed/60
   // Use the actual skin with the ground plane flattened, removing slope from the measurement.
   a.draw(h,j/60,1,0,false)
   for(let i=0;i<4;i++){
    const state=a.motion.prev[i]
    if(state.y!==0){lock[i]=null;continue}
    const center=new T.Vector3()
    for(const index of samples[i])center.add(hooves.getVertexPosition(index,pos).applyMatrix4(hooves.matrixWorld))
    center.divideScalar(samples[i].length)
    assert.ok(Math.abs(center.y-.001)<.0001)
    if(!lock[i]){lock[i]=center.clone();steps++}
    max=Math.max(max,center.distanceTo(lock[i]));observations++
   }
  }
  info.planted.push({gait,speed,lead,steps,observations,mm:+(max*1e3).toFixed(4)})
  assert.ok(max<.05&&steps>=7)
 }
}
// Exercise the actual stance lock on a curve over the flat centre of the bridge.
// A momentary change in direction should turn the skeleton without dragging the hoof.
info.turns=[]
for(const turn of [-.38,.38]){
 const h=Object.assign(horse(0,-B+7),{speed:12.5,gait:'gallop',lead:Math.sign(turn),turn})
 const lock=[null,null,null,null],length=strideLength(h.speed,h.gait)
 let max=0,steps=0,observations=0
 for(let j=0;j<54;j++){
  h.cycle=j*h.speed/60/length
  h.yaw=turn*(j-27)/60
  h.x+=Math.sin(h.yaw)*h.speed/60
  h.z-=Math.cos(h.yaw)*h.speed/60
  a.draw(h,j/60)
  for(let i=0;i<4;i++){
   const state=a.motion.prev[i]
   if(!state.lock){lock[i]=null;continue}
   const center=new T.Vector3()
   for(const index of samples[i])center.add(hooves.getVertexPosition(index,pos).applyMatrix4(hooves.matrixWorld))
   center.divideScalar(samples[i].length)
   if(!lock[i]){lock[i]=center.clone();steps++}
   max=Math.max(max,center.distanceTo(lock[i]))
   observations++
  }
 }
 info.turns.push({turn,steps,observations,mm:+(max*1e3).toFixed(4)})
 assert.ok(steps>=7&&max<.05)
}
const h0=horse()
let closed=1,leftListen=0,rightListen=0,ribMin=1,ribMax=1
for(let i=0;i<480;i++){
 a.draw(h0,i/60,1,0,false)
 closed=Math.min(closed,left.EyeL.scale.y)
 leftListen=Math.max(leftListen,Math.abs(left.EarL.rotation.y)-Math.abs(left.EarR.rotation.y))
 rightListen=Math.max(rightListen,Math.abs(left.EarR.rotation.y)-Math.abs(left.EarL.rotation.y))
 ribMin=Math.min(ribMin,left.Ribs.scale.x)
 ribMax=Math.max(ribMax,left.Ribs.scale.x)
}
info.rest={closed,leftListen,rightListen,ribMin,ribMax}
assert.ok(closed<.12&&leftListen>.75&&rightListen>.75&&ribMax-ribMin>.03)
assert.ok(b.motion.b.EarL.quaternion.angleTo(new T.Quaternion())<1e-6)
const count=12
for(const mode of [0,1])for(let j=0;j<count;j++){
 const h=Object.assign(horse(0,-B),{turn:j%2?1.1:-1.1,speed:j===0?0:12.5,gait:j===0?'rest':'gallop',
  cycle:j/5,duck:j>=7&&j<=10?1:0,grounded:j<2||j>6,vy:j<2||j>6?0:4.5-(j-2)*2.25,landing:j===11?.3:0})
 const view=new RiderCamera()
 view.mode=view.low=mode
 view.update(h,1/60)
 a.draw(h,0,1,mode)
 a.root.updateMatrixWorld(true)
 for(const link of a.tack.links){
  for(const end of [0,18]){
   const ref=end?link.bit:link.grip
   const socket=ref.getWorldPosition(new T.Vector3())
   pos.fromBufferAttribute(link.attribute,end*4).lerp(new T.Vector3().fromBufferAttribute(link.attribute,end*4+3),.5).applyMatrix4(a.root.matrixWorld)
   info.reinError=Math.max(info.reinError,socket.distanceTo(pos))
  }
 }
 a.root.traverse(mesh=>{
  if(!mesh.isMesh)return
  for(let k=0;k<mesh.geometry.attributes.position.count;k++){
   mesh.getVertexPosition(k,pos).applyMatrix4(mesh.matrixWorld)
   info.closestVertex=Math.min(info.closestVertex,view.camera.position.distanceTo(pos))
  }
 })
}
console.log(info)
write('review/P02/rig.json',JSON.stringify(info,null,2))
assert.ok(info.closestVertex>.07&&info.reinError<.001)
assert.ok(info.triangles<=36000)
