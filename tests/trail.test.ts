import test from 'node:test'
import assert from 'node:assert/strict'
import {horse,stepHorse,type RideEvent} from '../src/ride/horse.ts'
import {F,B,M,trailX,world,loop} from '../src/world/surface.ts'
import {Trail} from '../src/ride/trail.ts'
import {approach} from '../src/ride/efforts.ts'
test('head-on refusal comes to rest and S backs up immediately',()=>{
 const h=horse(0,2-F),events:RideEvent[]=[]
 h.speed=8
 for(let i=0;i<80;i++)stepHorse(h,{drive:1},world,events)
 assert.equal(h.speed,0)
 assert.equal(h.gait,'rest')
 stepHorse(h,{drive:-1,backTap:true},world,events)
 assert.ok(h.speed<0)
})
test('cue is based on predicted plane crossing, suppressed on bypass, departure and flight',()=>{
 const h=horse(0,2.4-F)
 h.speed=5
 assert.equal(approach(h)?.now,true)
 h.grounded=false
 assert.equal(approach(h),undefined)
 h.grounded=true;h.z=10-F;h.speed=18
 h.x=trailX(F)+8
 assert.equal(approach(h),undefined)
 h.x=trailX(F);h.yaw=Math.PI
 assert.equal(approach(h),undefined)
 h.z=-F-10
 assert.equal(approach(h)?.now,true)
})
test('recovery is upstream of the upcoming obstacle in both directions',()=>{
 const t=new Trail()
 assert.equal(t.next,0)
 t.advance(horse(0,-B),{x:0,z:-B+1})
 assert.equal(t.next,1)
 let safe=t.recover()
 assert.ok(safe.z+F>30&&safe.z+F<66)
 assert.ok(Math.cos(safe.yaw)>.97)
 t.advance(horse(trailX(F),-F),{x:trailX(F),z:-F+1})
 t.advance(horse(trailX(M),-M),{x:trailX(M),z:-M+1})
 assert.equal(t.next,3)
 safe=t.recover()
 assert.ok(safe.z<-M&&Math.cos(safe.yaw)>.95)
 t.advance(horse(trailX(F),-F),{x:trailX(F),z:-F-1})
 assert.equal(t.next,3)
 for(const i of [45,96]){
  const p=loop.points[i],q=loop.points[i-1]
  t.advance(horse(p.x,-p.s),{x:q.x,z:-q.s})
 }
 t.advance(horse(trailX(F),-F),{x:trailX(F),z:-F-1})
 t.advance(horse(0,-B),{x:0,z:-B-1})
 t.advance(horse(),{x:0,z:-.2})
 assert.ok(t.complete)
})
