import {loop,trailX,world} from '../../src/world/surface.ts'
import {horse,stepHorse} from '../../src/ride/horse.ts'
import {Trail} from '../../src/ride/trail.ts'
import {pilot} from '../pilot.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

// Drive with binary steering and braking. The in-game trail guide is never called.
const line=[]
for(let s=0;s<315;s++)line.push({x:trailX(s),s})
line.push(...loop.points)
for(let s=257;s>=0;s--)line.push({x:trailX(s),s})
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const rows=[]
for(const interval of [1,3,6]){
 const h=horse(),t=new Trail(),driver=pilot(),events=[]
 let i=0,steer=0,drive=1,keys=0,offset=0
 for(let k=0;k<5600&&!t.complete;k++){
  const distance=p=>Math.hypot(p.x-h.x,p.s+h.z)
  while(i<line.length-1&&distance(line[i+1])<distance(line[i]))i++
  offset=Math.max(offset,distance(line[i]))
  if(k%interval===0){
   const p=line[Math.min(line.length-1,i+11)]
   const desired=Math.atan2(p.x-h.x,p.s+h.z)
   const error=wrap(desired-h.yaw-h.turn*.11)
   const dir=i>line.length-6||Math.abs(error)<.021?0:Math.sign(error)
   if(dir!==steer)keys++
   steer=dir
   const target=i>292&&i<496?9:12.5
   drive=h.speed>target+.13?-1:h.speed<target-.12?1:0
  }
  const cmd=driver(h),prev={x:h.x,z:h.z}
  stepHorse(h,{...cmd,drive,steer},world,events)
  t.advance(h,prev)
  for(const e of events)t.credit(e,h)
  events.length=0
 }
 const row={interval,seconds:h.tick/60,distance:h.distance,changes:keys,maxOffset:offset,clean:t.clean,home:t.complete,z:h.z}
 console.log(row)
 rows.push(row)
 assert.ok(t.complete&&t.clean===8&&h.z===0&&offset<3)
}
await writeFile('review/P07.2/manual.json',JSON.stringify(rows,null,2))
