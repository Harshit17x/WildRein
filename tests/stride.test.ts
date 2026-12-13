import test from 'node:test'
import assert from 'node:assert/strict'
import {beats,strideLength} from '../src/ride/stride.ts'
import {sampleFoot,feet,type Foot} from '../src/ride/footfall.ts'
import {horse,stepHorse,type RideEvent} from '../src/ride/horse.ts'
import {world} from '../src/world/surface.ts'

for(const [gait,speed] of [['walk',1.94],['trot',4.17],['canter',7.78],['gallop',12.5],['gallop',18.06]] as const){
 test(gait+' '+speed+' m/s · closure, both leads, grounded drift under 5 cm',()=>{
  for(const lead of [-1,1])for(const foot of feet){
   const l=strideLength(speed,gait)
   let last:number|undefined,plants=0
   for(let i=0;i<500;i++){
    const u=i/250
    const a=sampleFoot(foot,gait,speed,lead,u)
    const b=sampleFoot(foot,gait,speed,lead,u+1)
    assert.ok(Math.abs(a.f-b.f)<1e-6 && Math.abs(a.y-b.y)<1e-6)
    if(a.planted){
     if(last===undefined){last=a.f+l*u;plants++}
     assert.ok(Math.abs(last-(a.f+l*u))<.05&&a.y===0)
    }else last=undefined
   }
   assert.ok(plants>=2)
  }
 })
 test(gait+' '+speed+' m/s · every audible contact starts a stance',()=>{
  for(const lead of [-1,1])for(const [at,pair] of beats[gait]){
   for(const key of pair.split('+')){
    const foot=(lead>0?key:key.replace(/[LR]/g,c=>c==='R'?'L':'R')) as Foot
    assert.equal(sampleFoot(foot,gait,speed,lead,at-.001).planted,false)
    assert.equal(sampleFoot(foot,gait,speed,lead,at+.001).planted,true)
   }
  }
 })
}
test('start, transition, jump, brake and halt emit no airborne or duplicated beats',()=>{
 const h=horse(),events:RideEvent[]=[]
 let air=false,last=-100
 for(let i=0;i<680;i++)stepHorse(h,{drive:i<375?1:-1,jump:i===248},world,events)
 for(const event of events){
  if(event.type==='takeoff')air=true
  if(event.type==='land')air=false
  if(event.type==='hoof'){
   assert.ok(!air&&event.tick-last>=3)
   last=event.tick
  }
 }
 assert.ok(last>380&&h.speed===0&&h.gait==='rest')
})
