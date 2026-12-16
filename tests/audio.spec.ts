import {test,expect} from '@playwright/test'

test('a blocked worker keeps the first hoof and fills impact banks in slices',async({page})=>{
 await page.addInitScript(()=>{
  window.Worker=class {constructor(){throw Error('Worker unavailable')}} as unknown as typeof Worker
 })
 await page.goto('./?review')
 await page.waitForFunction(()=>!!(window as any).rideReview?.frames)
 const first=await page.evaluate(()=>{
  const {audio,h}=(window as any).rideReview
  audio.unlock()
  audio.event({type:'land',foot:'',surface:'grass',speed:10,tick:3},h,.2)
  return [audio.banks.size,audio.firstHoof?.length]
 })
 expect(first).toEqual([0,1600])
 await page.waitForFunction(()=>(window as any).rideReview.audio.banks.size===14)
})
test('all 14 SFX banks, spatial mixer, stable/race/discovery cues run cleanly in WebAudio',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.audio.context?.state==='running')
 await page.keyboard.up('w')

 // Audio can play during preparation. Check completion separately from activation.
 await page.waitForFunction(()=>{
  const banks=(window as any).rideReview.audio.banks
  return banks.size===14&&[...banks.values()].every(b=>b.length===4)
 })
 const stats=await page.evaluate(()=>{
  const r=(window as any).rideReview,a=r.audio
  const startPlayed=a.played
  const h=r.h
  a.event({type:'gather',foot:'',surface:'dirt',speed:8,tick:1},h,0)
  a.event({type:'takeoff',foot:'',surface:'dirt',speed:10,tick:2},h,0)
  a.event({type:'land',foot:'',surface:'grass',speed:10,tick:3},h,.2)
  a.event({type:'clear',foot:'canvas',surface:'dirt',speed:14,tick:4},h,0)
  a.event({type:'perfect',foot:'',surface:'dirt',speed:16,tick:5},h,0)
  a.event({type:'brush',foot:'Linen line',surface:'dirt',speed:12,tick:6},h,0)
  a.event({type:'brush',foot:'Harvest rail',surface:'dirt',speed:12,tick:7},h,0)
  a.event({type:'splash',foot:'pool',surface:'water',speed:11,tick:8},h,0)
  a.event({type:'refuse',foot:'wall',surface:'dirt',speed:5,tick:9},h,0)
  a.ford(60,true)
  a.ford(120,true)
  a.startTone(true)
  a.overtake(-.6)
  a.update(h,2,.4)
  return {
   banks:a.banks?.size??0,
   limiter:!!a.limiter,
   layers:['hooves','ambience','bells'].map(k=>a.layers[k].gain.value),
   playedDelta:a.played-startPlayed
  }
 })
 expect(stats.banks).toBe(14)
 expect(stats.limiter).toBe(true)
 expect(stats.layers).toEqual([1,1,1])
 expect(stats.playedDelta).toBeGreaterThan(15)

 await page.locator('#view').click()
 await page.locator('#visit').click()
 await expect(page.locator('#barn')).toBeVisible()
 await page.locator('[data-tab="1"]').click()
 await page.locator('#callHorse').click()
 await page.locator('#rideNow').click()
 await expect(page.locator('#barn')).toBeHidden()
 await page.locator('#mute').click()
 expect(await page.evaluate(()=>(window as any).rideReview.audio.muted)).toBe(true)
 expect(errors).toEqual([])
})
