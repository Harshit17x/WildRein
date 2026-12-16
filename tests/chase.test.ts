import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {RiderCamera} from '../src/view/camera.ts'
import {horse} from '../src/ride/horse.ts'
import {fresh,valid} from '../src/progress/profile.ts'
import {overhead,terrain,millX,millZ} from '../src/world/surface.ts'
import {selectCourse,courseHeight,obstacles,point} from '../src/race/course.ts'

test('head stays default and existing body saves keep their meaning',()=>{
 const v=new RiderCamera(),p=fresh(),h=horse()
 v.update(h,1)
 assert.equal(v.mode,0)
 assert.equal(v.camera.position.y,h.y+2.35)
 assert.equal(p.settings.camera,0)
 for(const i of [0,1,2,3,-1,1.5]){
  p.settings.camera=i
  assert.equal(valid(p),[0,1,2].includes(i))
 }
})

test('chase keeps rider and feet in frame through lens, orbit and aspect changes',()=>{
 for(const aspect of [16/9,821/462,1,9/16])for(const fov of [50,62,80])for(const yaw of [-1.6,0,1.6]){
  const v=new RiderCamera(),h=horse()
  v.camera.aspect=aspect;v.camera.updateProjectionMatrix()
  v.mode=2;v.fov=fov;v.look(yaw,0)
  v.update(h,1)
  v.camera.updateMatrixWorld()
  for(const [x,y,z] of [[0,2.8,0],[.25,0,1],[-.25,0,-1],[0,1.7,-1.85],[0,1,1.4]]){
   const p=new Vector3(x,h.y+y,z).project(v.camera)
   assert.ok(Math.abs(p.x)<.98&&Math.abs(p.y)<.98&&p.z<1,JSON.stringify({aspect,fov,yaw,p}))
  }
 }
})

test('heading follows the short arc, smooths consistently and resets on transfer',()=>{
 const positions:Vector3[]=[]
 for(const fps of [30,60,120]){
  const v=new RiderCamera(),h=horse()
  h.yaw=Math.PI-.1;v.mode=2;v.update(h,0)
  h.yaw=-Math.PI+.1
  for(let i=0;i<fps/2;i++){
   v.update(h,1/fps)
   assert.ok(v.camera.position.z< -4)
  }
  positions.push(v.camera.position.clone())
  v.reset();h.yaw=0;h.y+=100;v.update(h,0)
  assert.ok(v.camera.position.z>4&&v.camera.position.y>100)
 }
 assert.ok(positions.every(p=>p.distanceTo(positions[0])<1e-6))
})

test('comfort removes bank, stride, impact, and lens effects while preserving clearance',()=>{
 const v=new RiderCamera(),h=horse()
 v.mode=2;v.comfort=true;v.update(h,1)
 const rest=v.camera.position.clone()
 Object.assign(h,{speed:18,turn:.94,landing:.23,refusal:.4,tick:62})
 v.update(h,2)
 assert.equal(v.camera.fov,62)
 assert.equal(v.camera.rotation.z,0)
 assert.equal(v.bob,0)
 assert.ok(v.camera.position.distanceTo(rest)<1e-6)
 v.comfort=false;v.update(h,1)
 assert.ok(v.camera.fov>66&&Math.abs(v.camera.rotation.z)>.005)
 v.zoom=false;v.update(h,1)
 assert.equal(v.camera.fov,62)
 h.rear=.8;v.update(h,1)
 assert.equal(v.camera.fov,48)
 h.rear=0;v.update(h,1)
 assert.equal(v.camera.fov,62)
})

test('chase compresses at the mill and lowers under every duck on all courses',()=>{
 const v=new RiderCamera()
 v.mode=2
 const h=horse(millX,millZ-6)
 v.update(h,0)
 assert.ok(v.camera.position.z<millZ-4)
 for(const o of overhead)for(const yaw of [0,Math.PI]){
  const h=horse(o.x,-o.s,yaw)
  v.reset();v.update(h,1)
  assert.ok(v.camera.position.y-h.y<1.95)
 }
 for(const id of [0,1,2]){
  selectCourse(id)
  for(const o of obstacles.filter(o=>o.duck)){
   const h=Object.assign(horse(),point(o.s+4,0),{racing:true})
   v.reset();v.update(h,1)
   assert.ok(v.camera.position.y-h.y<1.95)
  }
 }
 selectCourse(0)
})

test('chase camera never clips underground on steep slopes in valley or courses',()=>{
 const v=new RiderCamera()
 v.mode=2
 const valleyH=horse(-25,-300,Math.PI)
 v.look(1.5,-.55);v.update(valleyH,1)
 assert.ok(v.camera.position.y>=terrain(v.camera.position.x,v.camera.position.z)+0.44)
 for(const id of [0,1,2]){
  selectCourse(id)
  const h=Object.assign(horse(),point(250,0),{racing:true})
  for(const yaw of [-1.5,1.5]){
   v.reset();v.look(yaw,-.55);v.update(h,1)
   assert.ok(v.camera.position.y>=courseHeight(v.camera.position.x,v.camera.position.z)+0.44)
  }
 }
 selectCourse(0)
})
