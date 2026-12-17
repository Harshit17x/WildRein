import {test,expect} from '@playwright/test'
import {pathToFileURL} from 'node:url'

const standalone=pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+'?review'
test('the jungle opens offline, rewards exploration, remembers it and returns to the valley',async({page,context})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await context.setOffline(true)
 await page.goto(standalone)
 await page.locator('#jungleRide').click()
 await expect(page.locator('#game')).toHaveClass(/jungle/)
 await page.keyboard.press('v')
 await expect(page.locator('#discovered')).toBeEmpty()
 await page.locator('#foldChart').click()
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.jungle.active===0,undefined,{timeout:25000})
 await page.keyboard.up('w')
 await page.keyboard.press('v')
 await expect(page.locator('#discovered')).toContainText('missing courier')
 await page.locator('.returnSite').first().click()
 await expect(page.locator('#atlas')).toBeHidden()
 // Visit each kind of shrine through the live scene. Progress still goes through
 // the fixed-step controller, profile validation and the normal save path.
 for(const id of [0,1,2,3,7,10]){
  await page.evaluate(i=>{
   const {h,jungle:j,view}= (window as any).rideReview
   j.reset()
   const {x,z}=j.sites[i]
   Object.assign(h,{x,z,y:j.ground.sampleSupport(x,z).height,speed:0});view.reset()
  },id)
  await page.waitForFunction(i=>(window as any).rideReview.jungle.active===i,id)
  for(let k=0;k<3;k++){
   await page.evaluate(()=>{
    const {h,jungle:j}= (window as any).rideReview
    const {x,z}=j.target
    Object.assign(h,{x,z,y:j.ground.sampleSupport(x,z).height})
   })
   await page.waitForFunction(n=>(window as any).rideReview.jungle.step===n,k+1)
  }
 }
 await page.keyboard.press('v')
 await expect(page.locator('#forestScore')).toContainText('6 / 14')
 await expect(page.locator('#phantom')).toContainText('stable coat')
 await page.locator('#phantom').click()
 await page.locator('#leaveJungle').click()
 await expect(page.locator('#game')).not.toHaveClass(/jungle/)
 await expect(page.locator('#destination')).toHaveText('Oak Bridge')
 await page.reload()
 await page.locator('#jungleRide').click()
 await page.locator('#valleyMap').click()
 await expect(page.locator('#forestScore')).toContainText('6 / 14')
 await expect(page.locator('#phantom')).toContainText('Jungle Phantom')
 expect(errors).toEqual([])
})
test('touch riders can enter, pause, recover, and leave using the two maps',async({browser,baseURL})=>{
 const page=await browser.newPage({baseURL,viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 try{
  await page.goto('./?review')
  await page.locator('#valleyMap').tap()
  await page.locator('#jungleTravel').tap()
  await expect(page.locator('#game')).toHaveClass(/jungle/)
  await page.locator('#pause').tap()
  await page.locator('#recover').tap()
  await page.locator('#valleyMap').tap()
  await page.locator('#leaveJungle').tap()
  await expect(page.locator('#game')).not.toHaveClass(/jungle/)
 }finally{await page.close()}
})

test('the transparent riding hint and a secret work offline, including the Neigh button and field map',async({page,context})=>{
 await context.setOffline(true)
 await page.goto(standalone)
 await page.locator('#jungleRide').click()
 const hint=page.locator('#toast')
 await expect(hint).toContainText('Ride freely')
 await expect(hint).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
 await expect(hint).toHaveCSS('background-image','none')
 await expect(hint).toHaveCSS('box-shadow','none')
 await expect(hint).toHaveCSS('border-top-width','0px')
 const subBox=(await hint.boundingBox())!,vp=page.viewportSize()!
 // Placed at subtitle/caption height near the bottom, well below the horse's ears/reins.
 expect(subBox.y+subBox.height).toBeGreaterThan(vp.height*0.84)
 await page.screenshot({path:'.cache/qa/jungle-subtitle.png'})
 // Disappears automatically once the player has had time to read it while still stationary.
 await expect(hint).toHaveText('',{timeout:6500})
 await page.screenshot({path:'.cache/qa/jungle-subtitle-gone.png'})
 await page.evaluate(()=>{
  const {h,jungle:j,view}=(window as any).rideReview
  const {x,z}=j.secrets[0]
  Object.assign(h,{x,z:z+3,y:j.ground.sampleSupport(x,z+3).height,speed:0})
  view.reset()
 })
 await page.locator('#echoCall').click({timeout:6000})
 await expect(hint).toContainText('+30 gold')
 await expect(page.locator('#echoCall')).toBeHidden()
 await page.reload()
 await page.locator('#jungleRide').click()
 await expect(page.locator('#game')).toHaveClass(/jungle/)
 await page.keyboard.press('v')
 await expect(page.locator('#hiddenCount')).toContainText('1 / 6')
 const entry=page.locator('#discovered .returnSite')
 await expect(entry).toHaveCount(1)
 await expect(entry).toContainText('Seven bronze bells')
 await entry.click()
 await expect(page.locator('#atlas')).toBeHidden()
 await expect(page.locator('#destination')).toHaveText('The answering arch')
 expect(await page.evaluate(()=>(window as any).rideReview.store.p.gold)).toBe(30)
})

test('outer trail pin, eclipse timing, reward and return from the saved journal',async({page,context})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await context.setOffline(true)
 await page.goto(standalone)
 await page.locator('#jungleRide').click()
 await expect(page.locator('#game')).toHaveClass(/jungle/)
 await page.keyboard.press('v')
 await expect(page.locator('#rimCount')).toContainText('0 / 12')
 await page.locator('#forestMap').click({position:{x:155,y:100}})
 await expect(page.locator('#clearPin')).toContainText(' m')
 await page.locator('#clearPin').click()
 await expect(page.locator('#clearPin')).toBeHidden()
 await page.locator('#foldChart').click()
 await page.evaluate(()=>{
  const {h,jungle:j,view}=(window as any).rideReview
  Object.assign(h,{x:0,z:-1294,y:j.ground.sampleSupport(0,-1294).height,speed:0})
  view.reset()
 })
 const button=page.locator('#echoCall'),hint=page.locator('#toast')
 await expect(button).toBeVisible()
 await expect(hint).toContainText('Neigh now')
 const box=(await hint.boundingBox())!,buttonBox=(await button.boundingBox())!
 expect(box.y+box.height).toBeLessThanOrEqual(buttonBox.y)
 await page.keyboard.press('h')
 await expect(hint).toContainText('One moon remains')
 await expect(hint).toContainText('Neigh now')
 await button.click()
 await expect(hint).toContainText('Star restored')
 await expect(button).toBeHidden()
 await page.reload()
 await page.locator('#jungleRide').click()
 await expect(page.locator('#game')).toHaveClass(/jungle/)
 await page.keyboard.press('v')
 await expect(page.locator('#rimCount')).toContainText('1 / 4')
 await page.locator('.returnSite').filter({hasText:'Crown of Night'}).click()
 await expect(page.locator('#destination')).toHaveText('The eclipse engine')
 expect(await page.evaluate(()=>(window as any).rideReview.store.p.gold)).toBe(40)
 expect(errors).toEqual([])
})
