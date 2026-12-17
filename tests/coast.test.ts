import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Save} from '../src/progress/save.ts'
import {valid} from '../src/progress/profile.ts'
import {horse,stepHorse} from '../src/ride/horse.ts'
import {Voyage} from '../src/coast/voyage.ts'

const store=()=>{
 let raw:string|null=null
 return {getItem:()=>raw,setItem:(_:string,s:string)=>{raw=s}}
}
function ride(v:Voyage){
 const {x,z,yaw}=v.landing,h=horse(x,z,yaw)
 h.breed=v.save.p.mount
 h.y=v.ground.sampleSupport(x,z).height
 for(let i=0;i<9600&&!v.done;i++){
  const before={x:h.x,z:h.z},cmd={drive:1}
  v.guide(h,cmd)
  stepHorse(h,cmd,v.ground,[])
  v.tick(h,before)
  if(!v.complete&&v.atClue(h)&&h.speed<1)return h
 }
 assert.ok(v.done,JSON.stringify({x:h.x,z:h.z,step:v.step,high:v.book.high,speed:h.speed}))
 return h
}
for(const high of [false,true])for(const breed of [0,1,2,3]){
 test('Coast · both views and all shutters, '+(high?'high':'low')+' first, horse '+breed,()=>{
  const storage=store(),save=new Save(storage)
  save.change(p=>{p.owned=[0,1,2,3];p.mount=breed})
  const v=new Voyage(save)
  if(high)assert.ok(v.changeTide(horse(0,-65)))
  for(const tide of [high,!high]){
   assert.equal(v.book.high,tide)
   const h=ride(v)
   assert.equal(h.surface,tide?'wood':'dirt')
   assert.equal(v.changeTide(h),false)
   assert.ok(v.discover(h))
   assert.ok(!v.discover(h))
   const again=new Voyage(new Save(storage))
   assert.equal(again.book.marks,v.book.marks)
   const {x,z}=again.landing
   assert.ok(again.ground.sampleSupport(x,z).valid)
   v.reset(1)
   if(!v.complete)assert.ok(v.changeTide(horse(0,-65)))
  }
  ride(v)
  const after=new Save(storage)
  assert.equal(after.p.coast?.lit,breed)
  after.change(p=>{p.mount=(breed+1)%4})
  assert.equal(new Voyage(after).book.lit,breed)
 })
}
test('An out-of-order shutter keeps progress and relights the requested gate',()=>{
 const save=new Save(store())
 save.change(p=>{p.coast={high:false,marks:3,post:1}})
 const v=new Voyage(save),h=horse(-9,-546)
 v.tick(h,{x:-9,z:-544})
 assert.equal(v.step,0)
 assert.match(v.hint,/gold/)
 assert.equal(v.done,false)
 assert.equal(v.changeTide(h),false)
 const fast=horse(0,-65)
 fast.speed=4
 assert.equal(v.changeTide(fast),false)
 assert.equal(v.ground.high,false)
})
test('The green knot remembers its finder independently of the fourth lamp',()=>{
 const save=new Save(store()),v=new Voyage(save),h=horse(48,-130)
 assert.equal(v.inspectBoat(horse()),false)
 assert.ok(v.ground.sampleSupport(h.x,h.z).valid&&v.inspectBoat(h))
 save.change(p=>{p.owned.push(1);p.mount=1})
 assert.ok(v.changeTide(horse(0,-65)))
 assert.ok(v.ground.sampleSupport(h.x,h.z).valid&&v.inspectBoat(h))
 assert.equal(v.book.skiff,0)
 assert.equal(v.book.marks,0)
 assert.equal(v.done,false)
})
test('Old saves survive, invalid memories fail closed',()=>{
 const save=new Save(store())
 const p=JSON.parse(JSON.stringify(save.p))
 assert.ok(valid(p))
 for(const coast of [{high:false,marks:0,post:0,lit:0},{high:true,marks:3,post:1,lit:3},{high:true,marks:4,post:0}]){
  assert.equal(valid({...p,coast}),false)
 }
})

