import {test,expect} from '@playwright/test'

test('pause cancels a cold race request and a second request launches once',async({page})=>{
 await page.goto('./?review')
 await page.waitForFunction(()=>(window as any).rideReview?.frames>0)
 // Dispatch the pause before construction resumes, even on a fast machine.
 const loading=await page.evaluate(()=>{
  document.getElementById('raceEntry')!.click()
  const shown=!document.getElementById('mounting')!.hidden
  document.getElementById('pause')!.click()
  return shown
 })
 expect(loading).toBe(true)
 await expect(page.locator('#mounting')).toBeHidden()
 await expect(page.locator('#resume')).toBeVisible()
 expect(await page.evaluate(()=>!!(window as any).rideReview.race)).toBe(false)
 await page.locator('#resume').click()
 await page.keyboard.press('g')
 await expect(page.locator('#sprintHud')).toBeVisible()
 await page.waitForFunction(()=>(window as any).rideReview.race?.tick>-177)
 expect(await page.evaluate(()=>{
  const r=(window as any).rideReview
  return [r.race.pack.length,r.store.p.sequence,r.session.paused]
 })).toEqual([6,0,false])
})
