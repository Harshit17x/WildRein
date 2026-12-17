import {test,expect} from '@playwright/test'
import {pathToFileURL} from 'node:url'
const url=pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+'?review'
test('Race the lamp on both shores, listen, resume, call back and return a loan',async({page})=>{
 test.setTimeout(190000)
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 const click=(id:string)=>page.locator('#'+id).click()
 const photo=(name:string)=>page.screenshot({path:'.cache/qa/watch-'+name+'.jpg',quality:90})
 await page.context().setOffline(true)
 await page.goto(url)
 await page.waitForFunction(()=>(window as any).rideReview?.frames>3)
 await page.keyboard.press('v')
 await click('coastTravel')
 await page.evaluate(()=>{
  const r=(window as any).rideReview,real=r.clock.advance.bind(r.clock)
  r.clock.advance=(dt:number,step:()=>void)=>{
   const w=r.coast?.watch
   if(!w)return real(dt,step)
   if(!r.until)return 1
   for(let i=0;i<65;i++){
    step()
    if(w.result||w.next>=r.until){r.until=0;break}
   }
   return 1
  }
 })
 const advance=async(n:number,sprint=false)=>{
  await page.keyboard.down('w')
  if(sprint)await page.keyboard.down('Shift')
  await page.evaluate(n=>{(window as any).rideReview.until=n},n)
  await page.waitForFunction(()=>!(window as any).rideReview.until,undefined,{timeout:30000})
  await page.keyboard.up('Shift');await page.keyboard.up('w')
 }
 const state=()=>page.evaluate(()=>{
  const r=(window as any).rideReview
  return {mount:r.store.p.mount,owned:r.store.p.owned,breed:r.h.breed,high:r.coast.ground.high,book:r.store.p.coast}
 })
 await page.keyboard.press('v')
 await photo('menu')
 await click('beachRun')
 await advance(2,true)
 await photo('sand')
 await advance(3,true)
 await page.keyboard.press('v')
 await expect(page.locator('#waterline')).toContainText('Locked')
 await click('foldSea')
 await advance(10,true)
 await expect(page.locator('#toast')).toContainText('Beat the light')
 const record=(await state()).book.beach
 await click('bayAction');await click('endWatch')
 await page.keyboard.press('v');await click('ridgeRun')
 expect((await state()).high).toBe(true)
 await advance(4)
 await photo('ridge')
 await advance(10)
 await expect(page.locator('#toast')).toContainText('light came first')
 await click('bayAction');await click('endWatch')
 expect((await state()).book.beach).toBe(record)
 await page.keyboard.press('v')
 await click('bellTrail')
 await advance(1)
 await photo('bell')
 expect((await state()).breed).toBe(3)
 await advance(2)
 await page.keyboard.press('v')
 await click('endWatch')
 expect((await state()).book.bells).toBe(2)
 expect((await state()).breed).toBe(0)
 await page.keyboard.press('v');await click('bellTrail')
 await advance(3)
 await photo('arch')
 await advance(5)
 await photo('cove')
 await click('bayAction')
 await expect(page.locator('#toast')).toContainText('Two calls')
 await click('bayAction')
 await expect(page.locator('#shipsPapers')).toContainText('twice')
 await click('endWatch')
 const final=await state()
 expect(final).toMatchObject({mount:0,owned:[0],breed:0,high:false,book:{marks:0,post:0,heard:true,bells:5}})
 expect(final.book.ridge).toBeGreaterThan(record)
 expect(errors).toEqual([])
})

test('Touch · join at high water, guide with the stick and end the loan',async({browser})=>{
 test.setTimeout(95000)
 const page=await browser.newPage({hasTouch:true,viewport:{width:844,height:390},reducedMotion:'reduce'})
 try{
  const tap=(id:string)=>page.locator('#'+id).tap()
  await page.context().setOffline(true)
  await page.goto(url)
  await tap('valleyMap');await tap('coastTravel')
  await tap('valleyMap');await tap('bellTrail')
  await expect(page.locator('#watchHud')).toContainText('Tidewalker')
  await page.evaluate(()=>{
   const r=(window as any).rideReview,real=r.clock.advance.bind(r.clock)
   r.clock.advance=(dt:number,step:()=>void)=>{
    if(!r.coast?.watch||r.coast.watch.next)return real(dt,step)
    for(let n=0;n<16;n++)step()
    return 1
   }
  })
  const stick=(await page.locator('#stick').boundingBox())!
  const touch=await page.context().newCDPSession(page)
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:stick.x+stick.width/2,y:stick.y+4}]})
  await expect(page.locator('#watchHud')).toContainText('1 / 4',{timeout:26000})
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await page.screenshot({path:'.cache/qa/watch-touch.jpg'})
  await tap('valleyMap');await tap('endWatch')
  await expect(page.locator('#watchHud')).toBeHidden()
  await tap('valleyMap')
  await expect(page.locator('#bellTrail')).toContainText('Resume')
  await tap('ridgeRun')
  await expect(page.locator('#watchHud')).toContainText('0 / 9')
  await tap('valleyMap');await tap('backValley')
  await expect(page.locator('#watchHud')).toBeHidden()
 }finally{await page.close()}
})
