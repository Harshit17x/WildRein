import test from 'node:test'
import assert from 'node:assert/strict'
import {Clock} from '../src/app/clock.ts'
import {clearance} from '../src/ride/rhythm.ts'
import {resetAtGate} from '../src/race/rules.ts'
import {Actions} from '../src/input/actions.ts'
import {horse,stepHorse,type RideEvent} from '../src/ride/horse.ts'
import {world,efforts} from '../src/world/surface.ts'
import {Sprint} from '../src/race/race.ts'
import {nextEffort} from '../src/race/opponent.ts'
import {selectCourse,obstacles} from '../src/race/course.ts'

test('short rein check while riding changes turn response and costs speed',()=>{
 const keys=new Actions(),h=horse(),other=horse(),out:RideEvent[]=[]
 h.speed=other.speed=12.5
 keys.press('KeyW');keys.press('KeyS')
 for(let i=0;i<7;i++)stepHorse(h,keys.readCommand(i),world,out)
 assert.ok(h.speed<12)
 keys.release('KeyS');keys.press('KeyD')
 for(let i=7;i<37;i++){
  stepHorse(h,keys.readCommand(i),world,out)
  stepHorse(other,{steer:1,drive:1},world,out)
 }
 assert.ok(h.yaw>other.yaw*1.12)
 assert.equal(h.stamina,100)
})
test('unrelated jumps, tucks and sprint taps cannot build exit speed',()=>{
 const h=horse(),events:RideEvent[]=[]
 h.speed=11
 for(let i=0;i<230;i++){
  stepHorse(h,{drive:1,jump:i%115===0,duck:i%115===64,sprint:i%7===0,sprintTap:i%7===0},world,events)
  assert.equal(h.pushTicks,0)
 }
 assert.ok(events.some(e=>e.type==='land'))
})
test('all four valley obstacles offer a responsive exit in either direction',()=>{
 for(const {id,x,s} of efforts)for(const dir of [1,-1]){
  const h=horse(x,dir*6.25-s,dir===1?0:Math.PI)
  const events:RideEvent[]=[]
  const low=id==='oak'||id==='canvas'
  h.speed=12.5
  // Downhill flight over the pool lasts longer. Compare the same number of grounded ticks.
  let driving=0
  for(let i=0;i<100&&driving<20;i++){
   if(i>=56&&h.grounded)driving++
   stepHorse(h,{drive:1,duck:i===0&&low,jump:i===0&&!low,sprint:i>=56},world,events)
  }
  assert.equal(driving,20)
  assert.ok(events.some(e=>e.type==='clear'&&e.foot===id),id+' clear '+dir)
  assert.ok(h.pushTicks>0&&h.speed>14,id+' exit '+dir)
 }
})
test('stale, repeated, exhausted and interrupted transitions confer no extra speed',()=>{
 for(const scenario of ['too early','held','miss','spent','brake','clean']){
  const h=horse(),events:RideEvent[]=[]
  Object.assign(h,{speed:12,tick:200,foldTick:scenario==='too early'?120:179,
   sprinting:scenario==='held',exhausted:scenario==='spent',stamina:scenario==='spent'?0:70})
  if(scenario!=='miss')clearance(h,true)
  if(scenario==='brake')stepHorse(h,{drive:-1},world,events)
  stepHorse(h,{drive:1,sprint:true,sprintTap:true},world,events)
  assert.equal(h.pushTicks>0,scenario==='clean',scenario)
  if(scenario==='clean'){
   const initial=h.pushTicks
   for(let i=0;i<15;i++)stepHorse(h,{drive:1,sprint:i%2===0,sprintTap:i%2===0},world,events)
   assert.equal(h.pushTicks,initial-15)
  }
 }
})
test('touch check and release are frame independent, sustained braking and recovery clear handling',()=>{
 const rows=[30,60,120,144].map(hz=>{
  const h=horse(),c=new Clock(),a=new Actions(),out:RideEvent[]=[]
  h.speed=12
  for(let i=0;i<hz;i++)c.advance(1/hz,()=>{
   a.stickY=h.tick<8?-.6:1;a.stickX=.7
   stepHorse(h,a.readCommand(h.tick),world,out)
   if(h.tick===15)assert.ok(h.balance)
  })
  return [h.tick,h.speed,h.yaw,h.balance]
 })
 for(const row of rows)assert.deepEqual(row,rows[0])
 const e=new Sprint(2).player
 e.h.speed=12
 for(let i=0;i<26;i++)stepHorse(e.h,{drive:-1,backTap:i===0},world,[])
 stepHorse(e.h,{drive:1},world,[])
 assert.equal(e.h.balance,0)
 Object.assign(e.h,{balance:23,pushTicks:24,exitUntil:500,stamina:33})
 resetAtGate(e)
 assert.equal(e.h.stamina,33)
 assert.equal(e.h.balance+e.h.pushTicks+e.h.exitUntil,0)
})
// Match sprint time, route, mount and steering. Vary only the spacing of the actions.
function race(route:number,delay:number){
 selectCourse(route)
 const r=new Sprint(4),e=r.player,h=e.h
 let last=0,start=-500,sprintTicks=0,peak=0,drained=0
 while(!r.result&&r.tick<15000){
  const o=nextEffort(e)
  const cue=o&&(o.s-e.s)/Math.max(1,h.speed)<.49
  if(e.clears>last){start=h.tick+delay;last=e.clears}
  const sprint=h.tick>=start&&h.tick<start+40
  const prevStamina=h.stamina
  r.step({drive:1,sprint,sprintTap:h.tick===start,jump:!!cue&&!o.duck&&h.grounded&&!h.gather,duck:!!cue&&o.duck})
  if(h.sprinting){
   sprintTicks++
   drained+=Math.max(0,prevStamina-h.stamina)
  }
  peak=Math.max(peak,h.speed)
  assert.ok(h.stamina>=0&&h.stamina<=100&&peak<=18.061)
 }
 assert.ok(r.result)
 return {seconds:r.result.ticks/60,clears:e.clears,efforts:obstacles.length,misses:e.misses,resets:e.resets,sprintTicks,stamina:h.stamina,drained,peak}
}
for(const id of [0,1,2])test('well ridden exits beat late changes on course '+id,()=>{
 const aligned=race(id,25),late=race(id,93)
 console.log({id,aligned,late})
 for(const row of [aligned,late]){
  assert.equal(row.clears,row.efforts)
  assert.equal(row.resets,0)
  assert.equal(row.sprintTicks,40*row.efforts)
 }
 assert.ok(aligned.seconds<late.seconds-.12*aligned.efforts)
 assert.ok(late.drained>aligned.drained+3*aligned.efforts)
})
test('precision obstacle timing restores stamina tiered by accuracy and clears exhaustion',()=>{
 const make=(low:boolean,age:number,stamina=20,exhausted=false,breed=0)=>{
  const h=horse()
  h.speed=12.5;h.tick=200;h.stamina=stamina;h.exhausted=exhausted;h.breed=breed
  if(low)h.foldTick=200-age
  else h.launchTick=200-age
  return {h,hit:clearance(h,low)}
 }
 const perfJump=make(false,24,20)
 assert.equal(perfJump.hit.tier,'perfect')
 assert.equal(perfJump.hit.gain,25)
 assert.equal(perfJump.h.stamina,45)
 assert.ok(perfJump.h.rallyTicks>0)

 const cleanJump=make(false,13,20)
 assert.equal(cleanJump.hit.tier,'clean')
 assert.equal(cleanJump.hit.gain,10)
 assert.equal(cleanJump.h.stamina,30)

 const sloppyJump=make(false,42,20)
 assert.equal(sloppyJump.hit.tier,'none')
 assert.equal(sloppyJump.hit.gain,0)
 assert.equal(sloppyJump.h.stamina,20)

 const perfDuck=make(true,18,10,true,1)
 assert.equal(perfDuck.hit.tier,'perfect')
 assert.equal(Math.round(perfDuck.hit.gain),28)
 assert.equal(perfDuck.h.exhausted,false)
 assert.equal(perfDuck.h.exitUntil,0)

 const cleanDuck=make(true,34,10)
 assert.equal(cleanDuck.hit.tier,'clean')
 assert.equal(cleanDuck.hit.gain,10)

 const earlyDuck=make(true,45,10)
 assert.equal(earlyDuck.hit.tier,'none')
 assert.equal(earlyDuck.hit.gain,0)
})
