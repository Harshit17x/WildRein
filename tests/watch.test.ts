import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Save} from '../src/progress/save.ts'
import {valid} from '../src/progress/profile.ts'
import {horse,stepHorse} from '../src/ride/horse.ts'
import {Voyage} from '../src/coast/voyage.ts'
import type {Ride} from '../src/coast/watch.ts'
const storage=()=>{
 let raw:string|null=null
 return {getItem:()=>raw,setItem:(_:string,s:string)=>{raw=s}}
}
function launch(v:Voyage,mode:Ride){
 v.select(mode)
 const {x,z,yaw}=v.landing,h=horse(x,z,yaw)
 h.breed=v.mount
 h.y=v.ground.sampleSupport(x,z).height
 return h
}
function ride(v:Voyage,h:ReturnType<typeof horse>,sprint:boolean,until=100){
 const w=v.watch!
 for(let i=0;i<7800&&w.next<until&&!w.result;i++){
  const prev={x:h.x,z:h.z},cmd={drive:1,sprint}
  v.guide(h,cmd)
  stepHorse(h,cmd,v.ground,[])
  v.tick(h,prev)
  assert.ok(v.ground.sampleSupport(h.x,h.z).valid)
 }
 assert.ok(w.result||w.next===until,'stalled at '+w.next+' ('+h.x+', '+h.z+')')
 return w
}
for(const breed of [0,1,2,3])test('Race both lights and retain the fastest clean run on horse '+breed,()=>{
 const raw=storage(),save=new Save(raw)
 save.change(p=>{p.owned=[0,1,2,3];p.mount=breed;p.coast={post:2,marks:2,high:true}})
 const v=new Voyage(save)
 for(const mode of ['beach','ridge'] as const){
  const h=launch(v,mode)
  assert.equal(v.ground.high,mode==='ridge')
  assert.equal(v.changeTide(horse(0,-65)),false)
  for(let i=0;i<180;i++){v.guide(h,{});v.tick(h,h)}
  assert.equal(v.watch!.ticks,0)
  const first=ride(v,h,true)
  assert.equal(first.next,first.road.gates.length)
  assert.match(first.result,/Beat the light/)
  const slow=ride(v,launch(v,mode),false)
  assert.ok(slow.ticks>first.ticks)
  assert.equal(new Save(raw).p.coast![mode],first.ticks)
 }
 v.select()
 assert.equal(v.book.post,2)
 assert.equal(v.book.marks,2)
 assert.equal(v.ground.high,true)
})
test('Miss, reverse crossing and wrong-way shortcut do not award a split',()=>{
 const v=new Voyage(new Save(storage())),h=launch(v,'beach'),w=v.watch!
 w.count=0
 for(const x of [5,7,12]){
  h.x=x;h.z=-66;v.tick(h,{x,z:-64})
  assert.equal(w.next,0)
  assert.ok(w.missed)
  h.x=0;h.z=-64;v.tick(h,{x:0,z:-66})
  assert.equal(w.next,0)
 }
 h.z=-66;v.tick(h,{x:0,z:-64})
 assert.equal(w.next,1)
 v.select()
 assert.equal(v.book.beach,undefined)
})
test('A full stop reveals each bell. Interrupt and resume the loan without touching the home mount',()=>{
 const raw=storage(),v=new Voyage(new Save(raw)),first=launch(v,'bells')
 assert.equal(v.mount,3)
 const w=ride(v,first,false,2)
 assert.equal(w.next,2)
 const fresh=new Voyage(new Save(raw)),h=launch(fresh,'bells')
 assert.equal(fresh.watch!.next,2)
 const end=ride(fresh,h,false)
 assert.ok(Math.abs(h.yaw)<.55,'face the mare')
 end.reply(h)
 assert.equal(fresh.book.heard,true)
 let calls=0
 for(let i=0;i<255;i++){h.tick++;fresh.tick(h,h);if(end.answering)calls++}
 assert.equal(calls,2)
 fresh.select()
 assert.equal(fresh.mount,0)
 assert.deepEqual(fresh.save.p.owned,[0])
 assert.equal(fresh.book.bells,5)
 assert.equal(fresh.book.marks,0)
 assert.equal(fresh.ground.trail,false)
})
test('Swimming past a bell or moving at the last moment breaks the listening interval',()=>{
 const v=new Voyage(new Save(storage())),h=launch(v,'bells'),w=v.watch!
 Object.assign(h,w.gate)
 for(let i=0;i<77;i++)v.tick(h,h)
 assert.equal(w.next,0)
 h.speed=2;v.tick(h,h);assert.equal(w.wait,0)
 h.speed=0;h.grounded=false;v.tick(h,h);assert.equal(w.wait,0)
 assert.equal(v.book.bells,undefined)
 for(const bad of [{heard:true},{bells:6},{ridge:-1},{beach:1.2}]){
  assert.equal(valid({...v.save.p,coast:{...v.book,...bad}}),false)
 }
})
