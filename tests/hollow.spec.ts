import {test,expect,type Page} from '@playwright/test'
import {pathToFileURL} from 'node:url'
const url=pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+'?review'
const photo=(page:Page,name:string)=>page.screenshot({path:'.cache/qa/wood-'+name+'.jpg',quality:92})
const click=(page:Page,id:string)=>page.locator('#'+id).click({timeout:18000})
async function ready(page:Page){
 await page.waitForFunction(()=>(window as any).rideReview?.frames>2)
 await page.evaluate(()=>{
  const r=(window as any).rideReview
  const orig=r.clock.advance.bind(r.clock)
  r.clock.advance=(dt:number,step:()=>void)=>{
   if(!r.wood)return orig(dt,step)
   const w=r.wood
   const n=w.ready&&!w.choice||w.canCall?3:w.age>=0?10:53
   for(let i=0;i<n;i++)step()
   return 1
  }
 })
 await click(page,'valleyMap')
 await click(page,'woodTravel')
 await expect(page.locator('#game')).toHaveClass(/hollow/,{timeout:30000})
}
test('the reflected post road, keepsake, reload, abbey, letter and return',async({page})=>{
 test.setTimeout(260000)
 const errors:string[]=[]
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 page.on('console',e=>{if(e.type()==='error'){console.log(e.text().slice(0,400));errors.push(e.text())}})
 await page.context().setOffline(true)
 await page.goto(url);await ready(page)
 await photo(page,'gate')
 const ride=async(i:number)=>{
  await page.keyboard.down('w')
  await page.waitForFunction(i=>{
   const w=(window as any).rideReview?.wood
   return i===3?w.canCall:w.ready&&w.fork===i&&!w.choice
  },i,{timeout:52000})
  await page.keyboard.up('w')
 }
 await ride(0)
 await page.waitForFunction(()=>(window as any).rideReview.wood.hold>=142)
 await expect(page.locator('#toast')).toContainText('left')
 await photo(page,'mirror')
 await click(page,'eastPath')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.wood.missed)
 await page.keyboard.up('w')
 await click(page,'valleyMap')
 await expect(page.locator('#woodFinds')).toContainText('spoons')
 await page.locator('#woodStops button').first().click()
 await ride(0);await click(page,'westPath')
 await ride(1)
 await page.reload();await ready(page)
 await ride(1)
 await expect(page.locator('#toast')).toContainText('right')
 await click(page,'eastPath')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.h.z< -475)
 await photo(page,'flood')
 await ride(2)
 await click(page,'valleyMap');await photo(page,'map')
 await click(page,'woodFold');await click(page,'westPath')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.h.z< -770)
 await photo(page,'foxfire')
 await ride(3)
 await photo(page,'abbey')
 await page.keyboard.press('h')
 await page.waitForFunction(()=>(window as any).rideReview.wood.age>330)
 await photo(page,'answer')
 await click(page,'valleyMap')
 await expect(page.locator('#woodPage')).toContainText('Morrow')
 await click(page,'woodCoat')
 await click(page,'valleyMap');await click(page,'woodBack')
 await expect(page.locator('#game')).not.toHaveClass(/hollow/)
 await page.reload();await ready(page)
 expect(await page.evaluate(()=>{
  const r=(window as any).rideReview
  return [r.wood.done,r.wood.book.coat,r.wood.book.partner,r.store.p.mount,r.wood.book.keeps]
 })).toEqual([true,true,0,0,1])
 await click(page,'valleyMap');await click(page,'woodRace')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.h.z< -190)
 await photo(page,'pursuit')
 await page.waitForFunction(()=>(window as any).rideReview.wood.run.result.length>0,null,{timeout:60000})
 await page.keyboard.up('w')
 expect(await page.evaluate(()=>{
  const r=(window as any).rideReview.wood
  return [r.run.gates,r.run.faults,r.book.best===r.run.score]
 })).toEqual([3,3,true])
 await click(page,'valleyMap');await click(page,'woodBack')
 await click(page,'jungleRide')
 await page.waitForFunction(()=>(window as any).rideReview.jungle?.procession)
 await photo(page,'bridge')
 expect(errors).toEqual([])
})
test('short touch screen · choose an arch, recover, switch to free riding and exit',async({browser})=>{
 test.setTimeout(105000)
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 try{
  await page.context().setOffline(true);await page.goto(url);await ready(page)
  await page.keyboard.down('w')
  await expect(page.locator('#westPath')).toBeVisible({timeout:20000})
  await page.keyboard.up('w')
  const bounds=await page.evaluate(()=>{
   const box=(id:string)=>document.getElementById(id)!.getBoundingClientRect()
   return [box('woodChoice').top-box('valleyMap').bottom,box('sprint').top-box('woodChoice').bottom]
  })
  expect(Math.min(...bounds)).toBeGreaterThan(0)
  await photo(page,'touch')
  await page.locator('#westPath').tap()
  expect(await page.evaluate(()=>(window as any).rideReview.wood.choice)).toBe(-1)
  await page.keyboard.press('t')
  await page.locator('#valleyMap').tap()
  await page.locator('#woodGuide').tap()
  expect(await page.evaluate(()=>(window as any).rideReview.wood.free)).toBe(true)
  await page.locator('#valleyMap').tap()
  await page.locator('#woodBack').tap()
  await expect(page.locator('#game')).not.toHaveClass(/hollow/)
  expect(errors).toEqual([])
 }finally{await page.close()}
})
test('normal speed · ride the full lantern road without clock overrides',async({page})=>{
 test.setTimeout(290000)
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.context().setOffline(true)
 await page.goto(url)
 await page.waitForFunction(()=>(window as any).rideReview?.frames>2)
 await click(page,'valleyMap')
 await click(page,'woodTravel')
 await expect(page.locator('#game')).toHaveClass(/hollow/,{timeout:30000})
 await page.keyboard.down('w')
 for(const [i,arch] of ['westPath','eastPath','westPath'].entries()){
  await page.waitForFunction(i=>{
   const w=(window as any).rideReview.wood
   return w.ready&&w.fork===i&&!w.choice&&w.hold>128
  },i,{timeout:80000})
  await page.keyboard.up('w')
  if(!i)await photo(page,'water')
  await click(page,arch)
  await page.keyboard.down('w')
  await page.waitForFunction(s=>(window as any).rideReview.h.z< -s,[145,484,766][i],{timeout:45000})
  await photo(page,['yew','choir','lanterns'][i])
 }
 await page.waitForFunction(()=>(window as any).rideReview.wood.canCall,null,{timeout:65000})
 await page.keyboard.up('w')
 await photo(page,'window')
 expect(errors).toEqual([])
})
