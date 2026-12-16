import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {DirectionalLight,Scene,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {horse} from '../src/ride/horse.ts'
import {mount} from '../src/view/horse.ts'
import {RiderCamera} from '../src/view/camera.ts'
import {rearEdgeFade} from '../src/view/field.ts'
import {silks} from '../src/view/silks.ts'
import {Batch} from '../src/view/geometry.ts'
import {pitchedRoof,voussoirs} from '../src/view/joinery.ts'
import {shadowFollow} from '../src/view/sun.ts'

test('rotated roof and arch assemblies have finite geometry and no collapsed triangles',()=>{
 for(const angle of [0,Math.PI/2,-1.29]){
  const b=new Batch()
  pitchedRoof(b,13,4.09,-17,2.85,4,.78,angle,0xffffff,0x40211a,0x713414)
  voussoirs(b,25,5,-120,4.41,1.68,2.16,25,[0xffc478],angle)
  const assembled=b.finish(new Scene()).geometry
  const g=assembled.index?assembled.toNonIndexed():assembled
  for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
  const p=g.attributes.position,a=new Vector3(),u=new Vector3(),v=new Vector3()
  for(let i=0;i<p.count;i+=3){
   a.fromBufferAttribute(p,i)
   u.fromBufferAttribute(p,i+1).sub(a)
   v.fromBufferAttribute(p,i+2).sub(a)
   assert.ok(u.cross(v).lengthSq()>1e-12)
  }
 }
})

test('moving sunlight stays on whole shadow texels in three environments',()=>{
 for(const [x,y,z,size] of [[-46,40,-40,42],[-34,37,-46,36],[-39,51,32,34]]){
  const sun=new DirectionalLight(),offset=new Vector3(x,y,z)
  const {camera,mapSize}=sun.shadow
  mapSize.set(1024,512)
  Object.assign(camera,{left:-size/2,right:size/2,top:size/2,bottom:-size/2})
  camera.updateProjectionMatrix()
  const follow=shadowFollow(sun,offset)
  for(let j=0;j<240;j++){
   follow(2*Math.sin(j*.19),j*.04,-j*.239)
   sun.updateMatrixWorld();sun.target.updateMatrixWorld();sun.shadow.updateMatrices(sun)
   assert.ok(sun.position.clone().sub(sun.target.position).distanceTo(offset)<1e-10)
   const p=new Vector3(0,0,0).project(camera)
   for(const n of [p.x*512,p.y*256])assert.ok(Math.abs(Math.round(n)-n)<1e-8)
  }
 }
})

test('all six riders keep reins and boots attached during gallop, jump, duck and rear at both detail levels',async()=>{
 const raw=gunzipSync(readFileSync('public/packs/mustang/sienna.glb.gz'))
 const asset=await new GLTFLoader().parseAsync(Uint8Array.from(raw).buffer,'')
 for(let id=0;id<6;id++){
  const m=mount(new Scene(),asset,false),bones=m.motion.b
  const rider=silks(m.root,bones,id),palette=rider.palette
  const h=horse(18,-42,.74)
  const end=(n:number,y=0)=>new Vector3(0,y,0).applyMatrix4(palette[n])
  const local=(name:string)=>m.root.worldToLocal(bones[name].getWorldPosition(new Vector3()))
  let previous=new Vector3()
  for(let i=0;i<240;i++){
   const t=i/60
   h.gait=i<168?'gallop':'rest'
   h.speed=i<168?15:0;h.sprinting=i<168
   h.cycle=t*2.1;h.turn=.19*Math.sin(t*3)
   h.grounded=i<30||i>79;h.vy=h.grounded?0:4.5-9*(i-30)/49
   h.duck=i>=100&&i<160?Math.sin(Math.PI*(i-100)/60):0
   h.rear=i<168?0:(i-168)/71
   m.draw(h,t)
   rider(h,t,undefined,undefined,!!(i%2))
   if(i<2){
    const slots=rider.mesh.geometry.attributes.joint.array
    assert.ok(slots.every(n=>Number.isInteger(n)&&n>=0&&n<palette.length))
    assert.equal(slots.includes(20),i===0)
   }
   assert.ok(palette.every(p=>p.elements.every(Number.isFinite)))
   if(i>=30&&i<=80)assert.ok(previous.distanceTo(end(1))<.09,'head moved abruptly at '+i)
   previous=end(1)
   for(const side of ['L','R']){
    const n=side==='L'?4:11,last=side==='L'?18:19
    assert.ok(Math.abs(end(n).distanceTo(end(n+1))-.31)<1e-6)
    assert.ok(Math.abs(end(n+1).distanceTo(end(n+6))-.328)<1e-6)
    assert.ok(end(n+6,1).distanceTo(end(last))<1e-6)
    assert.ok(end(last,1).distanceTo(local('Bit'+side))<1e-6)
    if(id===0){
     const {attribute,grip}=rider.hands![side==='L'?0:1]
     const center=(i:number)=>new Vector3().fromBufferAttribute(attribute,i)
       .lerp(new Vector3().fromBufferAttribute(attribute,i+3),.5)
     assert.ok(grip.position.distanceTo(end(n+1,1))<1e-6)
     assert.ok(center(0).distanceTo(grip.position)<1e-6)
     assert.ok(center(18*4).distanceTo(local('Bit'+side))<1e-6)
    }
    assert.ok(end(n+4).distanceTo(local('Stirrup'+side))<.063)
   }
  }
 }
})

test('horse ears orient outward, rear posture keeps stifles compact and feet planted, scarf drapes at rest, and rear edge rivals fade',async()=>{
 const raw=gunzipSync(readFileSync('public/packs/mustang/sienna.glb.gz'))
 const asset=await new GLTFLoader().parseAsync(Uint8Array.from(raw).buffer,'')
 const m=mount(new Scene(),asset,false),bones=m.motion.b
 const rider=silks(m.root,bones,0),palette=rider.palette
 const h=horse(0,0,0)
 const earForward=(name:string)=>{
  const o=bones[name].getWorldPosition(new Vector3())
  return bones[name].localToWorld(new Vector3(0,0,-1)).sub(o)
 }
 h.listen=1;m.draw(h,0)
 assert.ok(earForward('EarL').x< -0.5,'left ear should orient outward left on listen=+1')
 h.listen=-1;m.draw(h,0)
 assert.ok(earForward('EarR').x>0.5,'right ear should orient outward right on listen=-1')
 h.listen=0;m.draw(h,0)
 const restL=bones.LHHoof.getWorldPosition(new Vector3()).y
 const restR=bones.RHHoof.getWorldPosition(new Vector3()).y
 for(const rear of [0.35,0.5,0.7,1.0]){
  h.rear=rear;m.draw(h,rear)
  assert.ok(Math.abs(bones.LHHoof.getWorldPosition(new Vector3()).y-restL)<0.015)
  assert.ok(Math.abs(bones.RHHoof.getWorldPosition(new Vector3()).y-restR)<0.015)
  assert.ok(bones.LHLower.getWorldPosition(new Vector3()).y>h.y+0.72)
  assert.ok(bones.LHUpper.getWorldPosition(new Vector3()).y>h.y+0.90)
 }
 h.rear=0;h.speed=0;m.draw(h,0);rider(h,0,undefined,undefined,false)
 const base=(i:number)=>new Vector3(0,0,0).applyMatrix4(palette[i])
 const tip=(i:number)=>new Vector3(0,1,0).applyMatrix4(palette[i])
 assert.ok(tip(2).y<base(2).y-0.5,'ponytail should drape down at rest')
 assert.ok(tip(3).y<base(3).y-0.5,'scarf should drape down at rest')
 h.speed=14;h.gait='gallop';m.draw(h,1);rider(h,1,undefined,undefined,false)
 assert.ok(tip(3).z>base(3).z+0.5,'scarf should stream trailing back at gallop')
 const v=new RiderCamera();v.mode=2;h.rear=1;h.speed=0
 v.update(h,1)
 const clearBg=horse(-3.72,2.38,0);clearBg.y=h.y
 assert.equal(rearEdgeFade(v.camera,clearBg),1)
 const right=new Vector3(1,0,0).applyQuaternion(v.camera.quaternion)
 const fwd=new Vector3(0,0,-1).applyQuaternion(v.camera.quaternion)
 const clipped=Object.assign(horse(),{
  x:v.camera.position.x+fwd.x*8-right.x*4.4,
  y:h.y,
  z:v.camera.position.z+fwd.z*8-right.z*4.4,
  yaw:0
 })
 assert.ok(rearEdgeFade(v.camera,clipped)<0.05)
})
