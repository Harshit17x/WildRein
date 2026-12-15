import {terrain} from '../../src/world/surface.ts'
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const root='review/P08/'
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({offline:true,deviceScaleFactor:1.5,viewport:{width:1280,height:720}})
const issues=[],rows=[]
page.on('pageerror',e=>issues.push(e.message))
try{
 await page.goto(pathToFileURL('output/Wildrein-Phase-8.html').href+'?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.evaluate(y=>{
  // Identical static viewpoint and simulation clock on all three tiers.
  const r=rideReview
  r.clock.advance=()=>1
  Object.assign(r.h,{tick:1500,x:0,y,z:-67,speed:0,distance:67})
  r.view.reset()
 },terrain(0,-67))
 for(const tier of ['safe','balanced','high']){
  await page.locator('#pause').click()
  await page.locator('#quality').selectOption(tier)
  await page.locator('#resume').click()
  await page.waitForTimeout(1050)
  const row=await page.evaluate(()=>{
   const r=rideReview
   return {w:r.renderer.domElement.width,h:r.renderer.domElement.height,draws:r.renderer.info.render.calls,triangles:r.renderer.info.render.triangles}
  })
  rows.push({tier,...row})
  await page.screenshot({scale:'css',path:root+tier+'.png'})
 }
 await page.reload()
 await page.locator('canvas[aria-label]').waitFor()
 await page.keyboard.press('g')
 await page.waitForFunction(()=>rideReview.race?.tick> -40)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>rideReview.race?.player.s>32)
 await page.screenshot({scale:'css',path:root+'field.png'})
 await page.keyboard.up('w')
 await page.keyboard.press('p')
 await page.locator('#free').click()
 await page.evaluate(()=>{
  const r=rideReview
  r.store.change(p=>{p.seals=[1,2,3,4];p.mount=3;p.owned=[0,1,2,3];p.ground='bank'})
  r.mystery.restore();r.mystery.perform(true)
 })
 await page.waitForFunction(()=>rideReview.mystery.ford.raised===120)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>rideReview.h.z< -22)
 await page.screenshot({scale:'css',path:root+'dusk.png'})
 await writeFile(root+'screens.json',JSON.stringify({rows,issues},null,2))
 assert.deepEqual(issues,[])
}finally{await browser.close()}
