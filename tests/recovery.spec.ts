import {test,expect,type Page} from '@playwright/test'
import {writeFile} from 'node:fs/promises'

const root='review/P08/'
const panel=(p:Page,name:string)=>p.locator('[data-page="'+name+'Page"]')
async function ready(p:Page){
 await p.goto('./?review')
 await p.locator('canvas[aria-label]').waitFor()
}
test('remapped prompts, camera comfort and sound layers survive every scene and reload',async({page})=>{
 await page.setViewportSize({width:821,height:462})
 await page.emulateMedia({reducedMotion:'reduce'})
 await ready(page)
 await page.keyboard.press('p')
 await expect(page.locator('#comfort')).toBeChecked()
 await expect(page.locator('#zoom')).toBeDisabled()
 await panel(page,'controls').click()
 await page.locator('#bindKeyW').click()
 await page.keyboard.press('Escape')
 await expect(page.locator('#bindKeyW')).toHaveText('W')
 await page.locator('#bindKeyW').click()
 await page.keyboard.press('i')
 await page.locator('#bindSpace').click()
 await page.keyboard.press('e')
 await expect(page.locator('#bindKeyE')).toHaveText('Space')
 await page.screenshot({path:root+'bindings.png'})
 await panel(page,'sound').click()
 for(const [id,volume] of [['hooves','25'],['bells','75'],['ambience','0'],['hudSize','115']])
  await page.locator('#'+id).selectOption(volume)
 await page.locator('#silent').check()
 await page.screenshot({path:root+'mix.png'})
 await page.locator('#resume').click()
 await expect(page.locator('#tips kbd').first()).toHaveText('I')
 await page.keyboard.down('w')
 await page.waitForTimeout(350)
 await expect(page.locator('#speed')).toHaveText('0')
 await page.keyboard.up('w')
 await page.keyboard.down('i')
 await expect(page.locator('#speed')).not.toHaveText('0')
 await expect(page.locator('#toast')).toContainText('E ↑ Jump',{timeout:9000})
 await page.keyboard.up('i')
 await page.keyboard.press('r')
 await page.keyboard.press('m')
 await page.keyboard.press('b')
 await page.locator('#rideNow').click()
 await page.keyboard.press('g')
 await expect(page.locator('#coach')).toContainText('I Ride')
 await page.keyboard.press('p')
 await page.locator('#free').click()
 await page.keyboard.press('n')
 await expect(page.locator('#hint')).toContainText('Ride with I')
 await page.keyboard.press('p')
 await page.locator('#quitQuest').click()
 await page.reload()
 await page.locator('canvas[aria-label]').waitFor()
 await page.keyboard.down('i')
 await page.waitForFunction(()=>((window as any).rideReview.audio.context?.state==='running'))
 await page.keyboard.up('i')
 const result=await page.evaluate(()=>{
  const r=(window as any).rideReview
  return [r.view.comfort,r.audio.muted,r.store.p.access.keys.Space,r.store.p.access.size,
   ...['hooves','bells','ambience'].map(k=>r.audio.layers[k].gain.value)]
 })
 expect(result).toEqual([true,false,'KeyE',115,.25,.75,0])
 await page.keyboard.press('p')
 await panel(page,'controls').click()
 await page.locator('#defaultKeys').click()
 await expect(page.locator('#bindSpace')).toHaveText('Space')
 await page.keyboard.press('Escape')
 await expect(page.locator('#settings')).toBeHidden()
})
test('pause across WebGL loss, focus loss and resize releases movement and resumes suspended audio once',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await ready(page)
 await page.keyboard.down('w');await page.keyboard.down('Shift')
 await page.waitForFunction(()=>(window as any).rideReview.h.speed>3)
 await page.evaluate(async()=>{
  const r=(window as any).rideReview
  await r.audio.context.suspend()
  window.dispatchEvent(new Event('blur'))
  r.renderer.forceContextLoss()
 })
 await expect(page.locator('#resume')).toBeDisabled()
 const state=()=>page.evaluate(()=>{
  const {h,store}= (window as any).rideReview
  return [h.tick,h.z,store.p.gold,store.p.revision]
 })
 const frozen=await state()
 await page.setViewportSize({width:800,height:450})
 await page.evaluate(()=>{(window as any).rideReview.renderer.forceContextRestore()})
 await expect(page.locator('#resume')).toBeEnabled()
 await page.evaluate(()=>document.getElementById('resume')!.click())
 await expect(page.locator('#settings')).toBeVisible()
 expect(await state()).toEqual(frozen)
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
 await page.locator('#resume').click()
 await page.waitForFunction(()=>{const r=(window as any).rideReview;return !r.audio.paused&&r.audio.context.state==='running'&&!r.h.sprinting})
 await page.keyboard.up('w');await page.keyboard.up('Shift')
 await expect(page.locator('#speed')).toHaveText('0',{timeout:9000})
 await expect(page.locator('canvas')).toHaveCount(1)
 const view=await page.evaluate(()=>{
  const canvas=document.querySelector('canvas')!
  return {css:[canvas.clientWidth,canvas.clientHeight],width:canvas.width,height:canvas.height,
   aspect:(window as any).rideReview.view.camera.aspect}
 })
 expect(view.css).toEqual([800,450])
 expect(view.aspect).toBeCloseTo(800/450)
 expect([560,600,640,680,720,760,800]).toContain(view.width)
 expect(view.height).toBe(Math.round(view.width*9/16))
 expect((await state())[2]).toBe(frozen[2])
 expect(errors).toEqual([])
})
test('simulated visibility change needs deliberate resume without input catch-up',async({page})=>{
 await ready(page)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.h.speed>2)
 // Playwright emulates focus on all tabs. tools/perf/tabs.mjs checks native events separately.
 const visibility=(hidden:boolean)=>page.evaluate(hidden=>{
  Object.defineProperty(document,'hidden',{configurable:true,value:hidden})
  document.dispatchEvent(new Event('visibilitychange'))
 },hidden)
 await visibility(true)
 await page.waitForTimeout(500)
 await page.keyboard.press('p')
 await expect(page.locator('#settings')).toBeVisible()
 await visibility(false)
 await page.keyboard.up('w')
 await expect(page.locator('#settings')).toBeVisible()
 const sample=()=>page.evaluate(()=>{
  const r=(window as any).rideReview
  return {tick:r.h.tick,audio:r.audio.paused}
 })
 const state=await sample()
 expect(state.audio).toBeTruthy()
 await page.waitForTimeout(250)
 expect(await sample()).toEqual(state)
 await page.locator('#resume').click()
 await expect(page.locator('#settings')).toBeHidden()
 await expect(page.locator('#speed')).toHaveText('0')
})
test('all four WebP failures keep the opening, race and bridge controllable',async({page})=>{
 const files=new Set<string>(),errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*.webp',route=>{
  files.add(route.request().url())
  return route.fulfill({contentType:'image/webp',body:'corrupt image'})
 })
 await ready(page)
 expect(files.size).toBe(4)
 await page.keyboard.down('w')
 await expect(page.locator('#speed')).not.toHaveText('0')
 await page.screenshot({path:root+'fallback.png'})
 await page.keyboard.up('w')
 await page.keyboard.press('g')
 await expect(page.locator('#sprintHud')).toBeVisible()
 await page.keyboard.press('p')
 await page.locator('#free').click()
 await page.keyboard.press('n')
 await expect(page.locator('#notes')).toBeVisible()
 await expect(page.locator('#destination')).toContainText('Bridge')
 expect(errors).toEqual([])
})
test('mirrored touch works at 800×450, releases two fingers on cancel and survives reload',async({browser})=>{
 const p=await browser.newPage({hasTouch:true,viewport:{width:800,height:450}})
 try{
  const tap=(s:string)=>p.locator(s).tap()
  await ready(p);await tap('#pause')
  await panel(p,'controls').tap()
  await p.locator('#mirror').check()
  await p.locator('#touchMode').selectOption('off')
  await expect(p.locator('#touch')).toBeHidden()
  await p.locator('#touchMode').selectOption('on')
  await panel(p,'sound').tap()
  await p.locator('#hudSize').selectOption('115')
  await tap('#resume')
  await p.reload()
  await p.locator('#stick').waitFor()
  await p.screenshot({path:root+'mirror.png'})
  const cd=await p.context().newCDPSession(p)
  const point=async(id:number,name:string,dy=0)=>{
   const b=(await p.locator('#'+name).boundingBox())!
   return {id,x:b.x+b.width/2,y:b.y+b.height/2+dy}
  }
  const stick=await point(1,'stick',-40),sprint=await point(2,'sprint')
  expect(stick.x).toBeGreaterThan(650)
  expect(sprint.x).toBeLessThan(140)
  await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[stick,sprint]})
  await p.waitForFunction(()=>(window as any).rideReview.h.sprinting)
  await cd.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
  await expect(p.locator('#speed')).toHaveText('0',{timeout:9000})
  await tap('#visit');await tap('#callHorse');await tap('#rideNow')
  await tap('#valleyMap');await tap('[data-tour="2"]')
  await tap('#trailExit')
  await tap('#raceEntry');await expect(p.locator('#sprintHud')).toBeVisible();await tap('#pause');await tap('#free')
  await tap('#quest');await tap('#pause');await tap('#quitQuest')
  await expect(p.locator('#raceEntry')).toBeVisible()
 }finally{await p.close()}
})
test('compact and desktop layouts keep menus, controls and destinations accessible at DPR 1',async({page})=>{
 await ready(page)
 const views=[]
 for(const [width,height] of [[800,450],[821,462],[907,510],[1077,606],[1080,607],[1216,684],[1280,720],[1366,768],[1536,864],[1920,1080]]){
  await page.setViewportSize({width,height})
  const hit=async(selector:string)=>page.locator(selector).evaluate(el=>{
   const {x,y,width,height}=el.getBoundingClientRect()
   return width>0&&height>0&&x>=0&&y>=0&&x+width<=innerWidth+1&&y+height<=innerHeight+1&&el.contains(document.elementFromPoint(x+width/2,y+height/2))
  })
  for(const target of ['#visit','#valleyMap','#quest','#raceEntry','#mute','#view','#pause'])
   expect(await hit(target),target+' at '+width).toBeTruthy()
  await page.keyboard.press('p')
  for(const item of ['ride','controls','sound']){
   await panel(page,item).click()
   expect(await hit('#resume'),'resume at '+width).toBeTruthy()
   expect(await page.locator('#settingsBody').evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(2)
  }
  await page.locator('#resume').click()
  await page.keyboard.press('v')
  await expect(page.locator('#atlas')).toBeVisible()
  await page.locator('#fold').click()
  views.push({width,height})
 }
 await writeFile(root+'sizes.json',JSON.stringify(views,null,2))
})
