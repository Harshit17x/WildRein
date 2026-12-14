import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome'})
const dir='review/P04/'
try{
 const errors=[],checks=[]
 for(const width of [1280,390]){
  const page=await browser.newPage({viewport:{width,height:800},offline:true})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',req=>{if(req.failure()?.errorText!=='net::ERR_ABORTED')errors.push(req.url())})
  await page.goto(pathToFileURL(dir+'index.html').href)
  for(const key of ['field','route','end','preset']){
   const img=key==='field'?'rider':key==='route'?'scene':'study'
   for(const b of await page.locator('#'+key+' button').all()){
    await b.click()
    assert.equal(await b.getAttribute('aria-pressed'),'true')
    await page.locator('#'+img).evaluate(el=>el.decode())
   }
  }
  for(const id of ['mono','small'])await page.locator('#'+id).click()
  await page.locator('#rate button').last().click()
  await page.locator('video').evaluate(async v=>{v.muted=true;await v.play()})
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.12)
  const stats=await page.evaluate(()=>({
   width:innerWidth,pageWidth:document.body.scrollWidth,
   rate:document.querySelector('video').playbackRate,
   small:document.getElementById('study').clientWidth,
   images:Array.from(document.images).filter(i=>i.complete&&i.naturalWidth>0).length
  }))
  assert.equal(stats.width,stats.pageWidth)
  assert.equal(stats.small,320)
  assert.equal(stats.rate,.25)
  assert.equal(stats.images,8)
  if(width===1280){
   await page.locator('header a').click()
   await page.locator('#raceEntry').click()
   await page.locator('#sprintHud').waitFor()
  }
  checks.push(stats)
  await page.close()
 }
 console.log({checks,errors})
 await writeFile(dir+'gallery.json',JSON.stringify({checks,errors},null,2))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
