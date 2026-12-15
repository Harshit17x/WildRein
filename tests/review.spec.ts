import {test,expect} from '@playwright/test'

test('body camera and settings fit the 821 by 462 player',async({page})=>{
 await page.setViewportSize({width:821,height:462})
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.keyboard.press('c')
 await page.keyboard.press('c')
 await page.waitForFunction(()=>(window as any).rideReview.view.low>.99)
 await expect(page.locator('#toast')).toContainText('Body camera')
 await page.screenshot({path:'.cache/qa/body.png'})
 await page.keyboard.press('p')
 await expect(page.getByRole('button',{name:'Resume ride'})).toBeInViewport()
 await page.screenshot({path:'.cache/qa/pause.png'})
 await page.getByLabel('Graphics').selectOption('high')
 await page.getByRole('button',{name:'Resume ride'}).click()
 await page.setViewportSize({width:1920,height:1080})
 await expect.poll(()=>page.evaluate(()=>document.querySelector('canvas')!.width)).toBe(1920)
})

test('WebGL loss requires deliberate resume and leaves one functional canvas',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.waitForFunction(()=>(window as any).rideReview?.frames>3)
 await page.evaluate(()=>{
  const r=(window as any).rideReview
  r.renderer.forceContextLoss()
 })
 await expect(page.getByRole('dialog',{name:'Ride paused'})).toBeVisible()
 await expect(page.locator('#resume')).toBeDisabled()
 await page.keyboard.press('p')
 await expect(page.getByRole('dialog',{name:'Ride paused'})).toBeVisible()
 await page.evaluate(async()=>{
  const r=(window as any).rideReview
  const restored=new Promise(resolve=>r.renderer.domElement.addEventListener('webglcontextrestored',resolve,{once:true}))
  r.renderer.forceContextRestore()
  await restored
 })
 await page.getByRole('button',{name:'Resume ride'}).click()
 await expect(page.locator('canvas')).toHaveCount(1)
 await page.keyboard.down('w')
 await expect(page.locator('#speed')).not.toHaveText('0')
 expect(errors).toEqual([])
})

test('pointer unlock pauses the horse, clears controls, and allows resuming',async({page})=>{
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.locator('canvas').click()
 await page.waitForFunction(()=>!!document.pointerLockElement,null,{timeout:4000})
 await page.keyboard.down('w')
 await expect(page.locator('#speed')).not.toHaveText('0')
 await page.evaluate(()=>document.exitPointerLock())
 await expect(page.getByRole('dialog',{name:'Ride paused'})).toBeVisible()
 await page.keyboard.up('w')
 await page.locator('#resume').click()
 await expect(page.locator('#speed')).toHaveText('0')
 await page.keyboard.down('w')
 await expect(page.locator('#speed')).not.toHaveText('0')
 await page.screenshot({path:'.cache/qa/edge.png'})
})
