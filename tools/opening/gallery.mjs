import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
const root='review/P07.2/'
const browser=await chromium.launch({channel:'chrome'})
try{
 const errors=[],views=[]
 for(const width of [390,1280]){
  const page=await browser.newPage({offline:true,viewport:{width,height:width===390?844:720}})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(root+'index.html').href)
  const buttons=await page.locator('nav button').all()
  assert.equal(buttons.length,12)
  const decode=()=>page.locator('img').evaluate(img=>img.decode())
  let comparisons=0
  for(const button of buttons){
   await button.click()
   await decode()
   const b=page.locator('#compare')
   if(await b.isVisible()){
    await b.click();await decode()
    assert.match(await page.locator('img').getAttribute('src'),/^before-/)
    await b.click();await decode()
    comparisons++
   }
  }
  assert.equal(comparisons,4)
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('img').getAttribute('src'),'mill.png')
  assert.equal(await page.evaluate(()=>document.body.scrollWidth),width)
  views.push({width,images:buttons.length,comparisons})
  await page.locator('header a').click()
  await page.locator('canvas[aria-label]').waitFor()
  await page.close()
 }
 assert.deepEqual(errors,[])
 console.log(views)
 await writeFile(root+'gallery.json',JSON.stringify({browser:browser.version(),views,errors},null,2))
}finally{await browser.close()}
