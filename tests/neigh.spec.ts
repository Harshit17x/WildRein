import {test,expect,type Page} from '@playwright/test'
import {pathToFileURL} from 'node:url'
const root='.cache/qa/'
async function boot(page:Page){
 await page.context().setOffline(true)
 await page.goto(pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+'?review')
 await page.waitForFunction(()=>!!(window as any).rideReview?.frames)
 await page.evaluate(()=>{
  const w=window as any,r=w.rideReview
  w.target=-180
  r.clock.advance=(_:number,step:()=>void)=>{
   if(r.race)while(r.race.tick<w.target)step()
   return 1
  }
  const old=AudioBufferSourceNode.prototype.start
  w.calls=0
  AudioBufferSourceNode.prototype.start=function(...args:Parameters<typeof old>){
   if(this.buffer&&this.buffer.duration>2.2&&this.buffer.duration<2.35)w.calls++
   old.apply(this,args)
  }
 })
}
async function advance(page:Page,t:number){
 await page.evaluate(t=>(window as any).target=t,t)
 await page.waitForFunction(()=>(window as any).rideReview.race.tick===(window as any).target)
}
test('remapped call sounds once, pauses, returns to saddle and resets on a fresh grid',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await boot(page)
 await expect(page.locator('#neigh')).toBeHidden()
 await page.keyboard.press('p')
 await page.locator('[data-page="controlsPage"]').click()
 await page.locator('#bindKeyH').click()
 await page.keyboard.press('j')
 await page.locator('#resume').click()
 await page.keyboard.press('g')
 await expect(page.locator('#neigh kbd')).toHaveText('J')
 await page.keyboard.press('h')
 await advance(page,-99)
 await expect(page.locator('#neigh')).toBeVisible()
 await page.keyboard.down('w')
 await page.keyboard.press('j')
 await advance(page,-90)
 await expect.poll(()=>page.evaluate(()=>(window as any).calls)).toBe(1)
 await expect(page.locator('#soundText')).toContainText('neighs')
 await page.keyboard.press('j')
 await advance(page,-49)
 await expect(page.locator('#neigh')).toBeHidden()
 await page.keyboard.press('p')
 await expect.poll(()=>page.evaluate(()=>!(window as any).rideReview.audio.voice)).toBe(true)
 await page.keyboard.up('w')
 await page.keyboard.press('p')
 await page.keyboard.down('w')
 await advance(page,9)
 await expect(page.locator('#pursuit')).toHaveText('Flying start')
 expect(await page.evaluate(()=>{
  const w=window as any,r=w.rideReview
  return [w.calls,r.h.stamina,r.mare.tack.links[0].grip.visible,r.view.camera.fov,r.h.rear]
 })).toEqual([1,93,true,62,0])
 await page.keyboard.press('j')
 await advance(page,30)
 expect(await page.evaluate(()=>(window as any).calls)).toBe(1)
 await page.keyboard.up('w')
 await page.evaluate(()=>(window as any).target=-180)
 await page.keyboard.press('r')
 await expect(page.locator('#neigh')).toBeVisible()
 await page.keyboard.press('j')
 await advance(page,-136)
 await page.keyboard.press('p')
 await page.locator('#free').click()
 await expect(page.locator('#neigh')).toBeHidden()
 expect(await page.evaluate(()=>{
  const r=(window as any).rideReview
  return [!!r.audio.voice,r.mare.tack.links[0].grip.visible,r.h.rear,r.mare.root.children.filter((m:any)=>m.name.includes('silks')&&m.visible).length]
 })).toEqual([false,true,0,0])
 expect(errors).toEqual([])
})
test('muted mirrored touch and comfort view on all three grids, no action on a tour',async({browser})=>{
 const page=await browser.newPage({hasTouch:true,viewport:{width:800,height:450}})
 try{
  await boot(page)
  await page.locator('#mute').tap()
  await page.locator('#pause').tap()
  await page.locator('#comfort').check()
  await page.locator('[data-page="controlsPage"]').tap()
  await page.locator('#mirror').check()
  await page.locator('#resume').tap()
  for(let id=0;id<3;id++){
   await page.evaluate(()=>(window as any).target=-180)
   await page.locator('#valleyMap').tap()
   await page.locator('[data-race="'+id+'"]').tap()
   await expect(page.locator('#neigh')).toBeVisible()
   if(!id)await page.screenshot({path:root+'touch.jpg'})
   await page.locator('#neigh').tap()
   await advance(page,-132)
   expect(await page.evaluate(()=>{
    const w=window as any,r=w.rideReview
    return [w.calls,r.view.comfort,r.mare.tack.links[0].grip.visible,r.h.rear>.4,Math.hypot(r.view.camera.position.x-r.h.x,r.view.camera.position.z-r.h.z)>4]
   })).toEqual([0,true,false,true,true])
   await page.screenshot({path:root+'comfort'+id+'.jpg'})
   await advance(page,1)
   await page.locator('#pause').tap()
   await page.locator('#free').tap()
  }
  await page.locator('#valleyMap').tap()
  await page.locator('[data-tour="0"]').tap()
  await expect(page.locator('#sprintHud')).toBeVisible()
  await expect(page.locator('#neigh')).toBeHidden()
 }finally{await page.close()}
})
