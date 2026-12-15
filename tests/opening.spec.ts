import {test,expect} from '@playwright/test'

test('home crossing freezes the ride, blocks dismissal and offers four deliberate exits',async({page})=>{
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()
 const panel=page.locator('#home')
 for(const exit of ['homeRace','homeStable','homeMap','homeAgain']){
  // Position fixture for screen transitions. The offline pilot covers continuous riding.
  await page.evaluate(()=>{
   const {h,trail}=(window as any).rideReview
   trail.next=5;trail.orchard=2
   Object.assign(h,{z:-.06,x:.1,yaw:Math.PI,speed:18,distance:736})
  })
  await expect(panel).toBeVisible()
  const state=()=>page.evaluate(()=>{
   const {h,store,audio,trail}=(window as any).rideReview
   return [h.z,h.speed,audio.paused,trail.complete,h.tick,store.p.revision]
  })
  const atLine=await state()
  expect(atLine.slice(0,4)).toEqual([0,0,true,true])
  await page.keyboard.down('w')
  await page.keyboard.press('Escape');await page.keyboard.press('g')
  await page.waitForTimeout(130)
  expect(await state()).toEqual(atLine)
  await page.locator('#'+exit).click()
  await expect(panel).toBeHidden()
  if(exit==='homeRace'){
   await expect(page.locator('#sprintHud')).toBeVisible()
   await page.keyboard.press('p');await page.locator('#free').click()
  }
  if(exit==='homeStable'){
   await expect(page.locator('#barn')).toBeVisible()
   await page.locator('#rideNow').click()
  }
  if(exit==='homeMap'){
   await expect(page.locator('#atlas')).toBeVisible()
   await page.locator('#fold').click()
  }
  await expect(page.locator('#destination')).toHaveText('Oak Bridge')
  await page.keyboard.up('w')
  await expect(page.locator('#speed')).toHaveText('0')
 }
})
test('mill post and recovery both face the next gate, assistance is optional',async({page})=>{
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.locator('#pause').click()
 await page.locator('#assist').uncheck()
 await page.locator('#resume').click()
 await page.evaluate(()=>{(window as any).rideReview.store.change((p:any)=>{p.posts|=2})})
 await page.locator('#valleyMap').click()
 await page.locator('[data-post="1"]').click()
 await expect(page.locator('#destination')).toHaveText('Orchard Bend')
 await page.evaluate(()=>{(window as any).rideReview.h.x=96})
 await page.locator('#rejoin').click()
 await expect(page.locator('#rejoin')).toBeHidden()
 await page.reload()
 await expect(page.locator('#destination')).toHaveText('Orchard Bend')
 await page.keyboard.press('p')
 await expect(page.locator('#assist')).not.toBeChecked()
})
