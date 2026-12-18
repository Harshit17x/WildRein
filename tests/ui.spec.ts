import {expect,test} from '@playwright/test'
import {pathToFileURL} from 'node:url'

test('desktop 907x510, compact 821x462 115% HUD, fonts, key remapping and ready cue',async({page})=>{
 await page.setViewportSize({width:907,height:510})
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.evaluate(()=>document.fonts.ready)
 expect(await page.evaluate(()=>document.fonts.check('700 17px Bridle')&&document.fonts.check('400 15px Field'))).toBe(true)

 const layout=await page.evaluate(()=>{
  const box=(id:string)=>document.getElementById(id)!.getBoundingClientRect()
  const wp=document.getElementById('waypoint')!
  return {
   hdr:document.querySelector('header')!.getBoundingClientRect(),
   nav:document.querySelector('nav')!.getBoundingClientRect(),
   wp:wp.getBoundingClientRect(),
   wpBg:getComputedStyle(wp).backgroundColor,
   distInHeader:!!document.getElementById('distance')!.closest('header'),
   race:box('raceEntry'),quest:box('quest'),
   visit:box('visit'),map:box('valleyMap'),mute:box('mute'),view:box('view'),pause:box('pause'),
   stats:box('rideStats'),tips:box('tips')
  }
 })
 expect(layout.distInHeader).toBe(false)
 expect(layout.wpBg).toBe('rgba(0, 0, 0, 0)')
 expect(Math.abs((layout.wp.x+layout.wp.width/2)-907/2)).toBeLessThan(6)
 expect(layout.hdr.x+layout.hdr.width).toBeLessThan(layout.wp.x)
 expect(layout.wp.x+layout.wp.width).toBeLessThan(layout.nav.x)
 expect(Math.round(layout.visit.width)).toBe(192)
 expect(Math.round(layout.map.width)).toBe(192)
 expect(Math.round(layout.race.width)).toBe(237)
 expect(Math.round(layout.quest.width)).toBe(237)
 expect(Math.round(layout.mute.width)).toBe(44)
 expect(Math.round(layout.pause.height)).toBe(44)
 // Exact 12 px right-column gap between Stable and Valley map at 907x510
 const gap=layout.map.y-(layout.visit.y+layout.visit.height)
 expect(gap).toBeGreaterThanOrEqual(11)
 expect(gap).toBeLessThanOrEqual(13)
 // Zero overlaps on left, right, and bottom
 expect(layout.stats.x+layout.stats.width).toBeLessThan(layout.tips.x)
 await expect(page.locator('#tips')).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
 await expect(page.locator('#toast')).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
 await page.screenshot({path:'.cache/qa/ui-trail-907.png'})

 // First-ride #tips fades out cleanly, then "Hold W..." settles into bottom subtitle level and disappears.
 await expect(page.locator('#tips')).toHaveClass(/away/,{timeout:6500})
 await expect(page.locator('#toast')).toContainText('Oak Bridge')
 await page.waitForFunction(()=>{
  const tips=document.getElementById('tips')!
  const b=document.getElementById('toast')!.getBoundingClientRect()
  const t=tips.getBoundingClientRect()
  return parseFloat(getComputedStyle(tips).opacity)<0.05&&b.y>=t.y-4
 },{timeout:3000})
 const dropped=await page.evaluate(()=>{
  const b=document.getElementById('toast')!.getBoundingClientRect()
  return {y:b.y,bottom:b.y+b.height}
 })
 expect(dropped.bottom).toBeGreaterThan(510*0.86)
 expect(dropped.y).toBeGreaterThanOrEqual(layout.tips.y-4)
 await page.screenshot({path:'.cache/qa/ui-subtitle-drop.png'})
 await expect(page.locator('#toast')).toHaveText('',{timeout:5500})

 // Going off trail docks #rejoin cleanly on the left edge instead of the screen center
 await page.evaluate(()=>{
  const r=(window as any).rideReview
  r.h.x=96;r.h.z=-140;r.h.speed=12;r.h.distance=45
 })
 await expect(page.locator('#rejoin')).toBeVisible()
 const rejoinBox=await page.locator('#rejoin').boundingBox()
 expect(rejoinBox!.x+rejoinBox!.width).toBeLessThan(907*0.42)
 expect(rejoinBox!.y).toBeLessThan(510*0.42)
 await page.screenshot({path:'.cache/qa/ui-offtrail.png'})
 await page.locator('#rejoin').click()
 await expect(page.locator('#rejoin')).toBeHidden()
 await page.keyboard.press('r')

 // Remap V -> Space (long key name) and verify no keycap overflow on the 192 px strap
 await expect(page.locator('#valleyMap')).toContainText('Valley map')
 const mapWordCheck=await page.evaluate(()=>{
  const span=document.querySelector('#valleyMap span')!
  return span.scrollWidth<=span.clientWidth+1
 })
 expect(mapWordCheck).toBe(true)
 await page.keyboard.press('p')
 await page.locator('[data-page="controlsPage"]').click()
 await page.locator('#bindKeyV').click()
 await page.keyboard.press('Space')
 await expect(page.locator('#bindKeyV')).toHaveText('Space')
 await page.locator('#resume').click()
 const keyCheck=await page.evaluate(()=>{
  const btn=document.getElementById('valleyMap')!.getBoundingClientRect()
  const kbd=document.querySelector('#valleyMap kbd')!.getBoundingClientRect()
  return {btnRight:btn.x+btn.width,kbdRight:kbd.x+kbd.width,height:btn.height}
 })
 expect(keyCheck.kbdRight).toBeLessThanOrEqual(keyCheck.btnRight+0.5)
 expect(Math.round(keyCheck.height)).toBe(50)

 // Trigger real Rain Pool Jump ready state at bottom subtitle level (both first-person & chase)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>document.querySelector('#toast')?.classList.contains('ready'),undefined,{timeout:16000})
 const readyCheck=await page.evaluate(()=>{
  const t=document.getElementById('toast')!,b=t.getBoundingClientRect()
  return {text:t.textContent,opacity:getComputedStyle(t).opacity,ready:t.classList.contains('ready'),bottom:b.y+b.height}
 })
 expect(readyCheck.text).toContain('Jump now')
 expect(readyCheck.opacity).toBe('1')
 expect(readyCheck.bottom).toBeGreaterThan(510*0.82)
 await page.screenshot({path:'.cache/qa/ui-ready-907.png'})
 await page.keyboard.press('c')
 const chaseBottom=await page.evaluate(()=>{
  const b=document.getElementById('toast')!.getBoundingClientRect()
  return b.y+b.height
 })
 expect(chaseBottom).toBeGreaterThan(510*0.72)
 await page.keyboard.press('c')
 await page.keyboard.press('c')
 await page.keyboard.up('w')

 // 821x462 compact frame with 115% HUD scaling
 await page.setViewportSize({width:821,height:462})
 await page.keyboard.press('p')
 await page.locator('[data-page="soundPage"]').click()
 await page.locator('#hudSize').selectOption('115')
 await page.locator('#resume').click()
 await expect(page.locator('html')).toHaveClass(/large/)
 const compact=await page.evaluate(()=>{
  const s=document.getElementById('rideStats')!.getBoundingClientRect()
  const t=document.getElementById('tips')!.getBoundingClientRect()
  const v=document.getElementById('visit')!.getBoundingClientRect()
  const m=document.getElementById('valleyMap')!.getBoundingClientRect()
  return {sRight:s.x+s.width,tLeft:t.x,vBottom:v.y+v.height,mTop:m.y}
 })
 expect(compact.mTop).toBeGreaterThanOrEqual(compact.vBottom)
 expect(compact.sRight).toBeLessThan(compact.tLeft+8)
 await page.screenshot({path:'.cache/qa/ui-compact-115.png'})
})

test('touch layouts at 800x450 and 640x360 with safe-area insets and clear Sprint/Map gap',async({browser})=>{
 const page=await browser.newPage({hasTouch:true,viewport:{width:800,height:450}})
 try{
  await page.goto('./?review')
  await page.locator('canvas[aria-label]').waitFor()
  const sizes=await page.evaluate(()=>{
   const box=(sel:string)=>document.querySelector(sel)!.getBoundingClientRect()
   return {
    stick:box('#stick'),thumb:box('#stick span'),
    jump:box('#jump'),duck:box('#duck'),sprint:box('#sprint'),
    mute:box('#mute')
   }
  })
  expect(Math.round(sizes.stick.width)).toBe(106)
  expect(Math.round(sizes.thumb.width)).toBe(47)
  expect(Math.round(sizes.jump.width)).toBe(70)
  expect(Math.round(sizes.duck.width)).toBe(70)
  expect(Math.round(sizes.sprint.width)).toBe(61)
  expect(Math.round(sizes.mute.width)).toBe(44)
  const touchPrompt=await page.evaluate(()=>{
   const t=document.getElementById('toast')!.getBoundingClientRect()
   const v=document.getElementById('visit')!.getBoundingClientRect()
   return {toastBottom:t.y+t.height,visitTop:v.y,bg:getComputedStyle(document.getElementById('toast')!).backgroundColor}
  })
  expect(touchPrompt.bg).toBe('rgba(0, 0, 0, 0)')
  expect(touchPrompt.toastBottom).toBeLessThanOrEqual(touchPrompt.visitTop)
  await page.screenshot({path:'.cache/qa/ui-touch-800.png'})

  // Verify SDK safe-area CSS custom properties shift edge controls cleanly
  const beforeX=await page.evaluate(()=>document.querySelector('header')!.getBoundingClientRect().x)
  await page.evaluate(()=>document.documentElement.style.setProperty('--safe-area-inset-left','36px'))
  const afterX=await page.evaluate(()=>document.querySelector('header')!.getBoundingClientRect().x)
  expect(afterX).toBeGreaterThan(beforeX+10)
  await page.evaluate(()=>document.documentElement.style.removeProperty('--safe-area-inset-left'))

  // 640x360 short landscape: Valley map offsets left leaving >=24 px clearance before Sprint
  await page.setViewportSize({width:640,height:360})
  const short=await page.evaluate(()=>{
   const m=document.getElementById('valleyMap')!.getBoundingClientRect()
   const sp=document.getElementById('sprint')!.getBoundingClientRect()
   const st=document.getElementById('rideStats')!.getBoundingClientRect()
   const stick=document.getElementById('stick')!.getBoundingClientRect()
   return {mapRight:m.x+m.width,sprintLeft:sp.x,statsBottom:st.y+st.height,stickTop:stick.y}
  })
  expect(short.sprintLeft-short.mapRight).toBeGreaterThanOrEqual(24)
  expect(short.statsBottom).toBeLessThan(short.stickTop)
  const shortPrompt=await page.evaluate(()=>{
   const t=document.getElementById('toast')!.getBoundingClientRect()
   const v=document.getElementById('visit')!.getBoundingClientRect()
   return {toastBottom:t.y+t.height,visitTop:v.y}
  })
  expect(shortPrompt.toastBottom).toBeLessThanOrEqual(shortPrompt.visitTop)
  await page.screenshot({path:'.cache/qa/ui-touch-640.png'})
 }finally{await page.close()}
})

test('Stable Rise: preview vs equipped, 18-char names, Pass 01 bond stitch, Pass 03 fitting tack',async({page})=>{
 await page.setViewportSize({width:1280,height:720})
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.evaluate(()=>{
  const r=(window as any).rideReview
  r.store.change((p:any)=>{p.owned=[0,1];p.gold=100;p.xp=160;p.seals=[1]})
 })
 await page.keyboard.press('b')
 await expect(page.locator('#barn')).toBeVisible()
 await page.locator('[data-horse="1"]').click()
 await expect(page.locator('[data-horse="1"]')).toHaveAttribute('aria-pressed','true')
 await expect(page.locator('[data-horse="0"] small')).toHaveAttribute('data-wr-state','riding')
 await expect(page.locator('[data-horse="2"] small')).toHaveAttribute('data-wr-state','locked')
 await expect(page.locator('#rideNow')).toContainText('Ride Sienna')

 // 18-char horse name fits without breaking panel bounds
 await page.locator('[data-horse="0"]').click()
 await page.locator('#horseName').fill('Meadowsweet-Runner')
 await page.locator('#rename button').click()
 await expect(page.locator('#sName')).toHaveText('Meadowsweet-Runner')
 expect(await page.evaluate(()=>document.querySelectorAll('.wr-bond-knot').length)).toBe(0)
 await page.screenshot({path:'.cache/qa/ui-stable-horses.png'})
 await page.keyboard.press('Escape')

 // Pass 01: Earn a new bond level on active mount (0 -> 2 marks) during ride, then open Stable
 await page.evaluate(()=>{
  const r=(window as any).rideReview
  r.store.change((p:any)=>{p.bonds[0]=[0,1]})
 })
 await page.keyboard.press('b')
 await expect(page.locator('.wr-bond-knot')).toHaveCount(1)
 // Suppressed on tab switches and rename
 await page.locator('[data-tab="1"]').click()
 await page.locator('[data-tab="0"]').click()
 expect(await page.evaluate(()=>document.querySelectorAll('.wr-bond-knot').length)).toBe(0)

 // Pass 03: Tack tab dye swatches & confirmed fit (never implies purchase if unaffordable)
 await page.locator('[data-tab="1"]').click()
 expect(await page.locator('.swatches button').nth(2).getAttribute('title')).toBe('Kingfisher')
 await page.locator('[data-suit="1"]').click()
 await page.locator('[data-dye="2"]').click()
 await page.locator('#tailor').click()
 await expect(page.locator('#sNotice')).toContainText('Set saved for Meadowsweet-Runner.')
 await page.screenshot({path:'.cache/qa/ui-stable-tack.png'})

 await page.locator('[data-tab="2"]').click()
 await expect(page.locator('#stitch')).toBeVisible()
 await page.screenshot({path:'.cache/qa/ui-stable-journal.png'})
})

test('Third Bell listening note, Valley Map Explore vs Millwheel, Pause, and Pass 04 Podium laurel',async({page})=>{
 await page.setViewportSize({width:1280,height:720})
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()

 // Pause screen aesthetic & Resume dominant
 await page.keyboard.press('p')
 await expect(page.locator('#resume')).toBeVisible()
 await page.screenshot({path:'.cache/qa/ui-pause.png'})
 await page.locator('#resume').click()

 // Valley map cards, scenic vista preview, & Explore only on Red Sail + Two Banks
 await page.locator('#valleyMap').click()
 await expect(page.locator('[data-tour="0"]')).toBeVisible()
 await expect(page.locator('[data-tour="1"]')).toHaveCount(0)
 await expect(page.locator('[data-tour="2"]')).toBeVisible()
 await expect(page.locator('#vistaName')).toHaveText('Red Sail Sprint')
 const vista0=await page.locator('#vistaImg').evaluate((img:HTMLImageElement)=>[img.complete,img.naturalWidth>400,img.src])
 expect(vista0.slice(0,2)).toEqual([true,true])
 await page.locator('#races article[data-route="2"] .courseThumb').click()
 await expect(page.locator('#vistaName')).toHaveText('Two Banks')
 await expect.poll(()=>page.locator('#vistaImg').evaluate((img:HTMLImageElement,prev)=>img.naturalWidth>400&&img.src!==prev,vista0[2])).toBe(true)
 await page.locator('#races article[data-route="1"] .courseThumb').click()
 await expect(page.locator('#vistaName')).toHaveText('Millwheel')
 await page.screenshot({path:'.cache/qa/ui-atlas.png'})
 await page.locator('#fold').click()

 // Pass 02 Listening cue on approach to Oak Bridge (normal ride) + etched bell symbol
 await page.evaluate(()=>{
  const r=(window as any).rideReview
  r.h.x=0;r.h.z=-38;r.h.speed=6;r.h.yaw=0
 })
 await page.keyboard.down('w')
 await expect(page.locator('#listen')).toContainText('Look left')
 await expect.poll(()=>page.evaluate(()=>document.getElementById('listenNote')!.dataset.side)).toBe('left')
 await page.keyboard.up('w')
 await page.screenshot({path:'.cache/qa/ui-listen.png'})

 // Third Bell: open quest, sketch Western path seal and capture Journal + reward + Ride to Bellwater
 await page.locator('#quest').click()
 await expect(page.locator('#notes')).toBeVisible()
 await page.evaluate(()=>{
  const r=(window as any).rideReview
  r.h.x=0;r.h.z=-84;r.h.speed=0;r.h.grounded=true
 })
 await expect(page.locator('#find')).toBeEnabled()
 await page.locator('#find').click()
 await expect(page.locator('#sketch0')).toHaveAttribute('opacity','1')
 await expect(page.locator('#reward')).toContainText('+20 gold')
 await expect(page.locator('#find')).toContainText('Ride to Bellwater')
 const bellLayout=await page.evaluate(()=>({
  reward:document.getElementById('reward')!.getBoundingClientRect(),
  find:document.getElementById('find')!.getBoundingClientRect()
 }))
 expect(bellLayout.reward.y+bellLayout.reward.height).toBeLessThanOrEqual(bellLayout.find.y)
 await page.screenshot({path:'.cache/qa/ui-bell.png'})
 // Enter Bellwater wash line and verify top-middle transparent compass arrow + meter readout
 await page.locator('#find').click()
 await expect(page.locator('#destination')).toHaveText('The wash line')
 const washLayout=await page.evaluate(()=>{
  const wp=document.getElementById('waypoint')!
  return {
   dist:document.getElementById('distance')!.textContent,
   arrowTransform:document.getElementById('navArrow')!.style.transform,
   wpBg:getComputedStyle(wp).backgroundColor,
   wpCenter:wp.getBoundingClientRect().x+wp.getBoundingClientRect().width/2,
   hdrRight:document.querySelector('header')!.getBoundingClientRect().x+document.querySelector('header')!.getBoundingClientRect().width
  }
 })
 expect(washLayout.dist).toMatch(/^\d+ m$/)
 expect(washLayout.arrowTransform).toMatch(/^rotate\(-?\d+(\.\d+)?deg\)$/)
 expect(washLayout.wpBg).toBe('rgba(0, 0, 0, 0)')
 expect(washLayout.wpCenter).toBeGreaterThan(washLayout.hdrRight)
 await page.screenshot({path:'.cache/qa/ui-washline.png'})
 await page.keyboard.press('p')
 await page.locator('#quitQuest').click()

 // Millwheel shows Lap 1/2
 await page.locator('#valleyMap').click()
 await page.locator('[data-race="1"]').click()
 await page.waitForFunction(()=>!!(window as any).rideReview.race)
 await expect(page.locator('#clock')).toContainText('Lap 1/2')
 await page.screenshot({path:'.cache/qa/ui-race.png'})

 // Podium: ordinary 6th place finish -> plain rosette ribbon (no laurel); 1st win -> single laurel once
 await page.keyboard.press('p')
 await page.locator('#free').click()
 await page.locator('#valleyMap').click()
 await page.locator('[data-race="0"]').click()
 await page.waitForFunction(()=>!!(window as any).rideReview.race)
 await page.evaluate(()=>{
  const r=(window as any).rideReview.race
  r.result={place:6,ticks:6480,clean:1,passes:2,xp:50,order:[1,2,3,4,5,0],times:[5900,6050,6120,6240,6350,6480],distances:[0,0,0,0,0,0]}
 })
 await expect(page.locator('#podium')).toBeVisible()
 await expect(page.locator('#resultTitle')).toHaveText('6th place')
 await expect(page.locator('#resultBadge .wr-laurel')).toHaveCount(0)
 await page.screenshot({path:'.cache/qa/ui-podium-6th.png'})

 // Rematch and finish 1st -> laurel stitched once & visible even in Comfort (static)
 await page.locator('#again').click()
 await page.waitForFunction(()=>!document.querySelector('#podium[open]')&&!!(window as any).rideReview.race)
 await page.evaluate(()=>{
  const r=(window as any).rideReview.race
  r.result={place:1,ticks:5820,clean:7,passes:5,xp:120,order:[0,1,2,3,4,5],times:[5820,5950,6020,6140,6250,6380],distances:[0,0,0,0,0,0]}
 })
 await expect(page.locator('#podium')).toBeVisible()
 await expect(page.locator('#resultTitle')).toHaveText('Victory')
 await expect(page.locator('#resultBadge .wr-laurel')).toHaveCount(1)
 await expect(page.locator('#finishTime')).toBeVisible()
 await page.screenshot({path:'.cache/qa/ui-podium-1st.png'})
})

test('World Atlas workflow, live vistas, category filters, Pause shortcuts, and cross-world travel',async({page})=>{
 test.setTimeout(90000)
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 const standaloneUrl=pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+'?review'
 await page.setViewportSize({width:1280,height:720})
 await page.context().setOffline(true)
 await page.goto(standaloneUrl)
 await page.locator('canvas[aria-label]').waitFor()

 // Desktop HUD alignment: Forgotten Jungle matches Stable & Valley Map bridle-strap geometry
 const hudBoxes=await page.evaluate(()=>({
  visit:document.getElementById('visit')!.getBoundingClientRect(),
  map:document.getElementById('valleyMap')!.getBoundingClientRect(),
  jungle:document.getElementById('jungleRide')!.getBoundingClientRect(),
  jungleTextFit:document.querySelector('#jungleRide span')!.scrollWidth<=document.querySelector('#jungleRide span')!.clientWidth+1
 }))
 expect(Math.abs(hudBoxes.visit.width-hudBoxes.jungle.width)).toBeLessThanOrEqual(2)
 expect(Math.abs(hudBoxes.visit.height-hudBoxes.jungle.height)).toBeLessThanOrEqual(2)
 expect(Math.abs(hudBoxes.visit.x-hudBoxes.jungle.x)).toBeLessThanOrEqual(2)
 expect(hudBoxes.jungleTextFit).toBe(true)
 await page.screenshot({path:'.cache/qa/ui-hud-aligned.png'})

 // Open World Atlas & verify categorization + filter tabs
 await page.locator('#valleyMap').click()
 await expect(page.locator('#atlas')).toBeVisible()
 await expect(page.locator('#racesGroup')).toBeVisible()
 await expect(page.locator('#storiesGroup')).toBeVisible()

 await page.locator('#worldFilters [data-filter="race"]').click()
 await expect(page.locator('#racesGroup')).toBeVisible()
 await expect(page.locator('#storiesGroup')).toBeHidden()

 await page.locator('#worldFilters [data-filter="story"]').click()
 await expect(page.locator('#racesGroup')).toBeHidden()
 await expect(page.locator('#storiesGroup')).toBeVisible()

 await page.locator('#worldFilters [data-filter="all"]').click()
 await expect(page.locator('#racesGroup')).toBeVisible()
 await expect(page.locator('#storiesGroup')).toBeVisible()

 // Preview every expansion world & sub-mode vista cleanly offline
 const checkImg=async()=>page.locator('#vistaImg').evaluate((img:HTMLImageElement)=>({ok:img.complete&&img.naturalWidth>400,src:img.src}))

 await page.locator('[data-world="cup"] .courseThumb').click()
 await expect(page.locator('#vistaName')).toHaveText('Three Silks Cup')
 await expect(page.locator('#vistaType')).toContainText('Championship')
 const cupImg=await checkImg()
 expect(cupImg.ok).toBe(true)
 await page.screenshot({path:'.cache/qa/ui-atlas-cup.png'})

 // Test Championship view opened from Cup card & return
 await page.locator('#vistaActions button').first().click()
 await expect(page.locator('#atlas')).toHaveClass(/cupOpen/)
 await page.getByRole('button',{name:/All maps & worlds/}).click()
 await expect(page.locator('#atlas')).not.toHaveClass(/cupOpen/)

 // Forgotten Jungle + Nia sub-mode switch
 await page.locator('[data-world="jungle"] .courseThumb').click()
 await expect(page.locator('#vistaName')).toHaveText('The Forgotten Jungle')
 await expect(page.locator('#vistaType')).toContainText('Story')
 const jungleImg=await checkImg()
 expect(jungleImg.ok).toBe(true)
 expect(jungleImg.src).not.toBe(cupImg.src)
 await page.screenshot({path:'.cache/qa/ui-atlas-jungle.png'})
 await page.locator('#vistaSubs button').nth(1).click()
 await expect.poll(async()=>(await checkImg()).src).not.toBe(jungleImg.src)
 expect((await checkImg()).ok).toBe(true)

 // Corsair's Paradise + Beacon Run + The Sounding Road sub-modes
 await page.locator('[data-world="coast"] .courseThumb').click()
 await expect(page.locator('#vistaName')).toHaveText(/Corsair/)
 const coastImg=await checkImg()
 expect(coastImg.ok).toBe(true)
 await page.screenshot({path:'.cache/qa/ui-atlas-coast.png'})
 await page.locator('#vistaSubs button').nth(1).click()
 const beaconImg=await checkImg()
 expect(beaconImg.ok&&beaconImg.src!==coastImg.src).toBe(true)
 await page.locator('#vistaSubs button').nth(2).click()
 const bellsImg=await checkImg()
 expect(bellsImg.ok&&bellsImg.src!==beaconImg.src).toBe(true)

 // Hollowwood
 await page.locator('[data-world="hollow"] .courseThumb').click()
 await expect(page.locator('#vistaName')).toHaveText('Hollowwood')
 const hollowImg=await checkImg()
 expect(hollowImg.ok&&hollowImg.src!==bellsImg.src).toBe(true)
 await page.screenshot({path:'.cache/qa/ui-atlas-hollow.png'})

 // Kingdom of the Lost Sun + The Rain Below sub-mode
 await page.locator('[data-world="sun"] .courseThumb').click()
 await expect(page.locator('#vistaName')).toHaveText(/Lost Sun/)
 const sunImg=await checkImg()
 expect(sunImg.ok&&sunImg.src!==hollowImg.src).toBe(true)
 await page.screenshot({path:'.cache/qa/ui-atlas-sun.png'})
 await page.locator('#vistaSubs button').nth(1).click()
 const rainImg=await checkImg()
 expect(rainImg.ok&&rainImg.src!==sunImg.src).toBe(true)

 await page.locator('#fold').click()

 // Pause Options Navigation Hub (#pauseQuick)
 await page.keyboard.press('p')
 await expect(page.locator('#settings')).toBeVisible()
 await page.locator('#pauseQuick').waitFor()
 await expect(page.locator('#pauseReturn')).toBeHidden()
 expect(await page.evaluate(()=>{const b=document.getElementById('settingsBody')!;return b.scrollHeight<=b.clientHeight+2})).toBe(true)
 await page.screenshot({path:'.cache/qa/ui-pause.png'})

 await page.locator('#pauseAtlas').click()
 await expect(page.locator('#atlas')).toBeVisible()
 await page.locator('#fold').click()

 await page.keyboard.press('p')
 await page.locator('#pauseJournal').click()
 await expect(page.locator('#atlas')).toHaveClass(/reading/)
 await page.locator('#fold').click()

 await page.keyboard.press('p')
 await page.locator('#pauseStable').click()
 await expect(page.locator('#barn')).toBeVisible()
 await page.keyboard.press('Escape')

 // Cross-world travel directly from Forgotten Jungle -> Coast -> Hollowwood -> Lost Sun -> Pause Return to Valley
 await page.locator('#valleyMap').click()
 await page.locator('#jungleTravel').click()
 await expect(page.locator('#game')).toHaveClass(/jungle/,{timeout:18000})
 await page.keyboard.press('v')
 await expect(page.locator('#fieldNotes')).toBeVisible()
 expect(await page.locator('#fieldNotes .regionBanner img').evaluate((i:HTMLImageElement)=>i.complete&&i.naturalWidth>400)).toBe(true)
 await page.screenshot({path:'.cache/qa/ui-jungle-notes.png'})

 // Switch directly from Jungle's map -> All worlds -> Corsair's Paradise without manual exit
 await page.locator('#modeAtlasBtn').click()
 await expect(page.locator('#atlas')).toHaveClass(/browsingAll/)
 await page.locator('#coastTravel').click()
 await expect(page.locator('#game')).toHaveClass(/coasting/,{timeout:18000})
 await page.keyboard.press('v')
 await expect(page.locator('#seaChart')).toBeVisible()
 expect(await page.locator('#seaChart .regionBanner img').evaluate((i:HTMLImageElement)=>i.complete&&i.naturalWidth>400)).toBe(true)
 await page.screenshot({path:'.cache/qa/ui-coast-chart.png'})

 // Switch directly from Coast -> Hollowwood -> Lost Sun
 await page.locator('#modeAtlasBtn').click()
 await page.locator('#woodTravel').click()
 await page.keyboard.press('v')
 await expect(page.locator('#woodMap')).toBeVisible()
 expect(await page.locator('#woodMap .regionBanner img').evaluate((i:HTMLImageElement)=>i.complete&&i.naturalWidth>400)).toBe(true)

 await page.locator('#modeAtlasBtn').click()
 await page.locator('#sunTravel').click()
 await page.keyboard.press('v')
 await expect(page.locator('#sunMap')).toBeVisible()
 expect(await page.locator('#sunVistaImg').evaluate((i:HTMLImageElement)=>i.complete&&i.naturalWidth>400)).toBe(true)
 await page.locator('#fold').click()

 // Return to Emerald Valley via Pause #pauseReturn
 await page.keyboard.press('p')
 await expect(page.locator('#pauseReturn')).toBeVisible()
 await page.locator('#pauseReturn').click()
 await expect(page.locator('#valleyMap')).toBeVisible()
 await expect(page.locator('#visit')).toBeVisible()

 // Touch layout World Atlas check (800x450)
 await page.setViewportSize({width:800,height:450})
 await page.locator('#valleyMap').click()
 await expect(page.locator('#vistaImg')).toBeVisible()
 await expect(page.locator('#worldCards')).toBeVisible()
 await page.screenshot({path:'.cache/qa/ui-atlas-touch.png'})

 expect(errors).toEqual([])
})
