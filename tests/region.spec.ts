import {test,expect} from '@playwright/test'
test('touch map opens both routes, protects locked posts and returns to the valley',async({browser})=>{
 const page=await browser.newPage({hasTouch:true,viewport:{width:821,height:462}})
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const tap=(s:string)=>page.locator(s).tap()
 try{
  await page.goto('./?review')
  await tap('#valleyMap')
  await expect(page.locator('[data-post="2"]')).toBeDisabled()
  await expect(page.locator('[data-post="1"]')).toBeDisabled()
  await page.screenshot({path:'review/P07.1/touch-map.png'})
  await tap('[data-tour="2"]')
  await expect(page.locator('#trailNote')).toContainText('Glazed kiln')
  await tap('#valleyMap')
  await tap('[data-race="1"]')
  await expect(page.locator('#clock')).toContainText('Lap 1/2')
  await expect(page.locator('#valleyMap')).toBeHidden()
  await tap('#pause');await tap('#free')
  await tap('#valleyMap');await tap('[data-race="2"]')
  await expect(page.locator('#pursuit')).toContainText('Two Banks')
  await page.screenshot({path:'review/P07.1/touch-banks.png'})
  await tap('#pause');await tap('#free')
  await tap('#quest')
  await expect(page.locator('#valleyMap')).toBeHidden()
  expect(errors).toEqual([])
 }finally{await page.close()}
})
test('map suspends time, repeated visits reuse graphics, Q cannot raise a ford during Classic',async({page})=>{
 await page.goto('./?review')
 const press=(s:string)=>page.keyboard.press(s)
 await page.locator('#valleyMap').waitFor()
 await press('v')
 const time=()=>page.evaluate(()=>(window as any).rideReview.h.tick)
 const t=await time()
 await page.waitForTimeout(175)
 expect(await time()).toBe(t)
 await press('Escape')
 const counts=[]
 for(let lap=0;lap<3;lap++){
  for(const i of [0,2,1]){
   await press('v')
   await page.locator('[data-race="'+i+'"]').click()
   await expect(page.locator('#sprintHud')).toBeVisible()
   await press('q')
   await page.waitForTimeout(190)
   expect(await page.evaluate(()=>(window as any).rideReview.mystery.ford.active)).toBe(false)
   await press('p');await page.locator('#free').click()
  }
  // Returning to the valley starts asynchronous meadow requests. Compare like-for-like frames.
  await page.waitForFunction(()=>{
   const active=(window as any).rideReview.environment.plants.budget.active
   return active.size>0&&Array.from(active.values()).every((tile:any)=>!!tile.remove)
  })
  await page.evaluate(()=>new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  counts.push(await page.evaluate(()=>({...((window as any).rideReview.renderer.info.memory)})))
 }
 expect(counts[2]).toEqual(counts[1])
 expect(await page.evaluate(()=>(window as any).rideReview.store.p.gold)).toBe(0)
 await expect(page.locator('canvas')).toHaveCount(1)
})
