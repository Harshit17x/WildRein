import {test} from 'node:test'
import assert from 'node:assert/strict'
import {SunRoad} from '../src/sun/story.ts'
import {channel,currentTicks,hurdles,line,order} from '../src/sun/rain.ts'
import {Save} from '../src/progress/save.ts'
import {fresh,valid} from '../src/progress/profile.ts'
import {horse,stepHorse} from '../src/ride/horse.ts'

function visit(){
 let data=''
 const disk={getItem:()=>data||null,setItem:(_:string,t:string)=>{data=t}}
 const save=new Save(disk),road=new SunRoad(save),h=horse()
 function place(i:number){
  const {x,z,yaw}=road.reset(i)
  Object.assign(h,horse(x,z,yaw),{jungle:road.track,y:road.track.sampleSupport(x,z).height})
 }
 function tick(race=false){
  const r=road.below,gap=r?hurdles[r.next]+h.z:NaN
  const beat=race&&gap>0&&gap/h.speed<.5
  const c={drive:1,sprint:race&&!!r?.ticks&&-h.z<line&&h.stamina>4,jump:beat&&r!.next%2===0,duck:beat&&r!.next%2===1}
  road.guide(h,c);stepHorse(h,c,road.track,[]);road.tick(h,false)
 }
 function reach(target:()=>boolean,race=false){
  for(let i=0;i<5700;i++){
   tick(race)
   if(target())return
  }
  assert.fail(JSON.stringify([h.x,h.z,h.speed,road.below?.hold,road.below?.next,road.hint(h)]))
 }
 place(-6)
 reach(()=>road.atWell)
 assert.ok(road.book.rain)
 place(-3)
 return {road,h,save,disk,place,reach,tick}
}
for(const gift of [0,1])test('Rain Below · '+(gift?'garden':'spring')+', sluice, return and best time',()=>{
 const {road,h,save,disk,place,reach}=visit()
 const first=road.below!
 first.choose(1,h)
 assert.equal(first.note,0)
 reach(()=>first.solving)
 first.choose(0,h)
 assert.equal(first.note,0)
 first.choose(1,h);first.choose(1,h)
 assert.equal(first.note,1)
 first.choose(3,h)
 for(const k of order)first.choose(k,h)
 assert.equal(first.ground.locked,false)
 assert.equal(new Save(disk).p.sun?.rain?.opened,true)
 place(-3)
 const r=road.below!
 reach(()=>r.arrived,true)
 assert.equal(r.faults,0)
 assert.ok(r.result<currentTicks)
 r.choose(gift,h)
 const gold=save.p.gold
 assert.equal(gold,32)
 assert.equal(new Save(disk).p.sun?.rain?.partner,0)
 place(-3)
 const run=road.below!
 reach(()=>run.arrived)
 assert.equal(run.faults,5)
 assert.ok(run.result>currentTicks)
 assert.equal(run.memory.best,r.result)
 run.choose(1-gift,h)
 assert.equal(save.p.gold,gold)
 assert.equal(run.memory.gift,gift?'garden':'spring')
 assert.equal(road.book.step,0)
 place(-5)
 assert.ok(!road.below)
 assert.equal(h.jungle,road.ground)
})
test('Rain records cannot bypass the ride or claim a horse outside the stable',()=>{
 const p=fresh()
 p.sun={step:0,letters:0}
 assert.ok(valid(p))
 p.sun.rain={opened:false,best:1}
 assert.ok(!valid(p))
 p.sun.rain={opened:true,best:3000,partner:1,gift:'garden'}
 assert.ok(!valid(p))
 p.sun.rain.partner=0
 assert.ok(valid(p))
 p.sun.rain.lamp=0
 assert.ok(!valid(p))
})
test('An older supper save can discover the well and remember two different horses on replay',()=>{
 const {save,road,h,place,reach,disk}=visit()
 save.change(p=>{p.sun={step:5,letters:1,guest:'rider',partner:0,together:true,wear:false,vault:false}})
 place(-6)
 reach(()=>road.atWell)
 place(-3)
 const r=road.below!
 reach(()=>r.solving)
 for(const k of order)r.choose(k,h)
 reach(()=>r.arrived)
 r.choose(1,h)
 save.change(p=>{p.owned.push(1);p.mount=1})
 place(5)
 reach(()=>road.invitation)
 road.tick(h,true)
 assert.equal(road.lanternCount,7)
 assert.equal(road.book.rain?.lamp,1)
 save.change(p=>{p.mount=0;p.sun!.letters=7})
 place(5)
 reach(()=>road.invitation)
 road.tick(h,true)
 assert.equal(road.lanternCount,13)
 const saved=new Save(disk).p.sun!
 assert.equal(saved.guest,'rider')
 assert.equal(saved.rain?.partner,0)
 assert.equal(saved.rain?.lamp,1)
 assert.equal(saved.rain?.gift,'garden')
})
test('Locked gates and side walls stop jumps, with space for the horse through every bend',()=>{
 const {road}=visit(),ground=road.below!.ground
 const gate=()=>ground.sweep({x:0,z:-110},{x:0,z:-125},.45,true)
 assert.ok(gate())
 ground.locked=false
 assert.ok(!gate())
 for(let s=128;s<line;s++){
  const a={x:channel(s),z:-s}
  assert.ok(!ground.sweep(a,{x:channel(s+1),z:-s-1},.45,true))
  for(const d of [-1,1])assert.ok(ground.sweep(a,{x:a.x+d*9,z:a.z},.45,true))
 }
})
test('Every mount can clear all five crossings before the water reaches the line',()=>{
 for(const breed of [0,1,2,3]){
  const {save,road,h,reach}=visit()
  save.change(p=>{p.owned=[0,1,2,3];p.mount=breed})
  h.breed=breed
  const r=road.below!
  reach(()=>r.solving)
  for(const k of order)r.choose(k,h)
  reach(()=>r.arrived,true)
  assert.equal(r.faults,0)
  assert.ok(r.result<currentTicks,'Horse '+breed+' took '+r.result+' ticks')
  r.choose(0,h)
  assert.equal(r.memory.partner,breed)
 }
})
