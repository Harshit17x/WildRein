import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {horse} from '../src/ride/horse.ts'
import {reins} from '../src/view/reins.ts'
import {RiderCamera} from '../src/view/camera.ts'
import {reinMotion} from '../src/view/reinMotion.ts'

function fixture(){
 const root=new T.Group(),bones:Record<string,T.Bone>={}
 root.position.set(18,3,-9);root.rotation.set(.15,1.7,-.12)
 for(const side of [-1,1]){
  const name=side<0?'L':'R'
  const bit=bones['Bit'+name]=new T.Bone(),hand=bones['Hand'+name]=new T.Bone()
  bit.position.set(side*.113,1.329,-1.457)
  hand.position.set(side*.283,1.762,-.74)
  root.add(bit,hand)
 }
 const tack=reins(root,bones)
 root.updateMatrixWorld(true)
 return {...tack,h:horse()}
}

test('reins follow both gloves and the bit through a turn, jump and tuck',()=>{
 const {links,pose,h}=fixture()
 for(const low of [0,1])for(const fov of [50,80])for(const turn of [-1,1])for(const grounded of [true,false]){
  pose({...h,turn,grounded,duck:low,speed:11,cycle:.6},3,1,low,fov)
  const loops=links.map(({attribute,grip,bit,g})=>{
   const point=(i:number)=>new T.Vector3().fromBufferAttribute(attribute,i)
   const center=(i:number)=>point(i).lerp(point(i+3),.5)
   assert.ok(center(0).distanceTo(grip.position)<1e-6)
   assert.ok(center(18*4).distanceTo(bit.position)<1e-6)
   assert.ok(g.attributes.normal.array.every(Number.isFinite))
   return center(attribute.count-4)
  })
  assert.ok(loops[0].distanceTo(loops[1])<1e-6)
 }
})

test('the inside hand draws back, both squeeze the brake and release over a jump',()=>{
 const {links,pose,h}=fixture()
 const gloves=links.map(l=>l.grip.children[0] as T.Mesh)
 const tension=()=>gloves.map(m=>m.morphTargetInfluences![0])
 pose(h,0,1,0)
 const rest=tension(),z=links.map(l=>l.grip.position.z)
 pose({...h,turn:1},0,1,0)
 assert.ok(tension()[1]>tension()[0])
 assert.ok(links[1].grip.position.z>z[1]&&links[0].grip.position.z<z[0])
 pose({...h,braking:1},0,1,0)
 assert.ok(tension().every((v,i)=>v>rest[i]))
 pose({...h,grounded:false,vy:0},0,1,0)
 assert.ok(tension().every((v,i)=>v<rest[i]&&links[i].grip.position.z<z[i]))
})

test('sprinting narrows and lowers the hands progressively at different frame rates',()=>{
 const result=[30,60,120].map(rate=>{
  const {links,pose,h}=fixture()
  h.speed=13;h.gait='gallop'
  const hand=links[1].grip
  pose(h,0,1,0)
  const start=hand.position.clone()
  h.sprinting=true
  for(let i=1;i<=rate/2;i++){
   pose(h,i/rate,1,0)
   if(i===1)assert.ok(start.distanceTo(hand.position)<.05)
  }
  assert.ok(hand.position.y<start.y-.03&&hand.position.z<start.z-.07&&hand.position.x<start.x-.03)
  return hand.position
 })
 assert.ok(result.every(p=>p.distanceTo(result[0])<1e-6))
})

test('a falling bit draws its own wrist forward and down, with less movement in comfort mode',()=>{
 const {links,pose,h}=fixture()
 h.speed=4;h.gait='trot'
 const [left,right]=links
 function travel(motion:number){
  left.bit.position.y=1.33;left.bit.updateMatrixWorld()
  pose(h,1,motion,0)
  const start=left.grip.position.clone(),other=right.grip.position.clone()
  left.bit.position.y-=.08;left.bit.updateMatrixWorld()
  pose(h,1,motion,0)
  assert.ok(other.equals(right.grip.position))
  return start.sub(left.grip.position)
 }
 const normal=travel(1)
 assert.ok(normal.z>.025&&normal.y>.02)
 assert.ok(travel(.26).length()<normal.length()*.3)
})

test('the thumb stays locked while the lower fingers release and retake over a jump',()=>{
 const {links,pose,h}=fixture()
 const hand=links[0].grip,weights=(hand.children[0] as T.Mesh).morphTargetInfluences!
 pose({...h,gather:3},1,1,0)
 const gather=weights[0]
 pose({...h,grounded:false,vy:0},1.4,1,0)
 assert.ok(weights[1]>.4&&weights[0]<.1&&weights[2]<.1&&gather>.4)
 const apex=hand.position.z
 pose({...h,grounded:false,vy:-4.5},1.8,1,0)
 const descent=hand.position.clone()
 pose({...h,landing:.36},1.81,1,0)
 assert.ok(hand.position.distanceTo(descent)<.005&&hand.position.z>apex+.08)
 pose({...h,landing:.12},2.05,1,0)
 assert.ok(weights[0]>.4&&hand.position.z>descent.z)
})

test('the starting call gives rein before peak rear and takes up slack after touchdown',()=>{
 const h=horse(),action=reinMotion()
 const at=(rear:number)=>({...action.sample({...h,rear},rear,1,1.32)})
 const base=at(0),rise=at(.24),top=at(.5),settle=at(.9)
 assert.ok(rise.reach>base.reach+.1&&top.slack>base.slack+.1)
 assert.ok(top.fingers<base.fingers&&top.pinch>.4&&settle.fingers>base.fingers)
 assert.ok(Math.abs(at(1).reach-base.reach)<1e-6)
})

test('both saddle heights keep the hands beside the mane on an uphill duck',()=>{
 for(const low of [0,1]){
  const {links,pose,h}=fixture(),camera=new RiderCamera()
  camera.mode=camera.low=low
  camera.update(h,1/60)
  h.y+=.16;h.duck=1;h.speed=12;h.gait='gallop'
  camera.update(h,1/60)
  pose(h,1,1,low)
  assert.ok(camera.camera.position.y-h.y>1.86)
  for(const {grip} of links)assert.ok(Math.abs(grip.position.x)>.34&&grip.position.z<-.88)
 }
})
