import {expect,test} from '@playwright/test'
test('first jump and duck using only the touch controls, with audio muted',async({browser})=>{
 const page=await browser.newPage({hasTouch:true,viewport:{width:821,height:462}})
 try{
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('./?review')
  await page.locator('canvas[aria-label]').waitFor()
  await page.locator('#mute').tap()
  const c=await page.context().newCDPSession(page)
  async function point(id:string,finger:number,dy=0){
   const r=(await page.locator(id).boundingBox())!
   return {id:finger,x:r.x+r.width*.5,y:r.y+r.height*.5+dy}
  }
  const left=await point('#stick',1,-40)
  const touch=(type:'touchStart'|'touchEnd'|'touchCancel',...touchPoints:typeof left[])=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
  await touch('touchStart',left)
  for(const [button,caption,landmark] of [['jump','Jump now','pool'],['duck','Duck now','oak']]){
   const right=await point('#'+button,2)
   await page.waitForFunction(text=>document.querySelector('#toast')!.textContent!.includes(text),caption,{timeout:16000})
   await touch('touchStart',left,right)
   await touch('touchEnd',right)
   await page.waitForFunction(id=>(window as any).rideReview.record.some((e:any)=>e.type==='clear'&&e.foot===id),landmark,{timeout:3000})
  }
  await page.screenshot({path:'review/P07.1/touch.png'})
  await touch('touchCancel')
  expect(await page.evaluate(()=>(window as any).rideReview.trail.clean)).toBe(2)
  expect(errors).toEqual([])
 }finally{await page.close()}
})
test('drag to look leaves the pointer free and X recenters it',async({page})=>{
 await page.goto('./?review')
 await page.locator('canvas[aria-label]').waitFor()
 await page.mouse.move(400,300)
 await page.mouse.down()
 await page.mouse.move(570,240,{steps:5})
 await page.mouse.up()
 await expect.poll(()=>page.evaluate(()=>(window as any).rideReview.view.yaw)).toBeGreaterThan(.6)
 expect(await page.evaluate(()=>!!document.pointerLockElement)).toBe(false)
 await page.keyboard.press('x')
 await expect.poll(()=>page.evaluate(()=>(window as any).rideReview.view.yaw)).toBeLessThan(.01)
})
