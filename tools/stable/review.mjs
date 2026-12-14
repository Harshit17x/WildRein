import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const dir='review/P06/'
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,550));console.log(errors.at(-1))}})
 await page.goto(pathToFileURL('output/Wildrein-Phase-6.html').href+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>3)
 const click=s=>page.locator(s).click()
 const shot=async name=>{await page.waitForTimeout(330);await page.screenshot({path:dir+name+'.png'})}
 await shot('yard-entry')
 await page.evaluate(()=>{
  const r=rideReview.renderer
  const render=r.render
  window.firstBay=0
  window.addEventListener('keydown',e=>{if(e.code==='KeyB')window.openStart=performance.now()},{capture:true,once:true})
  r.render=function(...args){
   render.apply(this,args)
   if(rideReview.yard.active){
    firstBay=performance.now()-openStart
    r.render=render
   }
  }
 })
 await page.keyboard.press('b')
 await page.locator('#barn').waitFor()
 await shot('stable')
 for(const i of [1,2,3]){
  await click('[data-horse="'+i+'"]')
  await shot('horse-'+i)
 }
 await click('[data-tab="1"]')
 await click('[data-suit="2"]')
 await click('[data-dye="1"]')
 await shot('tack')
 await click('[data-tab="2"]')
 await shot('ledger')
 await click('[data-tab="0"]')
 for(const [width,height] of [[821,462],[390,844],[1280,720]]){
  await page.setViewportSize({width,height})
  if(width!==1280)await shot('stable-'+width)
 }
 if(process.argv.includes('--quick')){assert.deepEqual(errors,[])}else{
 const cycles=[]
 for(let i=1;i<=10;i++){
  await click('#rideNow')
  await page.waitForTimeout(180)
  await page.keyboard.press('b')
  await page.locator('#barn').waitFor()
  for(let id=1;id<=4;id++)await click('[data-horse="'+id%4+'"]')
  await page.waitForTimeout(175)
  cycles.push(await page.evaluate(()=>{
   const {memory,programs,render}=rideReview.renderer.info
   return {...memory,programs:programs.length,calls:render.calls,triangles:render.triangles,canvas:document.querySelectorAll('canvas').length}
  }))
 }
 await click('#autoSpin')
 const frames=await page.evaluate(async()=>{
  const dt=[]
  let last
  for(let i=0;i<241;i++){
   const t=await new Promise(requestAnimationFrame)
   if(last)dt.push(t-last)
   last=t
  }
  dt.sort((a,b)=>a-b)
  const gl=rideReview.renderer.getContext()
  return {firstSubmitMs:firstBay,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
   gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
   quality:document.querySelector('#quality').value,p50:dt[119],avgFPS:Math.round(240000/dt.reduce((a,b)=>a+b)),p95:dt[227],p99:dt[237],max:dt.at(-1)}
 })
 console.log({frames,start:cycles[2],end:cycles.at(-1),errors})
 await writeFile(dir+'stable.json',JSON.stringify({cycles,frames,errors,browser:browser.version()},null,2))
 assert.deepEqual(errors,[])
 assert.ok(frames.firstSubmitMs>0&&frames.p95<34)
 for(const row of cycles.slice(2)){
  assert.equal(row.canvas,1)
  assert.ok(row.calls<95&&row.triangles<260000)
  for(const k of ['geometries','textures','programs'])assert.ok(row[k]<=cycles[2][k]*1.05)
 }
 }
}finally{await browser.close()}
