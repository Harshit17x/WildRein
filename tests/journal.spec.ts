import {test,expect,type Page} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {obstacles} from '../src/race/course.ts'

const shot=async(page:Page,key:string)=>{
 await page.evaluate(()=>document.fonts.ready)
 await page.screenshot({path:'.cache/qa/'+key+'.jpg',quality:90})
}
const offline=pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+'?review'
async function finish(page:Page){
 await page.waitForFunction(()=>!!(window as any).rideReview.race)
 await page.evaluate(hazards=>{
  const g=(window as any).rideReview.race,e=g.player
  while(!g.result&&g.tick<16000){
   const o=hazards.find(o=>o.s>e.s)
   const now=o&&(o.s-e.s)/e.h.speed<.49
   g.step({drive:1,sprint:e.s>700,jump:now&&!o!.duck&&e.h.grounded&&!e.h.gather,duck:now&&o!.duck})
  }
 },obstacles)
 await expect(page.locator('#podium')).toBeVisible()
}
const inspect=(page:Page)=>page.evaluate(()=>{const r=(window as any).rideReview;return {mount:r.store.p.mount,book:r.store.p.book,seq:r.store.p.sequence,breed:r.h.breed}})
test('new rider earns a color, rides Alba in the next event and keeps both across reload',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.context().setOffline(true)
 await page.goto(offline)
 await expect(page.locator('#toast')).toContainText('Oak Bridge')
 await shot(page,'start')
 await page.keyboard.press('g')
 await finish(page)
 await expect(page.locator('#continueRace')).toContainText('Ride Alba')
 await expect(page.locator('#nextTag')).toContainText('Poppy')
 await shot(page,'podium')
 await page.setViewportSize({width:907,height:510})
 await shot(page,'podium-small')
 await expect(page.locator('#continueRace')).toContainText('Two Banks · 1 lap')
 await expect(page.locator('#alternateRace')).toContainText('Millwheel · 2 laps')
 await page.locator('#continueRace').click()
 await expect(page.locator('#pursuit')).toContainText('Two Banks')
 expect(await inspect(page)).toMatchObject({mount:1,breed:1,seq:1,book:{ribbon:0,days:1}})
 await page.reload()
 await page.locator('#valleyMap').click()
 await page.locator('#journalTab').click()
 await expect(page.locator('#worn')).toContainText('Poppy')
 await page.locator('[data-thread="0"]').click()
 await expect(page.locator('#worn')).toContainText('Choose')
 await page.locator('[data-thread="0"]').click()
 await page.locator('#fold').click()
 expect(await inspect(page)).toMatchObject({mount:1,seq:1,book:{ribbon:0,days:1}})
 expect(errors).toEqual([])
})
test('pace horse is optional, survives a reload and stays out of the six-horse field',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,320))})
 await page.goto('./?review')
 await page.locator('#raceEntry').click()
 await finish(page)
 const original=await inspect(page)
 expect(original.book.traces[0].length).toBeGreaterThan(500)
 await page.locator('#resultJournal').click()
 await expect(page.locator('#rideBook')).toBeVisible()
 await page.locator('#useGhost').click()
 await expect(page.locator('#useGhost')).toHaveAttribute('aria-pressed','true')
 await shot(page,'journal')
 await page.reload()
 await page.locator('#raceEntry').click()
 await page.waitForFunction(()=>!!(window as any).rideReview.race)
 const n=await page.evaluate(()=>{
  const r=(window as any).rideReview
  while(r.race.tick<245)r.race.step({drive:r.race.tick>66?1:0})
  r.clock.advance=()=>1
  return r.race.pack.length
 })
 expect(n).toBe(6)
 await page.waitForFunction(()=>(window as any).rideReview.stage.scene.getObjectByName('Personal best')?.visible)
 await expect(page.locator('#paceGap')).toContainText('PB')
 await shot(page,'ghost')
 await page.keyboard.press('c')
 await shot(page,'ghost-chase')
 await page.keyboard.press('p');await page.locator('#free').click()
 await page.locator('#valleyMap').click();await page.locator('#journalTab').click()
 await page.locator('#useGhost').click()
 await page.locator('.records [data-start="0"]').click()
 await page.waitForFunction(()=>!!(window as any).rideReview.race)
 expect(await page.evaluate(()=>(window as any).rideReview.stage.scene.getObjectByName('Personal best').visible)).toBe(false)
 expect((await inspect(page)).book).toEqual(original.book)
 expect(errors).toEqual([])
})
test('a midnight finish counts for the duel at the starting gate',async({page})=>{
 const day=20802,midnight=(day+1)*86400000
 await page.clock.setFixedTime(new Date(midnight-5000))
 await page.goto(offline)
 await page.locator('#valleyMap').click()
 await page.locator('#journalTab').click()
 await expect(page.locator('.challengeArt')).toContainText('Red Sail Sprint')
 await page.locator('.challengeArt button').click()
 await page.waitForFunction(()=>!!(window as any).rideReview.race)
 await page.clock.setFixedTime(new Date(midnight+60000))
 await finish(page)
 expect((await inspect(page)).book).toMatchObject({days:1,last:day,duel:day,duels:1})
 await page.locator('#resultJournal').click()
 await expect(page.locator('.challengeArt')).toContainText('Millwheel')
 await expect(page.locator('.challengeArt button')).toContainText('Take the challenge')
})

test('an open journal rolls over and the longer follow-up keeps the reward horse',async({page})=>{
 const midnight=20803*86400000
 await page.clock.install({time:midnight-60000})
 await page.goto(offline)
 await page.locator('#valleyMap').click()
 await page.locator('#journalTab').click()
 await expect(page.locator('.challengeArt')).toContainText('Red Sail Sprint')
 await page.clock.fastForward(61000)
 await expect(page.locator('.challengeArt')).toContainText('Millwheel')
 await page.locator('#fold').click()
 await page.keyboard.press('g')
 await finish(page)
 await page.locator('#alternateRace').click()
 await expect(page.locator('#clock')).toContainText('Lap 1/2')
 expect(await inspect(page)).toMatchObject({mount:1,breed:1,seq:1})
})

test('touch journal advances on later dates without breaking on skipped days',async({browser})=>{
 const page=await browser.newPage({hasTouch:true,viewport:{width:800,height:450}})
 try{
  await page.clock.setFixedTime(new Date('2026-12-15T14:30Z'))
  await page.goto('./?review')
  await expect(page.locator('#toast')).toContainText('stick')
  await shot(page,'touch')
  for(const n of [0,0,1,4,5,6,7,8]){
   await page.clock.setFixedTime(new Date(Date.UTC(2026,11,15+n,14,30)))
   await page.evaluate(()=>{
    const {h,trail}=(window as any).rideReview
    trail.next=5;trail.orchard=2
    Object.assign(h,{z:-.06,x:.1,yaw:Math.PI,speed:18,distance:736})
   })
   await expect(page.locator('#home')).toBeVisible()
   if(!n&&(await page.locator('#trailPrize').innerText()).includes('Poppy')){
    await page.waitForTimeout(350)
    await shot(page,'home')
   }
   await page.locator('#homeAgain').tap()
  }
  expect((await inspect(page)).book.days).toBe(7)
  await page.locator('#valleyMap').tap();await page.locator('#journalTab').tap()
  await expect(page.locator('#ribbons button:enabled')).toHaveCount(7)
  await page.locator('[data-thread="3"]').tap()
  await expect(page.locator('#worn')).toContainText('Heather')
  await shot(page,'collection-small')
  await page.setViewportSize({width:1280,height:720})
  await shot(page,'collection')
  await page.locator('.challengeArt button').tap()
  await expect(page.locator('#sprintHud')).toBeVisible()
  await page.keyboard.press('p');await page.locator('#free').tap()
  await page.locator('#visit').tap()
  await expect(page.locator('#barn')).toBeVisible()
  await shot(page,'ribbon')
  await page.locator('[data-tab="2"]').tap()
  await page.locator('#stableJournal').tap()
  await expect(page.locator('#rideBook')).toBeVisible()
  await expect(page.locator('#barn')).toBeHidden()
 }finally{await page.close()}
})
