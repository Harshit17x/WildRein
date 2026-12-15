import {test,expect,type Page} from '@playwright/test'
import {B} from '../src/world/surface.ts'
import {ground} from '../src/discovery/ford.ts'

// Position fixtures for interruption tests only. Use tools/river/loop.mjs for the keyboard ride.
async function stop(page:Page,x:number,z:number){
 await page.evaluate(p=>{
  const r=(window as any).rideReview
  Object.assign(r.h,p);r.view.reset()
 },{x,z,y:ground(x,z),speed:0})
 await page.waitForTimeout(160)
}
async function action(page:Page,word:string){
 await expect(page.locator('#find')).toContainText(word)
 await page.locator('#find').click()
}
test('Classic stays independent, then a rider can follow the first clue',async({page})=>{
 await page.goto('./?review')
 await page.locator('#raceEntry').click()
 await expect(page.locator('#sprintHud')).toBeVisible()
 await page.keyboard.press('n');await page.keyboard.press('q')
 await expect(page.locator('#notes')).toBeHidden()
 await page.evaluate(()=>{
  const r=(window as any).rideReview
  while(!r.race.result&&r.race.tick<9000)r.race.step({drive:1})
 })
 await page.locator('#roam').click()
 await page.locator('#quest').click()
 await stop(page,0,-B)
 await action(page,'Sketch')
 await action(page,'Ride to Bellwater')
 await expect(page.locator('#destination')).toHaveText('The wash line')
 await stop(page,0,1)
 await page.keyboard.press('q')
 await page.keyboard.down('w')
 await page.waitForTimeout(1300)
 await page.keyboard.up('w')
 expect(await page.evaluate(()=>{const r=(window as any).rideReview;return r.h.z>=0&&!r.mystery.ford.active})).toBeTruthy()
})
test('muted touch, dwell, late turn, pause and safe reload on the far bank',async({browser})=>{
 const page=await browser.newPage({hasTouch:true,viewport:{width:821,height:462}})
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 try{
  await page.goto('./?review')
  await page.locator('#mute').tap()
  await page.locator('#quest').tap()
  await page.locator('#pause').tap()
  await page.locator('#comfort').check()
  await page.locator('#dwell').check()
  await page.locator('#resume').tap()
  await stop(page,0,-B)
  await expect(page.locator('#find')).toContainText('Ride to Bellwater')
  await page.locator('#find').tap()
  for(const [i,x,z] of [[2,-56,90],[3,-1,6],[4,57,50]]){
   await stop(page,x,z)
   await expect(page.locator('#mountName')).toContainText(i+' / 4')
  }
  await stop(page,7,13)
  await action(page,'Mount Tidewalker')
  await page.locator('#find').tap()
  await page.waitForFunction(()=>(window as any).rideReview.mystery.ford.raised===120)
  await stop(page,0,-29)
  await page.locator('#pause').tap()
  const tick=await page.evaluate(()=>(window as any).rideReview.h.tick)
  await page.waitForTimeout(230)
  expect(await page.evaluate(()=>(window as any).rideReview.h.tick)).toEqual(tick)
  await page.locator('#resume').tap()
  await stop(page,0,-62)
  await page.screenshot({path:'review/P07.1/touch-ford.png'})
  await page.reload()
  await expect(page.locator('#find')).toContainText('Ring')
  expect(await page.evaluate(()=>{const r=(window as any).rideReview;return [r.h.z,r.mystery.ford.active]})).toEqual([-101,false])
  await action(page,'Ring')
  await page.reload()
  await expect(page.locator('#find')).toContainText('Raise the way home')
  await page.locator('#pause').tap()
  await page.locator('#quitQuest').tap()
  await expect(page.locator('#raceEntry')).toBeVisible()
  await page.locator('#raceEntry').tap()
  await expect(page.locator('#sprintHud')).toBeVisible()
  expect(errors).toEqual([])
 }finally{await page.close()}
})
