import {test,expect} from '@playwright/test'

for(const touch of [false,true])test('Split Rail recovery at compact size, touch '+touch,async({browser})=>{
 const page=await browser.newPage({hasTouch:touch,viewport:touch?{width:800,height:450}:{width:821,height:462}})
 try{
  await page.goto('./?review')
  await page.waitForFunction(()=>!!(window as any).rideReview?.frames)
  await page.evaluate(()=>{
   const w=window as any,r=w.rideReview
   r.clock.advance=(_:number,step:()=>void)=>{
    for(let i=0;i<14&&!r.trail.stopped&&r.trail.next<2;i++)step()
    return 1
   }
  })
  const cd=await page.context().newCDPSession(page)
  const press=async()=>{
   const b=(await page.locator('#stick').boundingBox())!
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2-40}]})
  }
  const release=()=>cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  if(touch)await press()
  else await page.keyboard.down('w')
  for(const attempt of [1,2]){
   await page.waitForFunction(n=>(window as any).rideReview.trail.railStops===n,attempt)
   if(touch)await release()
   await expect(page.locator('#rejoin')).toContainText('Retry jump')
   for(const id of ['distance','quest','raceEntry','valleyMap','visit'])await expect(page.locator('#'+id)).toBeHidden()
   const retry=page.locator(attempt===1?'#rejoin':'#steady')
   await expect(retry).toBeVisible()
   if(attempt===2){
    await page.screenshot({path:'review/P09.2/rail-'+(touch?'touch':'keyboard')+'.jpg',quality:90})
    expect(await page.evaluate(()=>{const t=(window as any).rideReview.trail;return [t.clean,t.next]})).toEqual([0,1])
   }
   if(touch){await retry.tap();await press()}
   else await retry.click()
  }
  await page.waitForFunction(()=>(window as any).rideReview.trail.guided&&(window as any).rideReview.h.speed>5)
  await page.evaluate(()=>{
   const w=window as any,r=w.rideReview
   let action=false
   window.addEventListener('keydown',()=>action=true,{once:true})
   document.getElementById('jump')!.addEventListener('pointerdown',()=>action=true,{once:true})
   r.clock.advance=(_:number,step:()=>void)=>{
    if(r.trail.next===1&&(r.h.z> -175||action))step()
    return 1
   }
  })
  await expect(page.locator('#toast')).toContainText('Jump now')
  if(touch){await release();await page.locator('#jump').tap()}
  else await page.keyboard.press('Space')
  await page.waitForFunction(()=>(window as any).rideReview.trail.next===2)
  expect(await page.evaluate(()=>(window as any).rideReview.trail.railStops)).toBe(0)
 }finally{await page.close()}
})
