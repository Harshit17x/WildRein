import {test,expect} from '@playwright/test'
import {pathToFileURL} from 'node:url'
test('a rejected meadow pack leaves the road, muted lookout and steering usable',async({page})=>{
 const errors:string[]=[]
 let rejected=0
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/meadow*.bin',route=>{rejected++;return route.fulfill({status:503,body:'unavailable'})})
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.keyboard.press('m')
 await page.keyboard.down('w')
 await expect(page.locator('#listen')).toContainText('Look left',{timeout:20000})
 await page.keyboard.up('w')
 await page.mouse.move(720,440);await page.mouse.down();await page.mouse.move(578,440,{steps:6});await page.mouse.up()
 await expect(page.locator('#listen')).toContainText('missing',{timeout:2250})
 const state=await page.evaluate(()=>{
  const r=(window as any).rideReview
  return {muted:r.audio.muted,turn:r.h.yaw,heard:r.lookout.seen,road:r.environment.scene.children.filter((o:any)=>o.name.startsWith('Resident trail')).length}
 })
 expect(rejected).toBeGreaterThan(0)
 expect(state).toMatchObject({muted:true,turn:0,heard:true,road:7})
 await page.keyboard.press('r')
 await expect(page.locator('#listen')).toBeEmpty()
 expect(errors).toEqual([])
})
test('local meadow tiles dispose on Safe and repopulate without duplicate meshes',async({page,context})=>{
 await context.setOffline(true)
 await page.goto(pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+'?review')
 await page.waitForFunction(()=>(window as any).rideReview?.frames>4)
 const counts=await page.evaluate(async()=>{
  const r=(window as any).rideReview,quality=document.querySelector('#quality') as HTMLSelectElement
  const result=[]
  for(let j=0;j<6;j++){
   quality.value=j%2?'balanced':'safe';quality.dispatchEvent(new Event('change'))
   await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
   const names=r.environment.scene.children.map((o:any)=>o.name).filter((s:string)=>s.startsWith('Meadow '))
   result.push([names.length,new Set(names).size,r.renderer.info.memory.geometries])
  }
  return result
 })
 for(const [i,[count,unique]] of counts.entries()){
  expect(count).toBe(unique)
  if(i%2)expect(count).toBeGreaterThan(0)
  else expect(count).toBe(0)
 }
 expect(counts[5]).toEqual(counts[3])
})
