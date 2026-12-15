import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome'})
const rows=[]
try{
 for(const msaa of [true,false]){
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  if(!msaa)await page.addInitScript(()=>{
   const orig=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(name,opts){
    return orig.call(this,name,name==='webgl2'?{...opts,antialias:false}:opts)
   }
  })
  await page.goto(pathToFileURL('output/Wildrein-Phase-8.html').href+'?review')
  await page.locator('canvas[aria-label]').waitFor()
  await page.locator('#pause').click()
  await page.locator('#quality').selectOption('balanced')
  await page.locator('#resume').click()
  await page.locator('#raceEntry').click()
  await page.waitForFunction(()=>rideReview.race?.tick>-174)
  const stats=await page.evaluate(async()=>{
   const {renderer}=rideReview,gl=renderer.getContext()
   const results=[]
   for(const shadows of [true,false]){
    renderer.shadowMap.enabled=shadows
    for(let i=0;i<50;i++)await new Promise(requestAnimationFrame)
    const t=[]
    for(let i=0;i<180;i++)t.push(await new Promise(requestAnimationFrame))
    const d=t.slice(1).map((v,i)=>v-t[i]).sort((a,b)=>a-b)
    results.push({samples:gl.getParameter(gl.SAMPLES),shadows,p50:d[89],p95:d[170],fps:179000/(t.at(-1)-t[0]),triangles:renderer.info.render.triangles})
   }
   return results
  })
  console.log(stats)
  rows.push(...stats)
  await page.close()
 }
 await writeFile('review/P08/compare.json',JSON.stringify(rows,null,2))
}finally{await browser.close()}
