import {expect,test} from '@playwright/test'

test('Phase 10 welcome gate, dialogue portrait, neck pat, music control, and streaming MP3',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await page.setViewportSize({width:1280,height:720})
 await page.goto('./')
 await expect(page.locator('#welcomeGate')).toBeVisible()
 await page.locator('#welcomeHorse').fill('Meadow')
 await expect(page.locator('#welcomeRide')).toContainText('Meet Meadow')
 await page.screenshot({path:'.cache/qa/p10-welcome.png'})
 await page.locator('#welcomeRide').click()
 await expect(page.locator('#welcomeGate')).toBeHidden()
 await expect(page.locator('#storyCard')).toBeVisible()
 await expect(page.locator('#storyCard .wr-portrait')).toBeVisible()
 await expect(page.locator('#storyCard')).toContainText('Meadow')
 await page.screenshot({path:'.cache/qa/p10-dialogue.png'})

 // Check Sound & HUD Music slider exists and persists
 await page.keyboard.press('p')
 await page.locator('[data-page="soundPage"]').click()
 await expect(page.locator('#music')).toBeVisible()
 await page.locator('#music').selectOption('50')
 await expect(page.locator('#music')).toHaveValue('50')
 await page.locator('#resume').click()

 // Verify neck pat (K) and Scout Pulse (L)
 await page.keyboard.press('k')
 await expect(page.locator('#toast')).toContainText('Meadow')
 await page.screenshot({path:'.cache/qa/p10-pat.png'})
 await page.keyboard.press('l')
 await expect(page.locator('#toast')).toContainText('scout pulse')

 // Verify dist/music serves real audio/mpeg assets cleanly
 for(const track of ['valley-hearth.mp3','silks-gallop.mp3','jungle-canopy.mp3','coast-tides.mp3','hollow-lanterns.mp3','sun-caravan.mp3','heartwood-bond.mp3']){
  const res=await page.request.head('./music/'+track)
  expect(res.status(),track).toBe(200)
  expect(res.headers()['content-type'],track).toContain('audio')
 }
 expect(errors).toEqual([])
})

test('Phase 10 Barn care, Atelier cosmetics, Cup portraits, and Morning Postbox',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await page.setViewportSize({width:1280,height:720})
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.evaluate(()=>{
  const r=(window as any).rideReview
  r.store.change((p:any)=>{p.gold=1000;p.xp=200;p.care={apples:3,mud:60,brushDay:-1,feedDay:-1,pats:0}})
 })

 // Barn Care
 await page.keyboard.press('b')
 await expect(page.locator('#brushHorse')).toBeVisible()
 await page.locator('#brushHorse').click()
 await expect(page.locator('#sNotice')).toContainText('shines again')
 await page.locator('#feedApple').click()
 await expect(page.locator('#feedApple')).toContainText('Apple (2)')
 await page.screenshot({path:'.cache/qa/p10-stable-care.png'})

 // Atelier Workshop crafting & wearing cosmetics (visible in barn & cockpit)
 await page.locator('[data-tab="1"]').click()
 await page.locator('[data-atelier="0"]').click()  // Braided Brass Bridle
 await page.locator('[data-atelier="4"]').click()  // Saltwind Sea-Glass Charm
 await page.locator('[data-atelier="7"]').click()  // Crimson Ribbon Braid
 await page.locator('[data-atelier="10"]').click() // Barn Lantern String
 await expect(page.locator('[data-atelier="0"]')).toHaveAttribute('aria-pressed','true')
 await expect(page.locator('[data-atelier="10"]')).toHaveAttribute('aria-pressed','true')
 await page.screenshot({path:'.cache/qa/p10-stable-workshop.png'})
 await page.keyboard.press('Escape')
 await page.screenshot({path:'.cache/qa/p10-cockpit.png'})

 // Cup portraits
 await page.locator('#valleyMap').click()
 await page.locator('#cupLink').click()
 await expect(page.locator('#cupRiders .wr-portrait')).toHaveCount(5)
 await expect(page.locator('#cupSpeaker .wr-portrait')).toBeVisible()
 await page.screenshot({path:'.cache/qa/p10-cup-portraits.png'})
 await page.getByRole('button',{name:/All maps & worlds/}).click()

 // Morning Postbox & Daily Spotlight inside Journal
 await page.locator('#journalTab').click()
 await expect(page.locator('#spotlightBar')).toContainText('Daily Spotlight')
 await expect(page.locator('#postboxMount .wr-portrait')).toBeVisible()
 await page.locator('#claimPost').click()
 await expect(page.locator('#claimPost')).toBeDisabled()
 await expect(page.locator('.stampChip.got')).toHaveCount(1)
 await page.screenshot({path:'.cache/qa/p10-postbox.png'})

 expect(errors).toEqual([])
})
