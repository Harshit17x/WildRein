import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome'})
try{
 const rows=[]
 for(let i=0;i<4;i++){
  const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
  await page.goto(pathToFileURL('output/Wildrein-Phase-6.html').href+'?review')
  await page.waitForFunction(()=>window.rideReview?.frames>35)
  if(i%2)await page.keyboard.press('m')
  await page.evaluate(()=>{
   const {renderer,audio,yard}=rideReview
   const render=renderer.render,unlock=audio.unlock
   window.samples=[]
   let start,audioMs
   addEventListener('keydown',e=>{
    if(e.code==='KeyB'){
     start=performance.now();audioMs=0
    }
   },{capture:true})
   audio.unlock=function(...args){
    const t=performance.now()
    unlock.apply(this,args)
    audioMs+=performance.now()-t
   }
   renderer.render=function(...args){
    const t=performance.now()
    render.apply(this,args)
    if(start&&yard.active){
     const end=performance.now(),round=n=>Math.round(n*10)/10
     samples.push({audioMs:round(audioMs),setupMs:round(t-start-audioMs),drawMs:round(end-t),totalMs:round(end-start)})
     start=0
    }
   }
  })
  for(let j=0;j<2;j++){
   await page.keyboard.press('b')
   await page.waitForFunction(k=>samples.length>k,j)
   await page.locator('#rideNow').click()
   await page.waitForTimeout(240)
  }
  rows.push(await page.evaluate(()=>({muted:rideReview.audio.muted,first:samples[0],repeat:samples[1]})))
  await page.close()
 }
 console.log(rows)
 assert.ok(rows.every(r=>r.first.totalMs>0&&r.repeat.totalMs>0))
 await writeFile('review/P06/entry.json',JSON.stringify(rows,null,2))
}finally{await browser.close()}
