// Freeze simulation between snapshots, render the actual scene and review the authored poses.
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import {obstacles} from '../../src/race/course.ts'
import assert from 'node:assert/strict'
const dir='review/P04/'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(pathToFileURL('output/Wildrein-Phase-4.html').href+'?review')
 await p.waitForFunction(()=>window.rideReview?.frames>2)
 const shot=async name=>{await p.waitForTimeout(220);await p.screenshot({path:dir+name+'.png'})}
 await shot('entry')
 await p.evaluate(()=>{
  const r=rideReview
  r.clock.advance=()=>1;r.setSeed(4)
 })
 await p.locator('#raceEntry').click()
 await p.waitForFunction(()=>window.rideReview.race)
 const stats=[]
 for(const [s,name] of [[-8,'start'],[18,'mill'],[82,'chase'],[105,'jump'],[198,'linen'],[263,'linen-duck'],[417,'high'],[551,'chalk'],[842,'abbey'],[1082,'downs'],[1225,'orchard'],[1263,'result']]){
  await p.evaluate(({s,hazards})=>{
   const r=rideReview,g=r.race,e=g.player
   let n=0
   while(e.s<s&&!g.result&&n++<3600){
    const o=hazards.find(o=>o.s>e.s)
    const action=o&&(o.s-e.s)/e.h.speed<.49
    g.step({drive:1,sprint:e.s>700,jump:action&&!o.duck&&e.h.grounded&&!e.h.gather,duck:action&&o.duck})
   }
   r.view.reset()
  },{s,hazards:obstacles})
  await shot(name)
  const current=await p.evaluate(()=>{
   const r=rideReview
   return {s:r.race.player.s,tick:r.race.tick,...r.renderer.info.render,memory:{...r.renderer.info.memory}}
  })
  stats.push({name,...current})
 }
 console.log(errors.slice(0,2),stats.at(-1))
 await writeFile(dir+'views.json',JSON.stringify({errors,stats},null,2))
 assert.deepEqual(errors,[])
 assert.equal(await p.locator('#standings li').count(),6)
}finally{await browser.close()}
