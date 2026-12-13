import {chromium} from '@playwright/test'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {access,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1070,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(pathToFileURL('review/P03/index.html').href)
 for(const link of await page.locator('a').evaluateAll(all=>all.map(a=>a.href)))await access(fileURLToPath(link))
 const buttons=page.locator('[data-shot]')
 const views=await buttons.count()
 assert.equal(views,5)
 for(const button of await buttons.all()){
  await button.click()
  await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
  const shot=await button.getAttribute('data-shot')
  assert.equal(await page.locator('#right').getAttribute('src'),shot+'.png')
  assert.equal(await page.locator('#left').getAttribute('src'),shot+'-safe.png')
 }
 await page.locator('#slider').press('ArrowRight')
 assert.equal(await page.locator('#viewer').evaluate(e=>e.style.getPropertyValue('--split')),'51%')
 await page.locator('#grey').check()
 assert.match(await page.locator('#left').evaluate(e=>getComputedStyle(e).filter),/grayscale/)
 await mkdir('review/P03/iterations',{recursive:true})
 await page.locator('#viewer').screenshot({path:'review/P03/iterations/bridge-grey.png'})
 await page.locator('#grey').uncheck()
 await buttons.first().click()
 await page.setViewportSize({width:390,height:844})
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.locator('video').evaluate(v=>{v.muted=true;return v.play()})
 await page.waitForFunction(()=>document.querySelector('video').currentTime>.4)
 await page.locator('video').evaluate(v=>v.pause())
 assert.deepEqual(errors,[])
 const result={views,keyboard:true,grey:true,mobileWidth:390,played:true,offline:true,errors}
 console.log(result)
 await writeFile('review/P03/gallery.json',JSON.stringify(result,null,2))
}finally{await browser.close()}
