// Compare the actual cue against a range of simulated reactions.
import {horse,stepHorse} from '../src/ride/horse.ts'
import {approach} from '../src/ride/efforts.ts'
import {efforts,world,trailX} from '../src/world/surface.ts'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('review/P03',{recursive:true})
const rows=[]
for(const o of efforts)for(const dir of [1,-1])for(const speed of [7.78,12.5,18.06]){
 const slope=(trailX(o.s+1)-trailX(o.s-1))*.5
 const yaw=Math.atan(slope)+(dir===1?0:Math.PI)
 const ok=[]
 for(let delay=0;delay<=60;delay++){
  const h=horse(o.x-Math.sin(yaw)*speed*1.22,-o.s+Math.cos(yaw)*speed*1.22,yaw)
  h.speed=speed
  const events=[]
  let actionTick=Infinity
  for(let i=0;i<135;i++){
   const cue=approach(h)
   if(cue?.id===o.id&&cue.now)actionTick=Math.min(actionTick,i+delay)
   const duck=o.id==='oak'||o.id==='canvas'
   stepHorse(h,{drive:Math.min(1,speed/12.5),sprint:speed>13,
    jump:!duck&&i===actionTick,duck:duck&&i===actionTick},world,events)
  }
  if(events.some(e=>e.foot===o.id&&e.type==='clear'))ok.push(delay)
 }
 rows.push({id:o.id,dir,speed,firstTick:ok[0],lastTick:ok.at(-1),ticks:ok.length})
}
console.table(rows)
writeFileSync('review/P03/windows.json',JSON.stringify(rows,null,2))
for(const r of rows){
 assert.equal(r.firstTick,0)
 assert.equal(r.lastTick,r.ticks-1)
 assert.ok(r.lastTick>=15)
}
