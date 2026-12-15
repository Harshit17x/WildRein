import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {DirectionalLight,Scene,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {horse} from '../src/ride/horse.ts'
import {mount} from '../src/view/horse.ts'
import {silks} from '../src/view/silks.ts'
import {Batch} from '../src/view/geometry.ts'
import {pitchedRoof,voussoirs} from '../src/view/joinery.ts'
import {shadowFollow} from '../src/view/sun.ts'

test('rotated roof and arch assemblies have finite geometry and no collapsed triangles',()=>{
 for(const angle of [0,Math.PI/2,-1.29]){
  const b=new Batch()
  pitchedRoof(b,13,4.09,-17,2.85,4,.78,angle,0xffffff,0x40211a,0x713414)
  voussoirs(b,25,5,-120,4.41,1.68,2.16,25,[0xffc478],angle)
  const g=b.finish(new Scene()).geometry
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
    assert.ok(end(n+4).distanceTo(local('Stirrup'+side))<.063)
   }
  }
 }
})
