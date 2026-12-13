// Check the downloadable review package from disk with all networking disabled.
import {chromium} from '@playwright/test'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root='review/P02/'
const browser=await chromium.launch({channel:'chrome'})
const checks={files:[],errors:[],samples:[]}
try{
 const page=await browser.newPage({offline:true,viewport:{width:1120,height:720}})
 page.setDefaultTimeout(18000)
 page.on('pageerror',e=>checks.errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))checks.errors.push(r.url())})
 for(const path of ['output/Wildrein-Phase-2.html','output/Wildrein-Mustang-Study.html',root+'side.webm',root+'ride.webm']){
  const bytes=await readFile(path)
  checks.files.push({path,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')})
 }
 await page.goto(pathToFileURL(root+'playback.html').href)
 for(const name of ['side','ride']){
  await page.locator('#'+name).click()
  await page.waitForFunction(name=>{
   const v=document.querySelector('video')
   return v.currentSrc.endsWith(name+'.webm')&&!v.paused&&v.currentTime>.3&&v.readyState>=2
  },name)
  await page.locator('#slow').click()
  await page.waitForFunction(()=>document.querySelector('video').playbackRate===.25)
  await page.locator('#regular').click()
  const values=await page.evaluate(()=>{
   const v=document.querySelector('video')
   return {width:v.videoWidth,height:v.videoHeight,rate:v.playbackRate}
  })
  checks.samples.push({name,...values})
  assert.ok(values.width>=960&&values.height>=540&&values.rate===1)
 }
 await page.locator('#side').click()
 await page.waitForFunction(()=>document.querySelector('video').ended)
 const duration=await page.locator('video').evaluate(v=>v.currentTime)
 assert.ok(duration>10&&duration<12)
 checks.sideSeconds=duration
 await page.getByText('Study the horse',{exact:true}).click()
 await page.locator('#orbit').waitFor()
 await page.goBack()
 await page.getByText('Ride',{exact:true}).click()
 await page.locator('canvas[aria-label]').waitFor()
 assert.deepEqual(checks.errors,[])
 console.log(checks)
 await writeFile(root+'offline.json',JSON.stringify(checks,null,2))
}finally{await browser.close()}
