import {test,expect} from '@playwright/test'
import {pathToFileURL} from 'node:url'
const url=pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+'?review'
test('Three Silks · three real races, reload, named horse, letter, return to Saltwind',async({page})=>{
 test.setTimeout(260000)
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 const photo=(label:string)=>page.screenshot({path:'.cache/qa/cup-'+label+'.jpg',quality:92})
 const click=async(id:string)=>page.locator('#'+id).click()
 const ready=async()=>{
  await page.waitForFunction(()=>(window as any).rideReview?.frames>2)
  // Only change the number of simulation steps between renders.
  await page.evaluate(()=>{
   const r=(window as any).rideReview,advance=r.clock.advance.bind(r.clock)
   r.clock.advance=(dt:number,step:()=>void)=>{
    if(!r.race&&!r.jungle)return advance(dt,step)
    const steps=r.race?(r.h.speed>0?120:4):10
    for(let i=0;i<steps;i++){
     if(r.jungle?.wren.reunion===500&&!r.release)return 1
     step()
    }
    return 1
   }
  })
 }
 await page.context().setOffline(true)
 await page.goto(url);await ready()
 await page.evaluate(()=>{
  const r=(window as any).rideReview
  r.store.change((p:any)=>{
   p.names[0]='Biscuit'
   p.saddle={post:3,partner:0}
   p.coast={marks:3,high:true,post:0,lit:0}
   p.delivery={partner:0,won:false,waited:true,splits:[100,200,300],lens:0}
  })
 })
 await click('valleyMap');await click('cupLink')
 await page.locator('[data-rival="3"]').click()
 await expect(page.locator('#cupSpeaker')).toContainText('Fable')
 await page.locator('[data-rival="1"]').click()
 await expect(page.locator('#cupNote')).toContainText('Biscuit')
 await photo('desk')
 for(let i=0;i<3;i++){
  await click('cupStart')
  await page.waitForFunction(()=>(window as any).rideReview.race?.cupRival===1)
  await page.keyboard.down('w')
  await expect(page.locator('#podium')).toBeVisible({timeout:68000})
  await page.keyboard.up('w')
  await expect(page.locator('#nextTag')).toContainText('Three Silks')
  expect(await page.evaluate(()=>(window as any).rideReview.store.p.cup.heats.length)).toBe(i+1)
  if(!i){
   await page.reload();await ready()
   await click('valleyMap')
   await expect(page.locator('#cupLink')).toContainText('Millwheel')
   await click('cupLink')
  }else await click('continueRace')
 }
 await expect(page.locator('#cupVisit')).toBeVisible()
 await page.locator('[data-silk="1"]').click()
 await photo('finish')
 await click('cupVisit')
 await expect(page.locator('#game')).toHaveClass(/jungle/,{timeout:25000})
 await expect(page.locator('#toast')).toContainText('gate',{timeout:25000})
 await click('echoCall')
 await page.waitForFunction(()=>(window as any).rideReview.jungle.wren.reunion===500)
 await photo('nell')
 await page.evaluate(()=>{(window as any).rideReview.release=true})
 await page.waitForFunction(()=>(window as any).rideReview.jungle.wren.reunion===900)
 await expect(page.locator('#toast')).toContainText('Hollowwood')
 await page.reload();await ready()
 const c=await page.evaluate(()=>(window as any).rideReview.store.p.cup)
 expect([c.runs,c.first,c.wear,c.returnHorse]).toEqual([1,0,1,0])
 // Start at the return checkpoint and ride the last two legs on the actual trail.
 await page.evaluate(()=>{
  const r=(window as any).rideReview
  r.trail.next=4
  Object.assign(r.h,r.trail.recover())
  r.view.reset()
 })
 await page.waitForFunction(()=>(window as any).rideReview.pair.id===1)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.h.z>-74)
 await photo('bridge')
 await expect(page.locator('#home')).toBeVisible({timeout:40000})
 await page.keyboard.up('w')
 await expect(page.locator('#homeNext')).toContainText('Sorrel')
 expect(await page.evaluate(()=>(window as any).rideReview.store.p.cup.homes)).toBe(1)
 await click('homeMap');await click('cupLink')
 await expect(page.locator('#cupLetter')).toContainText('Hollowwood')
 await page.setViewportSize({width:390,height:780})
 await photo('phone')
 await click('cupStart')
 await page.locator('[data-rival="2"]').click()
 await click('cupStart')
 await page.waitForFunction(()=>(window as any).rideReview.race?.cupRival===2)
 expect(await page.evaluate(()=>(window as any).rideReview.store.p.cup.returnHorse)).toBe(0)
 expect(errors).toEqual([])
})
