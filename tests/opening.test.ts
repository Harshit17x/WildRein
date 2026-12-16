import test from 'node:test'
import assert from 'node:assert/strict'
import {Trail,length,homeWidth} from '../src/ride/trail.ts'
import {horse,stepHorse,type RideEvent} from '../src/ride/horse.ts'
import {loop,orchardFence,roadDistance,world} from '../src/world/surface.ts'
import {columns} from '../src/world/land.ts'
import {approach} from '../src/ride/efforts.ts'

test('ground rows keep the same stride across tiles and the entire loop has a clear line',()=>{
 const n=columns(0).length
 for(let s=-64;s<=384;s++){
  const line=columns(s)
  assert.equal(line.length,n)
  assert.ok(line.every((p,i)=>i===0||p[0]>line[i-1][0]))
 }
 assert.ok(length>725&&length<755)
 for(const [i,p] of loop.points.entries()){
  if(!i)continue
  const q=loop.points[i-1]
  assert.equal(world.sweep({x:q.x,z:-q.s},{x:p.x,z:-p.s},2.5),null,'step '+i)
  assert.equal(world.sampleSupport(p.x,-p.s).material,'dirt')
 }
 assert.ok(orchardFence.length>25)
 assert.ok(orchardFence.every(p=>roadDistance(p.x,p.s)>5.5))
 const wall=orchardFence[3],p=loop.points[wall.i]
 assert.equal(world.sweep({x:p.x,z:-p.s},{x:wall.x,z:-wall.s},.48)?.kind,'wall')
})
test('only a forward home crossing between posts ends the last leg, even at sprint speed',()=>{
 for(const speed of [.25,5,12.5,18.06]){
  const t=new Trail(),h=horse(0,speed/120,Math.PI)
  h.speed=speed;h.distance=735
  const prev={x:0,z:-h.z}
  assert.equal(t.advance(h,prev),'')
  t.next=5
  h.x=homeWidth+.01
  assert.equal(t.advance(h,{...prev,x:h.x}),'')
  h.x=0;h.speed=-speed
  assert.equal(t.advance(h,prev),'')
  h.speed=speed
  assert.equal(t.advance(h,{x:0,z:1}),'')
  assert.equal(t.advance(h,prev),'Home')
  assert.ok(t.complete)
  assert.equal(h.z,0);assert.equal(h.speed,0)
  assert.equal(t.advance(h,prev),'')
  t.reset();assert.equal(t.complete,false);assert.equal(t.leg,0)
 }
})
test('manual steering takes priority, and the descent cue agrees with the next chevrons',()=>{
 const t=new Trail(),p=loop.points[124],q=loop.points[125],h=horse(p.x,-p.s,Math.atan2(q.x-p.x,q.s-p.s))
 h.speed=10;t.next=3;t.orchard=2
 assert.match(t.guidance(h).turn,/right/i)
 const c={drive:1,steer:-.38,sprint:true}
 assert.equal(t.guide(h,c),c)
 assert.equal(t.guide(h,{drive:-1}).drive,-1)
})
for(const sprint of [false,true])test('gold cues work immediately and at 350ms on both approaches, sprint '+sprint,()=>{
 for(const lag of [0,6,12,18,21,24,30]){
  const t=new Trail(),h=horse(),events:RideEvent[]=[],seen=new Set<string>()
  let tick=-1,duck=false
  while(!t.complete&&!t.stopped&&h.tick<4800){
   const c=approach(h),id=t.leg+'/'+c?.id
   if(c?.now&&!seen.has(id)){tick=h.tick+lag;duck=c.duck;seen.add(id)}
   const prev={x:h.x,z:h.z}
   events.length=0
   stepHorse(h,t.guide(h,{drive:1,sprint,jump:tick===h.tick&&!duck,duck:tick===h.tick&&duck}),world,events)
   t.advance(h,prev)
   for(const e of events)t.credit(e,h)
  }
  if(lag<=21){assert.equal(t.clean,8);assert.ok(t.complete)}
  else assert.ok(t.complete||t.stopped&&t.railStops===1)
 }
})
for(const sprint of [false,true])test('assisted return crosses every gate with all eight clean passes, sprint '+sprint,()=>{
 const t=new Trail(),h=horse(),events:RideEvent[]=[],marks=new Set<string>()
 const legs=new Set<number>()
 while(!t.complete&&h.tick<4800){
  const c=approach(h),id=t.leg+'/'+c?.id,act=c&&c.distance/h.speed<.52&&!marks.has(id)
  if(act)marks.add(id)
  const prev={x:h.x,z:h.z}
  legs.add(t.leg);events.length=0
  stepHorse(h,t.guide(h,{drive:1,sprint,jump:!!act&&!c.duck,duck:!!act&&c.duck}),world,events)
  t.advance(h,prev)
  for(const e of events){assert.notEqual(e.type,'refuse');t.credit(e,h)}
  assert.ok(roadDistance(h.x,-h.z)<1)
 }
 assert.equal(legs.size,8)
 assert.equal(t.clean,8)
 assert.ok(t.complete)
 assert.equal(h.z,0)
})
