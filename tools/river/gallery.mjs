import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir='review/P05/'
const browser=await chromium.launch({channel:'chrome'})
try{
 const errors=[],checks=[]
 for(const width of [1280,390]){
  const page=await browser.newPage({viewport:{width,height:800},offline:true})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(dir+'index.html').href)
  const stops=await page.locator('#stops button').all()
  assert.equal(stops.length,11)
  for(const b of stops){
   await b.click()
   await page.locator('#frame').evaluate(img=>img.decode())
  }
  await page.locator('#rate button').last().click()
  await page.locator('video').evaluate(async v=>{v.muted=true;await v.play()})
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.15)
  const stats=await page.evaluate(()=>({width:innerWidth,page:document.body.scrollWidth,rate:document.querySelector('video').playbackRate}))
  assert.equal(stats.width,stats.page);assert.equal(stats.rate,.25)
  checks.push({...stats,stops:stops.length})
  await page.locator('header a').click()
  await page.locator('#quest').click()
  await page.locator('#notes').waitFor()
  await page.close()
 }
 console.log({checks,errors})
 assert.deepEqual(errors,[])
 await writeFile(dir+'gallery.json',JSON.stringify({checks,errors},null,2))
}finally{await browser.close()}
