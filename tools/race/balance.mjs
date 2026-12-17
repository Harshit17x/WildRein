// Sweep the two-lap event in isolated simulations so game settings stay intact.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {writeFile} from 'node:fs/promises'
import {Sprint} from '../../src/race/race.ts'
import {selectCourse,obstacles} from '../../src/race/course.ts'
import assert from 'node:assert/strict'

const patterns=['alternating','rhythm','steady','missOne','clean','cruise']
function run(breed,pattern,seed){
 const r=new Sprint(seed),e=r.player,seen=new Set()
 e.h.breed=breed
 while(!r.result&&r.tick<18000){
  const i=obstacles.findIndex(o=>o.s>e.s),o=obstacles[i]
  const can=pattern!=='cruise'&&!(pattern==='alternating'&&i%2===0)&&!(pattern==='missOne'&&i===0)
  const act=can&&o&&(o.s-e.s)/Math.max(3,e.h.speed)<(o.duck?.52:.60)-.2
  const jump=act&&!o.duck&&!seen.has(i)
  if(jump)seen.add(i)
  const sprint=pattern!=='cruise'&&pattern!=='clean'&&(pattern!=='rhythm'||(!act&&e.h.grounded&&!e.h.gather&&e.h.duck<.3))
  r.step({drive:1,jump,duck:act&&o.duck,sprint})
 }
 assert.ok(r.result)
 const {ticks,place,passes,clean}=r.result
 return {ticks,place,passes,clean}
}
if(!isMainThread){
 selectCourse(1)
 const {breed,pattern,count}=workerData
 const rows=Array.from({length:count},(_,i)=>run(breed,pattern,i+1))
 const mean=k=>rows.reduce((s,v)=>s+v[k],0)/count
 parentPort.postMessage({breed,pattern,count,wins:rows.filter(row=>row.place===1).length,clears:mean('clean'),seconds:+(mean('ticks')/60).toFixed(2),passes:+mean('passes').toFixed(2)})
}else{
 const jobs=[0,1,2,3].flatMap(breed=>patterns.map(pattern=>({breed,pattern,count:breed?8:32})))
 const results=[]
 async function worker(){
  while(jobs.length){
   const job=jobs.shift()
   const row=await new Promise((resolve,reject)=>{
    const w=new Worker(new URL(import.meta.url),{workerData:job})
    w.once('message',resolve);w.once('error',reject)
   })
   results.push(row)
   console.log(JSON.stringify(row))
  }
 }
 await Promise.all([worker(),worker(),worker()])
 results.sort((a,b)=>a.breed-b.breed||patterns.indexOf(a.pattern)-patterns.indexOf(b.pattern))
 await writeFile('review/P09.4/millwheel.json',JSON.stringify(results,null,2)+'\n')
 assert.ok(results[0].wins<16)
 assert.ok(results[1].wins>=24)
 for(let i=0;i<results.length;i+=6)assert.ok(results[i+1].seconds<results[i+2].seconds)
}
