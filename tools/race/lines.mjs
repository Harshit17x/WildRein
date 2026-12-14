// Compare the same five fields of tactics across identical seeds.
import {Sprint} from '../../src/race/race.ts'
import {nextEffort} from '../../src/race/opponent.ts'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const profiles=[
 ['Hold W',Infinity,-2],['Clear obstacles',Infinity,-1],
 ['Sprint early',0,-1],['Save for second half',700,-1],['Miss the last rail',700,6]]
const rows=[]
for(const [name,kick,miss] of profiles){
 const races=[]
 for(let seed=1;seed<=50;seed++){
  const g=new Sprint(seed),e=g.player
  let firstLead=0,lastLead=0,changes=0,old=g.place
  while(!g.result&&g.tick<14400){
   const o=nextEffort(e),eta=o?(o.s-e.s)/e.h.speed:Infinity
   const act=miss!==-2&&e.lastEffort+1!==miss&&eta<.49
   g.step({drive:1,sprint:e.s>kick,jump:act&&!o?.duck&&!e.h.gather&&e.h.grounded,duck:act&&o?.duck})
   if(g.place!==old){
    old=g.place;changes++
    if(g.place===1){firstLead||=e.s;lastLead=e.s}
   }
  }
  const m=g.result
  assert.ok(m&&e.next===19&&e.resets===0)
  assert.equal(m.clean,miss===-2?0:miss===6?6:7)
  races.push({seed,place:m.place,seconds:+(m.ticks/60).toFixed(3),passes:m.passes,changes,
   firstLead:Math.round(firstLead),lastLead:Math.round(lastLead)})
 }
 const places=Array.from({length:6},(_,i)=>races.filter(r=>r.place===i+1).length)
 const avg=k=>+(races.reduce((n,r)=>n+r[k],0)/races.length).toFixed(2)
 const summary={name,places,avgTime:avg('seconds'),avgPasses:avg('passes'),avgChanges:avg('changes')}
 console.log(summary)
 rows.push({...summary,races})
}
writeFileSync('review/P04/lines.json',JSON.stringify(rows,null,2))
