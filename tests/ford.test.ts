import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ford} from '../src/discovery/ford.ts'
import {Journal,paths} from '../src/discovery/sites.ts'
test('the marked trails are open between sites, including the approach past the stable',()=>{
 const f=new Ford()
 for(const [x,z,a,b] of [...paths,[59,55,-2,6]]){
  for(let i=0;i<=200;i++){
   const t=i/200
   assert.ok(f.sampleSupport(x+(a-x)*t,z+(b-z)*t).valid)
  }
 }
})
test('four seals or three distinct events must include the bank clue',()=>{
 const j=new Journal()
 for(const id of [4,1,2,2,5])j.mark(id)
 assert.equal(j.seals.size,3)
 assert.ok(!j.eligible)
 j.mark(3)
 assert.ok(j.eligible)
 assert.equal(j.mark(3),false)
 const k=new Journal()
 for(const race of ['sprint','sprint','two','three'])k.events.add(race)
 assert.ok(!k.eligible)
 k.mark(3);assert.ok(k.eligible)
})
test('late scenery, missing eligibility, Classic and Q spam never open an invalid ford',()=>{
 const f=new Ford()
 assert.equal(f.wake(0,2,true,false),false)
 f.ready=true
 assert.equal(f.wake(0,2,false,false),false)
 assert.equal(f.wake(0,2,true,true),false)
 assert.equal(f.wake(20,1,true,false),false)
 assert.equal(f.sampleSupport(0,-50).valid,false)
 assert.ok(f.wake(0,2,true,false))
 for(let i=0;i<100;i++)assert.equal(f.wake(0,-20,true,false),false)
 assert.equal(f.sampleSupport(0,-50).valid,false)
 for(let i=0;i<120;i++)f.step(2)
 assert.ok(f.sampleSupport(0,-50).valid)
 assert.ok(!f.sampleSupport(5,-50).valid)
 for(const z of [-1,-35,-65,-28,2])f.step(z)
 assert.ok(!f.active)
})
test('nearest safe bank on interruption, departure, return and a single island claim',()=>{
 const f=new Ford()
 f.ready=true
 assert.equal(f.restore(-44).z,3)
 assert.equal(f.restore(-65).z,-101)
 for(const dir of [1,-1]){
  assert.ok(f.wake(0,dir===1?2:-101,true,false))
  for(let i=0;i<120;i++)f.step(dir===1?2:-101)
  for(let i=0;i<=101;i++){
   const z=dir===1?-i:i-99
   assert.ok(f.sampleSupport(0,z).valid)
   f.step(z)
  }
  assert.ok(!f.active)
 }
 const j=new Journal()
 assert.equal(j.mark(10),false)
 for(const id of [1,3,4,2])j.mark(id)
 j.tide=true
 assert.ok(j.mark(10));assert.ok(!j.mark(10))
})
