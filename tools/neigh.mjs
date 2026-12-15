import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir='review/Neigh/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1024,height:576},offline:true})
 page.on('pageerror',console.error)
 await page.goto(pathToFileURL('output/Wildrein-Neigh.html').href+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>1)
 await page.evaluate(()=>{
  const r=rideReview
  window.to=-180
  r.clock.advance=(_,step)=>{
   if(!r.race)return 1
   while(r.race.tick<to)step()
   return 1
  }
 })
 await page.keyboard.press('g')
 await page.waitForFunction(()=>window.rideReview.race)
 const advance=async t=>{
  await page.evaluate(t=>window.to=t,t)
  await page.waitForFunction(()=>rideReview.race.tick===to)
 }
 const shot=name=>page.screenshot({path:dir+name+'.jpg',quality:92})
 await advance(-99);await shot('grid')
 await page.keyboard.press('h')
 const rows=[]
 for(let t=-98;t<=1;t++){
  await advance(t)
  rows.push(await page.evaluate(()=>{
   const r=rideReview,b=r.mare.motion.b
   const pt=k=>b[k].matrixWorld.elements.slice(12,15)
   return {tick:r.race.tick,rear:r.h.rear,draws:r.renderer.info.render.calls,tri:r.renderer.info.render.triangles,feet:['LH','RH','LF','RF'].map(k=>pt(k+'Sole')),base:r.h.y}
  }))
  if([-85,-70,-51,-34,-24,-14,-7,1].includes(t))await shot('pose'+t)
 }
 await writeFile(dir+'contact.json',JSON.stringify(rows)+'\n')
 const drift=Math.max(...rows.flatMap(row=>row.feet.slice(0,2).map((pt,i)=>Math.hypot(...pt.map((v,k)=>v-rows[0].feet[i][k])))))
 console.log({drift,peak:rows[47],stand:rows[0]})
 assert.ok(drift<.001)
}finally{await browser.close()}
