import test from 'node:test'
import assert from 'node:assert/strict'
import {horse,stepHorse,type RideEvent} from '../src/ride/horse.ts'
import {world,trailX} from '../src/world/surface.ts'
import {Actions} from '../src/input/actions.ts'
import {Trail} from '../src/ride/trail.ts'
import {RiderCamera} from '../src/view/camera.ts'

function pass(s:number,dir:number,action='ride',speed=12.5,offset=0){
 const h=horse(trailX(s)+offset,dir*speed*.54-s,dir===1?0:Math.PI)
 if(offset){
  // Follow the bend so the wide pass stays inside the curved pasture fences.
  const slope=(trailX(s+1)-trailX(s-1))*.5
  h.x-=dir*speed*.54*slope
  h.y=world.sampleSupport(h.x,h.z).height
  h.yaw+=Math.atan(slope)
 }
 h.speed=speed
 const events:RideEvent[]=[]
 for(let i=0;i<74;i++)stepHorse(h,{drive:1,sprint:speed>13,
   duck:i===0&&action.includes('duck'),jump:i===0&&action.includes('jump')},world,events)
 return {events:events.filter(e=>['clear','brush','splash','refuse'].includes(e.type)),h}
}
for(const dir of [1,-1]){
 test('clear or splash once through the pool, direction '+dir,()=>{
  for(const speed of [8,12.5,18.06]){
   const a=pass(50,dir,'jump',speed)
   assert.deepEqual(a.events.map(e=>[e.type,e.foot]),[['clear','pool']])
  }
  const wet=pass(50,dir)
  assert.deepEqual(wet.events.map(e=>e.type),['splash'])
  assert.ok(wet.h.speed<12.5)
  assert.equal(pass(50,dir,'ride',12.5,4).events.length,0)
 })
 for(const [s,id] of [[125,'oak'],[251,'canvas']] as const){
  test(id+' can be ducked or avoided, jumping counts as a brush, direction '+dir,()=>{
   const good=pass(s,dir,'duck')
   assert.deepEqual(good.events.map(e=>[e.type,e.foot]),[['clear',id]])
   for(const action of ['ride','duck jump']){
    const miss=pass(s,dir,action)
    assert.deepEqual(miss.events.map(e=>e.type),['brush'])
    assert.ok(miss.h.speed<good.h.speed)
   }
   assert.equal(pass(s,dir,'ride',12.5,4.6).events.length,0)
  })
 }
}
test('tap ducks once, hold extends, comfort camera stays level, release restores',()=>{
 const a=new Actions(),h=horse(),c=new RiderCamera()
 c.comfort=true
 a.press('KeyE');a.release('KeyE')
 for(let i=1;i<50;i++)stepHorse(h,a.readCommand(i),world,[])
 c.update(h,1/60)
 assert.equal(h.duck,1)
 assert.ok(c.camera.position.y< h.y+2.05)
 assert.equal(c.camera.rotation.z,0)
 a.press('KeyE')
 for(let i=50;i<=170;i++)stepHorse(h,a.readCommand(i),world,[])
 assert.equal(h.duck,1)
 a.clear()
 for(let i=171;i<260;i++)stepHorse(h,a.readCommand(i),world,[])
 assert.equal(h.duck,0)
})
test('clearances cannot be farmed or credited from a reversed crossing',()=>{
 const trail=new Trail()
 const h=horse(0,-51)
 h.speed=12.5
 const [clear]=pass(50,1,'jump').events
 trail.credit(clear,h);trail.credit(clear,h)
 assert.equal(trail.clean,1)
 trail.next=5
 trail.credit(clear,h)
 assert.equal(trail.clean,1)
 h.yaw=Math.PI
 trail.credit(clear,h)
 assert.equal(trail.clean,2)
})
