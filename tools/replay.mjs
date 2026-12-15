import {pilot} from './pilot.mjs'
import {horse,stepHorse} from '../src/ride/horse.ts'
import {Trail} from '../src/ride/trail.ts'
import {world} from '../src/world/surface.ts'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('review/P07.2',{recursive:true})
const data=[]
for (let k=0;k<6;k++){
 const trail=new Trail(),driver=pilot(),h=horse(),events=[],samples=[]
 let success=false
 for(let i=0;i<4500;i++){
  const cmd=driver(h)
  if(cmd.home){success=true;break}
  const start=events.length
  const prev={x:h.x,z:h.z}
  stepHorse(h,trail.guide(h,cmd),world,events)
  trail.advance(h,prev)
  for(let j=start;j<events.length;j++)trail.credit(events[j],h)
  if(i%30===0)samples.push([h.tick,h.x,h.z,h.yaw,h.speed,h.gait,cmd])
 }
 console.log({success,x:h.x,z:h.z,tick:h.tick,meters:h.distance,clean:trail.clean,refusals:events.filter(e=>e.type==='refuse').length})
 if(!success)console.log(samples.slice(-6))
 assert.ok(success)
 assert.equal(events.filter(e=>e.type==='refuse').length,0)
 assert.equal(events.filter(e=>e.type==='land').length,4)
 assert.equal(trail.clean,8)
 assert.equal(trail.complete,true)
 data.push({k,seconds:h.tick/60,meters:h.distance})
 if(k===0)writeFileSync('review/P07.2/loop.json',JSON.stringify({samples,events}))
}
console.log('Accelerated simulation seconds',data.reduce((t,d)=>t+d.seconds,0))
