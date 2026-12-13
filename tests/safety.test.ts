import test from 'node:test'
import assert from 'node:assert/strict'
import {stepHorse,horse,type RideEvent} from '../src/ride/horse.ts'
import {world,B,trailX,F} from '../src/world/surface.ts'
import {RiderCamera} from '../src/view/camera.ts'
test('side fences are part of the simulation even without rendering',()=>{
 assert.equal(world.sweep({x:5,z:-12},{x:8,z:-12},.48)?.kind,'wall')
})

test('a refusal is a standstill, including before releasing throttle',()=>{
 const h=horse(0,2-F),events:RideEvent[]=[]
 h.speed=8
 for(let i=0;i<80;i++)stepHorse(h,{drive:1},world,events)
 assert.equal(h.speed,0)
 assert.equal(h.gait,'rest')
})
test('off-road surface rolls into the distant hills',()=>{
 assert.ok(world.sampleSupport(-65,-115).height>7)
})
test('can brake, step back and retry after riding into the rail',()=>{
 const h=horse(trailX(F),4-F)
 h.speed=11
 const events:RideEvent[]=[]
 for(let i=0;i<90;i++)stepHorse(h,{drive:1},world,events)
 for(let i=0;i<60;i++)stepHorse(h,{drive:-1},world,events)
 for(let i=0;i<380;i++)stepHorse(h,{drive:-1,backTap:i===0},world,events)
 assert.ok(h.z>7-F)
 for(let i=0;i<240;i++)stepHorse(h,{drive:1,jump:i===127},world,events)
 assert.ok(h.z<-F)
})
test('comfort fixes horizon and lens while camera look remains bounded',()=>{
 const v=new RiderCamera(),h=horse(0,-B)
 v.comfort=true;h.speed=18
 for(let i=0;i<90;i++){
  h.cycle+=.03;h.landing=.35
  v.update(h,1/60)
  assert.equal(v.camera.position.y,2.35)
  assert.equal(v.camera.rotation.z,0)
  assert.equal(v.camera.rotation.x,-.128)
  assert.equal(v.camera.fov,62)
 }
 v.look(1e8,1e8)
 for(let i=0;i<90;i++)v.update(h,1/60)
 assert.ok(v.yaw<1.65&&v.yaw>1.62&&v.pitch>-.6&&v.pitch<-.57)
})
test('touch braking can be followed by deliberate reverse',async()=>{
 const {Actions}=await import('../src/input/actions.ts')
 const a=new Actions()
 a.stickY=-1
 assert.equal(a.readCommand(1).backTap,true)
 assert.equal(a.readCommand(2).backTap,false)
})
test('a near-stationary jump cannot slip through the rail when descending',()=>{
 for(const sign of [-1,1]){
  const h=horse(trailX(F),sign*.541-F,sign>0?0:Math.PI)
  for(let i=0;i<160;i++)stepHorse(h,{drive:1,jump:i===0},world,[])
  assert.ok((h.z+F)*sign>=.54)
 }
})
