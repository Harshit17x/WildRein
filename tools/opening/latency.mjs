import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {Trail} from '../../src/ride/trail.ts'
import {horse,stepHorse} from '../../src/ride/horse.ts'
import {world} from '../../src/world/surface.ts'
import {approach} from '../../src/ride/efforts.ts'
import {Clock} from '../../src/app/clock.ts'

// Check the first displayed gold signal, then apply the input on a physics tick.
const rows=[]
for(const fps of [30,60,120])for(const sprint of [false,true])for(const lag of [0,100,200,300,350,400,500]){
 const t=new Trail(),h=horse(),events=[],seen=new Set(),clock=new Clock()
 let due=-1,duck=false
 for(let frame=0;frame<90*fps&&!t.complete&&!t.stopped;frame++){
  const cue=approach(h)
  if(cue?.now){
   const id=t.leg+'/'+cue.id
   if(!seen.has(id)){
    seen.add(id)
    due=h.tick+Math.round(lag*.06)
    duck=cue.duck
   }
  }
  clock.advance(1/fps,()=>{
   if(t.complete||t.stopped)return
   const prev={x:h.x,z:h.z}
   events.length=0
   stepHorse(h,t.guide(h,{drive:1,sprint,jump:h.tick===due&&!duck,duck:h.tick===due&&duck}),world,events)
   t.advance(h,prev)
   for(const event of events)t.credit(event,h)
  })
 }
 rows.push({fps,sprint,lag,clean:t.clean,completed:t.complete,stopped:t.stopped,seconds:+(h.tick/60).toFixed(2)})
 assert.ok(t.complete||t.stopped&&t.railStops===1)
 if(t.complete)assert.equal(h.speed,0)
}
console.table(rows.filter(r=>r.lag===350||r.lag<=350&&r.clean!==8))
await writeFile('review/P09.3/approaches.json',JSON.stringify(rows,null,2)+'\n')
assert.ok(rows.filter(r=>r.lag<=350).every(r=>r.clean===8))
