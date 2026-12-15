import test from 'node:test'
import assert from 'node:assert/strict'
import {Sprint} from '../src/race/race.ts'
import {gates,selectCourse,anchors} from '../src/race/course.ts'
import {nextEffort} from '../src/race/opponent.ts'
import {writeFileSync} from 'node:fs'
for(const route of [0,1,2])test('50 fields complete every gate on course '+route,()=>{
 selectCourse(route)
 const rows=[]
 for(let seed=1;seed<=50;seed++){
  const g=new Sprint(seed)
  const prev=g.pack.map(()=>0)
  let swaps=0,peak=0,first=-1,closest=100,closeTicks=0
  const empty={}
  while(g.tick<240*60&&!g.pack.slice(1).every(e=>isFinite(e.time))){
   g.step(empty)
   for(let i=1;i<6;i++){
    const e=g.pack[i]
    if(e.next!==prev[i]){assert.equal(e.next,prev[i]+1);prev[i]++}
    peak=Math.max(peak,e.h.speed)
    assert.ok(e.h.stamina>=0&&e.h.stamina<=100&&peak<=18.061)
    for(let j=1;j<i;j++){
     const b=g.pack[j]
     if(!isFinite(e.time)&&!isFinite(b.time)){
      const d=Math.hypot(e.s-b.s,2*(e.d-b.d))
      if(d<1.5)closeTicks++
      closest=Math.min(closest,d)
     }
    }
   }
   if(g.tick>300&&g.tick%60===0){
    const lead=g.order.find(e=>e.id)!.id
    if(first!==-1&&first!==lead)swaps++
    first=lead
   }
  }
  const field=g.pack.slice(1)
  const times=field.map(e=>+(e.time/60).toFixed(3))
  assert.ok(field.every(e=>e.next===gates.length&&e.time<14400&&e.splits.length===anchors.length),'seed '+seed+' '+JSON.stringify(times))
  rows.push({seed,times,fast:Math.min(...times),last:Math.max(...times),leader:g.order[0].id,swaps,peak,closest,closeTicks,resets:field.reduce((a,b)=>a+b.resets,0),misses:field.reduce((a,b)=>a+b.misses,0)})
 }
 selectCourse(0)
 if(process.env.REGION_REPORT)writeFileSync('review/P07.1/field-'+route+'.json',JSON.stringify(rows,null,2))
 console.log(route,new Set(rows.map(r=>r.leader)).size,rows.filter(r=>r.resets||r.closeTicks).length)
 if(!route)assert.equal(new Set(rows.map(r=>r.leader)).size,5)
 assert.ok(rows.every(r=>r.resets===0&&r.closeTicks===0))
 if(!route&&process.env.SPRINT_REPORT)writeFileSync('review/P04/field.json',JSON.stringify(rows,null,2))
 console.log('Fastest and slowest fields',rows.toSorted((a,b)=>a.fast-b.fast)[0],rows.toSorted((a,b)=>b.last-a.last)[0])
})
test('clean strategic riding can win, missed actions can lose, results settle once',()=>{
 for(const clean of [true,false]){
  const g=new Sprint(4)
  for(let i=0;i<10500&&!g.result;i++){
   const e=g.player,o=nextEffort(e),eta=o?(o.s-e.s)/e.h.speed:4
   g.step({drive:1,sprint:clean&&e.s>700,jump:clean&&eta<.49&&!o?.duck&&!e.h.gather&&e.h.grounded,duck:clean&&eta<.49&&o?.duck})
  }
  assert.ok(g.result)
  console.log(g.result.place,g.result.ticks/60,g.result.clean,g.passes)
  assert.equal(g.result.place,clean?1:6)
  if(clean){assert.equal(g.result.clean,7);assert.ok(g.passes.every(n=>n>0))}
  const saved=g.result
  g.step({drive:1})
  assert.equal(saved,g.result)
 }
})
