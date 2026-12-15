import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const root='review/P07.1/'
const browser=await chromium.launch({channel:'chrome'})
try{
 const errors=[],stats=[],views=[]
 for(const width of [390,1280]){
  const page=await browser.newPage({offline:true,viewport:{width,height:width===390?844:720}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  await page.goto(pathToFileURL(root+'index.html').href)
  const buttons=await page.locator('nav button').all()
  assert.equal(buttons.length,6)
  for(const b of buttons){
   await b.click()
   await page.locator('img').evaluate(img=>img.decode())
  }
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('img').getAttribute('src'),'sprint.png')
  assert.equal(await page.evaluate(()=>document.body.scrollWidth),width)
  views.push({width,images:buttons.length})
  await page.locator('header a').click()
  await page.locator('#valleyMap').click()
  await page.locator('#atlas').waitFor()
  if(width===390){await page.close();continue}
  await page.goto(pathToFileURL('output/Wildrein-Phase-7.1.html').href+'?review')
  await page.locator('#pause').click()
  await page.locator('#quality').selectOption('balanced')
  await page.locator('#resume').click()
  for(const id of [1,2,0,1,2,0]){
   await page.locator('#valleyMap').click()
   const start=Date.now()
   await page.locator('[data-race="'+id+'"]').click()
   await page.waitForFunction(()=>rideReview.race?.tick> -178)
   const entry=Date.now()-start
   await page.keyboard.down('w')
   await page.waitForFunction(()=>rideReview.race.tick>50)
   const row=await page.evaluate(async()=>{
    const {renderer,intervals,audio}=rideReview,ctx=renderer.getContext()
    const gpu=ctx.getParameter(ctx.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    const before=audio.played
    let draws=0,triangles=0
    for(let i=0;i<180;i++){
     await new Promise(requestAnimationFrame)
     draws=Math.max(draws,renderer.info.render.calls)
     triangles=Math.max(triangles,renderer.info.render.triangles)
    }
    const dt=intervals.slice(-180).sort((a,b)=>a-b)
    return {gpu,buffer:[ctx.drawingBufferWidth,ctx.drawingBufferHeight],fps:+(180000/dt.reduce((a,b)=>a+b,0)).toFixed(1),
     p95:+dt[170].toFixed(1),draws,triangles,...renderer.info.memory,sounds:audio.played-before}
   })
   await page.keyboard.up('w')
   stats.push({id,entry,...row})
   console.log(id,row.fps,row.draws,row.triangles,row.sounds)
   await page.keyboard.press('p')
   await page.locator('#free').click()
  }
  await page.close()
 }
 await writeFile(root+'review.json',JSON.stringify({views,stats,errors,browser:browser.version()},null,2))
 assert.deepEqual(errors,[])
 assert.ok(stats.every(row=>row.sounds>0))
 assert.equal(stats[2].textures,stats[5].textures)
 assert.equal(stats[2].geometries,stats[5].geometries)
}finally{await browser.close()}
