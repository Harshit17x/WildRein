import {test,expect} from '@playwright/test'

test('the stamina meter follows sprint, fatigue, recovery, pause and restart',async({page})=>{
 await page.goto('./?review')
 const meter=page.locator('#stamina')
 await expect(page.getByRole('meter',{name:'Stamina'})).toBeVisible()
 await expect(meter).toHaveAttribute('aria-valuenow','100')
 await page.keyboard.down('w')
 await page.keyboard.down('Shift')
 await page.waitForFunction(()=>(window as any).rideReview.h.stamina<79)
 await expect(page.locator('#gait')).toHaveText('Sprint')
 await page.screenshot({path:'review/P07.1/sprint.png'})
 await page.keyboard.press('p')
 const value=await meter.getAttribute('aria-valuenow')
 await page.waitForTimeout(180)
 expect(await meter.getAttribute('aria-valuenow')).toBe(value)
 await page.keyboard.up('Shift');await page.keyboard.up('w')
 await page.locator('#resume').click()
 // Shorten the remaining drain for this presentation check.
 await page.evaluate(()=>{(window as any).rideReview.h.stamina=2})
 await page.keyboard.down('Shift')
 await expect(page.locator('#tired')).toBeVisible()
 await expect(meter).toHaveAttribute('aria-valuenow','0')
 await page.keyboard.up('Shift')
 await page.screenshot({path:'review/P07.1/tired.png'})
 await page.keyboard.down('s')
 await expect(page.locator('#tired')).toBeHidden()
 await page.keyboard.up('s')
 expect(Number(await meter.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(25)
 await page.keyboard.press('r')
 await expect(meter).toHaveAttribute('aria-valuenow','100')
})
test('compact touch meter stays clear of the stick and matches the current ride',async({browser})=>{
 const page=await browser.newPage({hasTouch:true,viewport:{width:821,height:462}})
 try{
  await page.goto('./?review')
  const stats=page.locator('#rideStats')
  await page.locator('#valleyMap').tap()
  await page.locator('[data-tour="2"]').tap()
  await expect(page.locator('#trailNote')).toBeVisible()
  await page.evaluate(()=>Object.assign((window as any).rideReview.h,{stamina:17,drainDelay:5}))
  await expect(page.locator('#percent')).toHaveText('17%')
  await page.locator('#trailExit').tap()
  await expect(page.locator('#percent')).toHaveText('100%')
  await page.locator('#raceEntry').tap()
  await expect(page.locator('#sprintHud')).toBeVisible()
  for(const [width,height] of [[821,462],[640,360]]){
   await page.setViewportSize({width,height})
   const b=(await stats.boundingBox())!,stick=(await page.locator('#stick').boundingBox())!
   expect(b.y+b.height).toBeLessThan(stick.y)
   await page.screenshot({path:'review/P07.1/touch-'+width+'.png'})
  }
 }finally{await page.close()}
})
