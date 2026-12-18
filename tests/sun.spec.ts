import {test,expect,type Page} from '@playwright/test'
import {pathToFileURL} from 'node:url'
const url=pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+'?review'
const click=(p:Page,id:string)=>p.locator('#'+id).click({timeout:13000})
const photo=(p:Page,id:string)=>p.screenshot({path:'.cache/qa/sun-'+id+'.jpg',quality:92})
async function start(p:Page,normal=false){
 await p.goto(url)
 await p.waitForFunction(()=>(window as any).rideReview?.frames>2)
 if(!normal)await p.evaluate(()=>{
  const game=(window as any).rideReview
  const clock=game.clock.advance.bind(game.clock)
  game.clock.advance=(dt:number,step:()=>void)=>{
   if(!game.sun)return clock(dt,step)
   const n=game.sun.hold?5:30
   for(let i=0;i<n;i++)step()
   return 1
  }
 })
 await click(p,'valleyMap');await click(p,'sunTravel')
 await expect(p.locator('#game')).toHaveClass(/sunland/)
}
async function ride(p:Page,i:number,timeout=35000){
 await p.keyboard.down('w')
 try{
  await p.waitForFunction(i=>{
   const w=(window as any).rideReview.sun
   return w.book.step===i&&(i===4?w.meeting:w.ready)
  },i,{timeout})
 }catch(e){
  console.log(await p.evaluate(()=>{
   const {sun:w,h}=(window as any).rideReview
   return [h.x,h.z,h.yaw,h.speed,w.book,w.hold,w.friend,w.hint(h)]
  }))
  throw e
 }finally{await p.keyboard.up('w')}
}
test('sun · road, letter, storm recovery, supper and partner',async({page})=>{
 test.setTimeout(190000)
 const errors:string[]=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await page.context().setOffline(true)
 await start(page)
 await photo(page,'start')
 await ride(page,0);await photo(page,'clock')
 await page.keyboard.press('h')
 await page.waitForFunction(()=>(window as any).rideReview.sun.book.step===1)
 await click(page,'valleyMap');await photo(page,'map')
 await page.locator('#sunStops button').first().click()
 await ride(page,1);await photo(page,'oasis')
 expect(await page.evaluate(()=>(window as any).rideReview.sun.book.letters)).toBe(1)
 await click(page,'sunCall')
 await page.waitForFunction(()=>(window as any).rideReview.sun.book.step===2)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.h.z< -490)
 await photo(page,'storm')
 await page.keyboard.up('w')
 await start(page)
 await ride(page,2);await click(page,'sunCall')
 await ride(page,3);await photo(page,'stallion');await click(page,'sunCall')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.h.z< -930)
 await photo(page,'home')
 await ride(page,4);await photo(page,'table')
 await click(page,'sunNell');await click(page,'valleyMap')
 await expect(page.locator('#sunLetter')).toContainText('big spoon')
 await photo(page,'supper')
 await click(page,'sunBack')
 await start(page)
 expect(await page.evaluate(()=>(window as any).rideReview.sun.book.partner)).toBe(0)
 await click(page,'valleyMap');await click(page,'sunBack')
 await click(page,'valleyMap');await click(page,'coastTravel')
 await click(page,'valleyMap');await click(page,'fortTrip')
 await expect(page.locator('#distance')).toHaveText('')
 await photo(page,'fort')
 await page.keyboard.press('e')
 await click(page,'dialFeather')
 await expect(page.locator('#shipsPapers')).toContainText('clicks back')
 await click(page,'dialWing')
 await expect(page.locator('#shipsPapers')).toContainText('snow flower')
 await click(page,'foldSea')
 await page.keyboard.press('c')
 await photo(page,'cloth')
 await click(page,'valleyMap');await click(page,'backValley')
 await start(page)
 expect(await page.evaluate(()=>(window as any).rideReview.sun.book.wear)).toBe(true)
 await click(page,'valleyMap');await click(page,'sunDuet')
 await page.keyboard.down('w')
 for(let n=0;n<3;n++){
  await page.waitForFunction(n=>{
   const w=(window as any).rideReview.sun
   return w.askingNow&&w.next===n
  },n)
  await page.keyboard.press('h')
 }
 await page.waitForFunction(()=>(window as any).rideReview.sun.replay===false)
 await page.keyboard.up('w')
 expect(await page.evaluate(()=>(window as any).rideReview.sun.book.duet)).toBe(3)
 expect(errors).toEqual([])
})
test('normal speed · uninterrupted desert and returning rider ending',async({page})=>{
 test.setTimeout(520000)
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.context().setOffline(true)
 await start(page,true)
 for(let i=0;i<=4;i++){
  await page.keyboard.down('w')
  const s=[55,180,567,758,945][i]
  await page.waitForFunction(s=>(window as any).rideReview.h.z< -s,s,{timeout:110000})
  await photo(page,'ride'+i)
  await ride(page,i,115000)
  if(i<4){
   await page.waitForFunction(()=>(window as any).rideReview.sun.ready)
   await page.keyboard.press('h')
   await page.waitForFunction(i=>(window as any).rideReview.sun.book.step===i+1,i)
  }
 }
 await click(page,'sunRider')
 await page.waitForFunction(()=>(window as any).rideReview.sun.supper>180)
 await photo(page,'night')
 await click(page,'valleyMap')
 await expect(page.locator('#sunLetter')).toContainText('thank-you')
 expect(errors).toEqual([])
})
test('touch · miss, wait, tap and return with all three letters',async({browser})=>{
 test.setTimeout(200000)
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 try{
  await page.context().setOffline(true)
  await start(page)
  await page.keyboard.down('w')
  await page.waitForFunction(()=>(window as any).rideReview.sun.hold>=290)
  await page.keyboard.up('w')
  await page.locator('#sunCall').waitFor()
  await photo(page,'touch')
  const gap=await page.evaluate(()=>{
   const box=(id:string)=>document.getElementById(id)!.getBoundingClientRect()
   return Math.min(box('sunAct').top-box('valleyMap').bottom,box('sprint').top-box('sunAct').bottom)
  })
  expect(gap).toBeGreaterThan(0)
  for(let i=0;i<3;i++){
   await page.locator('#sunCall').tap()
   await page.waitForFunction(i=>(window as any).rideReview.sun.book.step===i+1,i)
   await page.locator('#valleyMap').tap()
   await page.locator('#sunStops button').nth(i).tap()
   await ride(page,i+1)
  }
  expect(await page.evaluate(()=>(window as any).rideReview.sun.book.letters)).toBe(7)
  await page.locator('#sunCall').tap()
  await ride(page,4)
  await photo(page,'touch-end')
  await page.locator('#sunRider').tap()
  await page.locator('#valleyMap').tap()
  await page.locator('#sunBack').tap()
  await expect(page.locator('#game')).not.toHaveClass(/sunland/)
  expect(errors).toEqual([])
 }finally{await page.close()}
})
