import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Scene,Vector3,SkinnedMesh} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mount} from '../src/view/horse.ts'
import {horse} from '../src/ride/horse.ts'
import {strideLength,type Gait} from '../src/ride/stride.ts'
import {RiderCamera} from '../src/view/camera.ts'

const raw=gunzipSync(readFileSync('public/packs/mustang/sienna.glb.gz'))
const asset=await new GLTFLoader().parseAsync(Uint8Array.from(raw).buffer,'')
const rig=()=>mount(new Scene(),asset,false)

test('the race mesh and the six flexible tips match the shipped skin and clips',()=>{
 const m=rig()
 const weighted=new Set<string>()
 let count=0
 m.model.traverse(mesh=>{
  if(!(mesh instanceof SkinnedMesh))return
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes
  count+=position.count
  for(let i=0;i<position.count;i++)for(let j=0;j<4;j++){
   if(skinWeight.getComponent(i,j)>.1)weighted.add(mesh.skeleton.bones[skinIndex.getComponent(i,j)].name)
  }
 })
 for(const joint of ['EarLTip','EarRTip','ManeATip','ManeBTip','ManeCTip','ForelockTip']){
  assert.ok(weighted.has(joint),joint)
  assert.ok(asset.animations.some(a=>a.tracks.some(t=>t.name===joint+'.quaternion')),joint)
 }
 const data=gunzipSync(readFileSync('public/packs/valley/field.bin'))
 const n=data.readUInt32LE(),k=data.readUInt32LE(4)
 assert.equal(data.byteLength,8+2*(n+k))
 for(let i=8;i<data.length;i+=2)assert.ok(data.readUInt16LE(i)<count)
})

test('trot steadies the poll, canter extends the stride, and comfort softens gallop',()=>{
 function range(gait:Gait,speed:number,amount=1){
  const m=rig(),h=Object.assign(horse(),{gait,speed})
  const positions=[]
  for(let i=0;i<=120;i++){
   h.cycle=i/120
   m.draw(h,h.cycle*strideLength(speed,gait)/speed,amount,0,false)
   positions.push(m.motion.b.Skull.getWorldPosition(new Vector3()).y)
  }
  return Math.max(...positions)-Math.min(...positions)
 }
 const walk=range('walk',2),trot=range('trot',4.17),canter=range('canter',7.78)
 assert.ok(trot<walk&&walk<canter&&canter<.2)
 assert.ok(range('gallop',16,.26)<range('gallop',16)*.5)
})

test('ear tips remain below the horizon and visible from the default saddle',()=>{
 const m=rig(),h=horse(),view=new RiderCamera()
 const hide=m.model.getObjectByName('Mare_Hide') as SkinnedMesh
 const vertices=hide.geometry.attributes.position
 const tips=[-1,1].map(side=>{
  let tip=-1
  for(let i=0;i<vertices.count;i++){
   if(vertices.getX(i)*side>0&&(tip<0||vertices.getY(i)>vertices.getY(tip)))tip=i
  }
  return tip
 })
 for(let i=0;i<180;i++){
  const time=i/60
  m.draw(h,time,1,0,false)
  view.update(h,1/60);view.camera.updateMatrixWorld()
  for(const tip of tips){
   const v=hide.localToWorld(hide.getVertexPosition(tip,new Vector3())).project(view.camera)
   const screenY=(1-v.y)/2
   assert.ok(screenY>.59&&screenY<.79)
  }
 }
})

test('mane reacts after its roots, holds on pause, resets on seek and stays local to its horse',()=>{
 const m=rig(),other=rig(),h=horse()
 m.draw(h,0)
 h.speed=16;h.gait='gallop';h.sprinting=true;h.turn=.5
 m.draw(h,1/60)
 const b=m.motion.b
 assert.ok(Math.abs(b.ManeATip.rotation.x)<Math.abs(b.ManeA.rotation.x))
 for(let i=2;i<=12;i++)m.draw(h,i/60)
 assert.ok(Math.abs(b.ManeATip.rotation.x)>.1)
 const before=b.ManeATip.quaternion.clone()
 m.draw(h,.2)
 assert.ok(before.equals(b.ManeATip.quaternion))
 assert.equal(Math.abs(other.motion.b.ManeATip.rotation.x),0)
 m.draw(h,0);other.draw(h,0)
 assert.ok(other.motion.b.ManeATip.quaternion.equals(b.ManeATip.quaternion))
})
