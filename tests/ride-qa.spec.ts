import {writeFile} from 'node:fs/promises'
import {test,expect} from '@playwright/test'
test('paused ride freezes input, clock and audio, regains control without a leap',async({page})=>{
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.keyboard.down('w')
 await page.keyboard.down('Shift')
 await expect.poll(()=>page.evaluate(()=>(window as any).rideReview.h.speed)).toBeGreaterThan(6)
 await page.keyboard.press('p')
 const state=()=>page.evaluate(()=>{
  const {h,audio,session}=(window as any).rideReview
  return {t:h.tick,z:h.z,quiet:audio.paused,paused:session.paused,sprinting:h.sprinting}
 })
 const before=await state()
 expect(before.quiet&&before.paused).toBe(true)
 await page.keyboard.up('w')
 await page.keyboard.up('Shift')
 await page.waitForTimeout(410)
 expect(await state()).toEqual(before)
 await page.getByRole('button',{name:'Resume ride'}).click()
 await expect.poll(async()=>(await state()).sprinting).toBe(false)
 expect((await state()).quiet).toBe(false)
 await page.keyboard.down('s')
 await expect(page.locator('#speed')).toHaveText('0')
})
test('a real missed rail recovers to a clear approach and can be jumped',async({page})=>{
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.keyboard.down('w')
 await expect(page.locator('#retryTitle')).toBeVisible({timeout:26000})
 await expect(page.locator('#retryTitle')).toContainText('Jump missed')
 await expect(page.locator('#rejoin')).toContainText('Retry jump')
 await expect(page.locator('#distance')).toBeHidden()
 await page.keyboard.up('w')
 await page.screenshot({path:'.cache/qa/refusal.png'})
 await page.keyboard.press('t')
 await expect(page.locator('#speed')).toHaveText('0')
 const dist=await page.evaluate(()=>181.12+(window as any).rideReview.h.z)
 expect(dist).toBeGreaterThan(30)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>-(window as any).rideReview.h.z>174)
 await page.keyboard.press('Space')
 await page.waitForFunction(()=>-(window as any).rideReview.h.z>190)
 const state=await page.evaluate(()=>{
  const {h,record}=(window as any).rideReview
  return {landed:h.grounded,misses:record.filter((e:any)=>e.type==='refuse').length}
 })
 expect(state).toEqual({landed:true,misses:1})
 await page.screenshot({path:'.cache/qa/recovered.png'})
 const data=await page.evaluate(()=>{
  const {samples,record,intervals}=(window as any).rideReview
  return {samples,record,intervals}
 })
 expect(data.record.filter((e:any)=>['brush','splash','clear'].includes(e.type)).map((e:any)=>e.type)).toEqual(['splash','brush','clear'])
 await writeFile('.cache/qa/recovery-trace.json',JSON.stringify(data))
})
test('quality, camera and horizon settings are applied',async({page})=>{
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.keyboard.press('p')
 await page.getByLabel('Graphics').selectOption('safe')
 await page.getByLabel('Comfort mode').check()
 await page.getByRole('slider').fill('70')
 await page.getByRole('button',{name:'Resume ride'}).click()
 await expect.poll(()=>page.evaluate(()=>{
  const r=(window as any).rideReview
  return [r.renderer.domElement.width,r.view.camera.fov,r.view.bob,r.view.camera.rotation.z]
 })).toEqual([960,70,0,0])
})
