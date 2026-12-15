import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

// Reverse order between pairs to reduce the effect of a warming GPU.
const browser=await chromium.launch({channel:'chrome'})
const runs=[]
try{
 for(const version of ['7','7.1','7.1','7']){
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL('output/Wildrein-Phase-'+version+'.html').href+'?review')
  await page.locator('#pause').click()
  await page.locator('#quality').selectOption('balanced')
  await page.locator('#resume').click()
  await page.evaluate(()=>rideReview.setSeed(4))
  await page.keyboard.press('g')
  await page.waitForFunction(()=>window.rideReview.race)
  await page.keyboard.down('w')
  await page.keyboard.down('Shift')
  await page.waitForFunction(()=>rideReview.race.tick>=95)
  const row=await page.evaluate(async()=>{
   const r=rideReview,start=r.intervals.length,from=r.race.tick
   while(r.race.tick<335)await new Promise(requestAnimationFrame)
   const dt=r.intervals.slice(start).sort((a,b)=>a-b)
   return {from,to:r.race.tick,frames:dt.length,fps:+(1000*dt.length/dt.reduce((a,b)=>a+b,0)).toFixed(1),
    p95:+dt[Math.floor(dt.length*.95)].toFixed(1),stamina:r.h.stamina,draws:r.renderer.info.render.calls,triangles:r.renderer.info.render.triangles}
  })
  assert.deepEqual(errors,[])
  runs.push({version,...row})
  await page.close()
 }
 console.table(runs)
 await writeFile('review/P07.1/compare.json',JSON.stringify({browser:browser.version(),runs},null,2))
}finally{await browser.close()}
