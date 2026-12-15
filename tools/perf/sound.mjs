// Inspect the game's own signal before the output device. No microphone or system audio.
import {chromium} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({offline:true})
 await page.goto(pathToFileURL('output/Wildrein-Phase-8.html').href+'?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.keyboard.down('w')
 await page.waitForFunction(()=>rideReview.h.speed>4&&rideReview.audio.context?.state==='running')
 await page.evaluate(()=>{
  const {audio}=rideReview
  const probes=Object.entries({...audio.layers,master:audio.master}).map(([id,node])=>{
   const meter=audio.context.createAnalyser()
   meter.fftSize=2048;node.connect(meter)
   return {id,meter,buf:new Float32Array(meter.fftSize)}
  })
  window.measure=async()=>{
   const peaks={hooves:0,bells:0,ambience:0,master:0}
   audio.chime(0)
   for(let i=0;i<30;i++){
    await new Promise(requestAnimationFrame)
    for(const {id,meter,buf} of probes){
     meter.getFloatTimeDomainData(buf)
     for(const x of buf)peaks[id]=Math.max(peaks[id],Math.abs(x))
    }
   }
   return peaks
  }
 })
 const sample=async()=>{
  await page.waitForTimeout(260)
  return page.evaluate(()=>measure())
 }
 const live=await sample()
 await page.keyboard.up('w')
 await page.keyboard.press('p')
 const paused=await sample()
 await page.locator('[data-page="soundPage"]').click()
 await page.locator('#ambience').selectOption('0')
 await page.locator('#resume').click()
 await page.keyboard.down('w')
 const reduced=await sample()
 await page.keyboard.press('m')
 const muted=await sample()
 console.log({live,paused,reduced,muted})
 await writeFile('review/P08/audio.json',JSON.stringify({live,paused,reduced,muted},null,2))
 for(const k in live)assert.ok(live[k]>.00001)
 assert.ok(reduced.ambience<.000001&&reduced.bells>.00001&&reduced.hooves>.00001)
 assert.ok(muted.master<.000001&&paused.master<.000001)
}finally{await browser.close()}
