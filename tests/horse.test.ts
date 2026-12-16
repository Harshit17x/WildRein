import test from 'node:test'
import assert from 'node:assert/strict'
import { horse,stepHorse, type RideEvent } from '../src/ride/horse.ts'
import { Clock } from '../src/app/clock.ts'
import {world,B,F,trailX} from '../src/world/surface.ts'
import {beats} from '../src/ride/stride.ts'
import type {RideCommand} from '../src/input/actions.ts'
function ride(z=0,x=0){
 const h=horse()
 Object.assign(h,{z,x,y:world.sampleSupport(x,z).height})
 const events:RideEvent[]=[]
 function run(count:number,cmd:Partial<RideCommand>={}){
  for(let i=0;i<count;i++) stepHorse(h,cmd,world,events)
 }
 return {h,events,run}
}
test('walk, trot, canter and gallop, then brake without reversing',()=>{
 const {run,h}=ride()
 const seen=new Set<string>()
 for(let i=0;i<300;i++){run(1,{drive:1});seen.add(h.gait)}
 assert.deepEqual([...seen],['walk','trot','canter','gallop'])
 assert.ok(Math.abs(h.speed-12.5)<.05)
 run(200,{drive:-1})
 assert.equal(h.speed,0)
 run(1,{drive:-1,backTap:true})
 run(90,{drive:-1})
 assert.equal(h.speed,-1.2)
})
test('turning inertia, cap and speed dependent radius',()=>{
 const {h,run}=ride()
 h.speed=12.5
 run(1,{drive:1,steer:1})
 const first=h.turn
 run(59,{drive:1,steer:1})
 assert.ok(first>0 && first<h.turn*.4)
 assert.ok(h.turn<=.65 && h.turn>.56)
})
test('sprint crosses deck without river hits, then exhaustion latches',()=>{
 const {h,events,run}=ride()
 run(480,{drive:1,sprint:true})
 assert.ok(h.speed>=18)
 assert.ok(events.some(e=>e.type==='hoof'&&e.surface==='wood'))
 assert.ok(!events.some(e=>e.type==='refuse'))
 run(130,{drive:1,sprint:true})
 assert.ok(h.exhausted && h.stamina===0)
 run(180,{drive:-1})
 assert.ok(h.exhausted)
 run(240)
 assert.ok(!h.exhausted && h.stamina>=25)
 run(900)
 assert.equal(h.stamina,100)
})
test('flat takeoff, flight and landing with no phantom contacts',()=>{
 const {h,run,events}=ride(-B+6)
 h.speed=12.5
 const base=h.y
 run(1,{jump:true,drive:1})
 let apex=0,air=0
 for(let i=0;i<68;i++){
  run(1,{drive:1})
  if(!h.grounded)air++
  apex=Math.max(apex,h.y-base)
 }
 assert.ok(Math.abs(apex-.92)<.05 && Math.abs(air-49)<=2)
 const a=events.findIndex(e=>e.type==='takeoff'),b=events.findIndex(e=>e.type==='land')
 assert.ok(a>=0 && b>a && !events.slice(a,b).some(e=>e.type==='hoof'))
})
test('a jump in the last 100 ms before landing is buffered once',()=>{
 const {run,h,events}=ride()
 run(1,{jump:true})
 run(4)
 while(h.vy>=0||h.y-world.sampleSupport(0,h.z).height>.32) run(1)
 run(1,{jump:true})
 run(100)
 assert.equal(events.filter(e=>e.type==='takeoff').length,2)
})
test('split rail blocks a miss, permits a jump or a wide bypass',()=>{
 for(const mode of ['miss','jump','wide']){
  const {h,run,events}=ride(6.4-F,trailX(F)+(mode==='wide'?8:0))
  h.speed=12.5
  run(1,{drive:1,jump:mode==='jump'})
  run(69,{drive:1})
  if(mode==='miss'){
    assert.ok(h.z> -F && events.some(e=>e.type==='refuse'))
    const beats=events.filter(e=>e.type==='hoof').length
    run(70,{drive:1})
    assert.equal(events.filter(e=>e.type==='hoof').length,beats)
  }else assert.ok(h.z<-F)
 }
})
test('fore contact bonus cannot stack within a stride',()=>{
 const {h,run}=ride(-B+5)
 Object.assign(h,{speed:15,stamina:60,gait:'gallop',cycle:beats.gallop.at(-1)![0]-.02})
 run(4,{sprint:true,sprintTap:true,drive:1})
 assert.ok(Math.abs(h.stamina-60)<.001)
})
test('30 second input trace is frame independent across five rates',()=>{
 const results=[30,60,120,144,165].map(hz=>{
  const {h,run}=ride()
  const c=new Clock()
  let tick=0
  for(let i=0;i<hz*30;i++)c.advance(1/hz,()=>{
   tick++
   run(1,{drive:tick<970?1:0,steer:tick>=600&&tick<635?.6:0})
  })
  assert.equal(tick,1800)
  return [h.x,h.z,h.cycle]
 })
 results.forEach(value=>assert.deepEqual(value,results[0]))
})

test('mount tradeoffs affect recovery and acceleration while Tidewalker stays neutral',()=>{
 const rides=[0,1,2,3].map(breed=>{
  const r=ride()
  Object.assign(r.h,{breed,speed:6,stamina:60})
  r.run(1,{drive:1,steer:1,sprint:true})
  return r
 })
 const [bay,white,black,tide]=rides
 assert.deepEqual({...tide.h,breed:0},bay.h)
 assert.ok(white.h.turn<bay.h.turn)
 assert.ok(black.h.speed>bay.h.speed)
 assert.ok(Math.abs((60-black.h.stamina)/(60-bay.h.stamina)-1.12)<1e-8)
 for(const r of rides){r.h.speed=17.9;r.run(8,{drive:1,sprint:true})}
 assert.equal(bay.h.speed,18.06)
 assert.equal(black.h.speed,bay.h.speed)
 for(const r of rides){
  Object.assign(r.h,{speed:0,stamina:50,drainDelay:0})
  r.run(1)
 }
 assert.ok(Math.abs((white.h.stamina-50)/(bay.h.stamina-50)-1.12)<1e-8)
})
test('sprint resumes immediately from low or zero speed after recovery and consumes stamina',()=>{
 const {h,run}=ride()
 run(520,{drive:1,sprint:true})
 assert.equal(h.exhausted,true)
 run(180,{drive:-1})
 run(120,{drive:0})
 assert.equal(h.exhausted,false)
 assert.ok(h.stamina>=25 && h.speed<5)
 const beforeBoth=h.stamina
 run(1,{drive:1,sprint:true})
 assert.equal(h.sprinting,true)
 assert.ok(h.stamina<beforeBoth)
 run(60,{drive:1,sprint:true})
 assert.ok(h.stamina<beforeBoth-10 && h.speed>2.5)
 run(60,{drive:1,sprint:true})
 assert.ok(h.stamina<beforeBoth-20 && h.speed>5)

 const {h:h2,run:run2}=ride()
 h2.stamina=30;h2.exhausted=false;h2.speed=0
 run2(1,{drive:0,sprint:true})
 assert.equal(h2.sprinting,true)
 assert.ok(h2.stamina<30 && h2.speed>0)
})
test('cruising gallop recovers stamina gently when sprint is released without stopping',()=>{
 const {h,run}=ride()
 h.speed=12.5;h.stamina=40;h.drainDelay=0
 run(120,{drive:1,sprint:false})
 assert.ok(h.speed>=12 && h.stamina>44)
 const exhausted=ride()
 exhausted.h.speed=12.5;exhausted.h.stamina=0;exhausted.h.exhausted=true;exhausted.h.drainDelay=0
 exhausted.run(120,{drive:1,sprint:true})
 assert.equal(exhausted.h.stamina,0)
})
