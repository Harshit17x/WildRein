import {test,expect} from '@playwright/test'

test('the rein preview moves, respects reduced motion and only equips applied clothes',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await page.goto('./?review')
 await page.waitForFunction(()=>(window as any).rideReview?.frames>4)
 await page.evaluate(()=>(window as any).rideReview.store.change((p:any)=>{p.gold=200;p.xp=160}))
 const kit=()=>page.evaluate(()=>(window as any).rideReview.mare.tack.links.map((link:any)=>{
  const glove=link.grip.children[0].geometry
  return [glove.uuid,glove.attributes.color.getX(1),link.g.attributes.color.getX(1)]
 }))
 const initial=await kit()
 const open=async()=>{
  await page.keyboard.press('b')
  await page.locator('[data-tab="1"]').click()
 }
 const preview=page.locator('#cuffs')
 const pixelData=()=>preview.evaluate((el:HTMLCanvasElement)=>el.toDataURL())
 await open()
 await expect(preview).toBeVisible()
 await page.waitForFunction(()=>document.querySelector<HTMLCanvasElement>('#cuffs')?.getContext('2d')?.getImageData(260,105,1,1).data[3]===255)
 const first=await pixelData()
 await expect.poll(async()=>await pixelData()!==first).toBe(true)
 await page.locator('[data-suit="1"]').click()
 await page.keyboard.press('Escape')
 await expect(preview).toHaveCount(0)
 expect(await kit()).toEqual(initial)
 await page.emulateMedia({reducedMotion:'reduce'})
 await open()
 await page.locator('[data-suit="2"]').click()
 await page.locator('[data-dye="2"]').click()
 await page.waitForFunction(()=>document.querySelector<HTMLCanvasElement>('#cuffs')?.getContext('2d')?.getImageData(260,105,1,1).data[3]===255)
 const still=await pixelData()
 await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 expect(await pixelData()===still).toBe(true)
 await page.locator('#tailor').click()
 await page.locator('#rideNow').click()
 await expect.poll(async()=>{const after=await kit()
  return after.every(([id,glove,rein]:[string,number,number],i:number)=>
   id===initial[i][0]&&glove!==initial[i][1]&&rein!==initial[i][2])
 }).toBe(true)
 expect(errors).toEqual([])
})
