import {test,expect} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {obstacles} from '../src/race/course.ts'

test('the sprint stays local, pauses, recovers, changes settings and returns to the valley',async({page,context})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await context.setOffline(true)
 await page.goto(pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+'?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.keyboard.press('g')
 await expect(page.locator('#sprintHud')).toBeVisible()
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.race.tick>190)
 await page.keyboard.press('p')
 const snapshot=()=>page.evaluate(()=>{const r=(window as any).rideReview;return [r.audio.paused,r.race.tick,...r.race.pack.map((e:any)=>e.s)]})
 const state=await snapshot()
 expect(state[0]).toBe(true)
 await page.locator('#quality').selectOption('safe')
 await page.locator('#assist').uncheck()
 expect(await snapshot()).toEqual(state)
 await page.locator('#recover').click()
 await page.keyboard.up('w')
 await expect(page.locator('#release')).toContainText('Regrouping')
 expect(await page.evaluate(()=>(window as any).rideReview.race.assisted)).toBe(false)
 await page.keyboard.press('p')
 await page.locator('#free').click()
 await expect(page.locator('#sprintHud')).toBeHidden()
 await expect(page.locator('#raceEntry')).toBeVisible()
 await expect(page.locator('canvas')).toHaveCount(1)
 expect(errors).toEqual([])
})
test('single settlement, rematch and exit at the finish',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.evaluate(()=>{(window as any).rideReview.setSeed(4)})
 await page.locator('#raceEntry').click()
 await expect(page.locator('#sprintHud')).toBeVisible()
 await expect(page.locator('#coach')).not.toHaveText('')
 const raceCoach=await page.evaluate(()=>{
  const el=document.getElementById('coach')!
  const b=el.getBoundingClientRect()
  return {bg:getComputedStyle(el).backgroundColor,bottom:b.y+b.height,vh:window.innerHeight}
 })
 expect(raceCoach.bg).toBe('rgba(0, 0, 0, 0)')
 expect(raceCoach.bottom).toBeGreaterThan(raceCoach.vh*0.72)
 await page.screenshot({path:'.cache/qa/sprint-subtitle.png'})
 for(const clean of [true,false]){
  const race=await page.evaluate(({clean,hazards})=>{
   const r=(window as any).rideReview,g=r.race,e=g.player
   while(!g.result&&g.tick<9200){
    const o=hazards.find(o=>o.s>e.s)
    const now=clean&&o&&(o.s-e.s)/e.h.speed<.49
    g.step({drive:1,sprint:clean&&e.s>700,jump:now&&!o!.duck&&e.h.grounded&&!e.h.gather,duck:now&&o!.duck})
   }
   return g.result
  },{clean,hazards:obstacles})
  await expect(page.locator('#podium')).toBeVisible()
  expect(race.place).toBe(clean?1:6)
  await expect(page.locator('#standings li')).toHaveCount(6)
  const best=await page.locator('#best').innerText()
  await page.keyboard.press('r')
  await expect(page.locator('#best')).toHaveText(best)
  const profile=await page.evaluate(()=>(window as any).rideReview.store.p)
  expect([profile.gold,profile.xp,profile.sequence]).toEqual(clean?[75,50,1]:[100,100,2])
  expect(profile.owned).toEqual([0,1])
  expect(profile.medals[0]).toBe(1)
  if(clean){
   const start=Date.now()
   await page.locator('#again').click()
   await expect(page.locator('#release')).toHaveText('3')
   expect(Date.now()-start).toBeLessThan(3000)
  }else{
   await page.locator('#roam').click()
   await expect(page.locator('#destination')).toBeVisible()
  }
 }
 expect(errors).toEqual([])
})
test('small touch player can race and jump using the pad with muted audio',async({browser})=>{
 const page=await browser.newPage({hasTouch:true,viewport:{width:821,height:462}})
 try{
  await page.goto('./?review')
  await page.locator('canvas[aria-label]').waitFor()
  await page.locator('#mute').tap()
  await page.locator('#raceEntry').tap()
  await expect(page.locator('#sprintHud')).toBeVisible()
  const c=await page.context().newCDPSession(page)
  const touchPoint=async(id:string,finger:number,dy=0)=>{
   const b=(await page.locator('#'+id).boundingBox())!
   return {id:finger,x:b.x+b.width/2,y:b.y+b.height/2+dy}
  }
  const a=await touchPoint('stick',1,-39),b=await touchPoint('jump',2)
  await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]})
  // The cue only lasts half a second. Respond on the first visible frame.
  await page.waitForFunction(()=>document.getElementById('raceCue')?.innerText.includes('Jump now'),null,{polling:'raf',timeout:24000})
  await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a,b]})
  await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[b]})
  await page.waitForFunction(()=>(window as any).rideReview.race.player.clears===1,null,{timeout:5500})
  await page.screenshot({path:'.cache/qa/touch-race.png'})
  expect(await page.evaluate(()=>(window as any).rideReview.audio.muted)).toBe(true)
  await c.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
 }finally{await page.close()}
})
