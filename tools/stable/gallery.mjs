import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir='review/P06/'
const browser=await chromium.launch({channel:'chrome'})
try{
 const errors=[],checks=[]
 for(const width of [1280,390]){
  const page=await browser.newPage({viewport:{width,height:800},offline:true})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(pathToFileURL(dir+'index.html').href)
  const buttons=await page.locator('nav button').all()
  assert.equal(buttons.length,11)
  for(const b of buttons){
   await b.click()
   await page.locator('img').evaluate(img=>img.decode())
  }
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('img').getAttribute('src'),'earned.png')
  await page.locator('video').evaluate(async v=>{v.muted=true;await v.play()})
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.15)
  const stats=await page.evaluate(()=>({width:innerWidth,page:document.body.scrollWidth}))
  assert.equal(stats.width,stats.page)
  await page.locator('header a').click()
  await page.locator('#visit').click()
  await page.locator('#barn').waitFor()
  await page.locator('#rideNow').click()
  await page.locator('#raceEntry').waitFor()
  checks.push({...stats,views:buttons.length,offlinePlay:true})
  await page.close()
 }
 console.log(checks,errors)
 assert.deepEqual(errors,[])
 await writeFile(dir+'gallery.json',JSON.stringify({checks,errors},null,2))
}finally{await browser.close()}
