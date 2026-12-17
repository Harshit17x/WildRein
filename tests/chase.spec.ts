import {test,expect,type Page} from '@playwright/test'
import {pathToFileURL} from 'node:url'

const root='.cache/qa/'
const snapshot=(page:Page,id:string)=>page.screenshot({path:root+id+'.jpg',quality:91})
async function open(page:Page){
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await page.context().setOffline(true)
 await page.goto(pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+'?review')
 await page.waitForFunction(()=>(window as any).rideReview?.frames>3)
 return errors
}
async function state(page:Page){
 return page.evaluate(()=>{
  const r=(window as any).rideReview,root=r.mare.root
  return [r.view.mode,root.getObjectByName('You • silks')?.visible??false,
    r.mare.tack.links[0].grip.visible,root.getObjectByName('Gallop trails')?.visible??false]
 })
}
test('chase is opt-in, supports orbit, recenter and reload, reuses one rider',async({page})=>{
 const errors=await open(page)
 expect(await state(page)).toEqual([0,false,true,false])
 await page.keyboard.press('c')
 await expect.poll(()=>state(page)).toEqual([2,true,false,false])
 await snapshot(page,'ready')
 await page.mouse.move(685,317);await page.mouse.down()
 await page.mouse.move(400,345,{steps:4});await page.mouse.up()
 await page.waitForFunction(()=>Math.abs((window as any).rideReview.view.yaw)>1.21)
 await snapshot(page,'orbit')
 await page.keyboard.press('x')
 await page.waitForFunction(()=>Math.abs((window as any).rideReview.view.yaw)<.01)
 await page.reload()
 await page.waitForFunction(()=>(window as any).rideReview?.frames>3)
 expect(await state(page)).toEqual([2,true,false,false])
 await page.keyboard.press('c')
 await expect.poll(()=>state(page)).toEqual([1,false,true,false])
 await page.keyboard.press('c')
 await expect.poll(()=>state(page)).toEqual([0,false,true,false])
 await page.keyboard.press('p')
 await page.locator('#cameraMode').selectOption('2')
 await page.locator('#resume').click()
 await expect.poll(()=>state(page)).toEqual([2,true,false,false])
 for(let i=0;i<9;i++)await page.keyboard.press('c')
 await expect.poll(()=>state(page)).toEqual([2,true,false,false])
 expect(await page.evaluate(()=>(window as any).rideReview.mare.root.children.filter((n:any)=>n.name==='You • silks').length)).toBe(1)
 await page.keyboard.down('w');await page.keyboard.down('Shift')
 await page.waitForFunction(()=>(window as any).rideReview.h.speed>11)
 await snapshot(page,'valley')
 await page.keyboard.press('Space')
 await page.waitForFunction(()=>!(window as any).rideReview.h.grounded)
 await page.waitForFunction(()=>(window as any).rideReview.h.grounded)
 expect(errors).toEqual([])
})

test('chase handles a whinny, high speed, rails, overhead flags and recovery',async({page})=>{
 const errors=await open(page)
 await page.keyboard.press('c')
 await page.evaluate(()=>{
  const w=window as any,r=w.rideReview
  w.target=-180
  r.clock.advance=(_:number,step:()=>void)=>{
   if(r.race)for(let i=0;i<12&&r.race.tick<w.target&&!r.race.result;i++)step()
   return 1
  }
 })
 await page.keyboard.press('g')
 await page.waitForFunction(()=>(window as any).rideReview.race)
 async function advance(t:number){
  await page.evaluate(t=>(window as any).target=t,t)
  await page.waitForFunction(()=>(window as any).rideReview.race.tick===(window as any).target)
 }
 await advance(-99)
 await page.keyboard.press('h')
 await advance(-57)
 expect(await page.evaluate(()=>(window as any).rideReview.h.rear)).toBeGreaterThan(0)
 await snapshot(page,'rear')
 await page.keyboard.down('w')
 await advance(1)
 expect(await state(page)).toEqual([2,true,false,false])
 await page.keyboard.down('Shift')
 await advance(295)
 await snapshot(page,'pack')
 expect(await state(page)).toEqual([2,true,false,true])
 await page.evaluate(()=>{
  const w=window as any,r=w.rideReview,step=r.race.step.bind(r.race)
  w.stopAt=102
  r.race.step=(cmd:any)=>{step(cmd);if(r.race.player.s>=w.stopAt)w.target=r.race.tick}
  w.target=1200
 })
 await page.waitForFunction(()=>(window as any).rideReview.race.player.s>=102)
 await page.keyboard.press('Space')
 await page.evaluate(()=>{const w=window as any;w.stopAt=108;w.target=1200})
 await page.waitForFunction(()=>(window as any).rideReview.race.player.s>=108)
 await snapshot(page,'jump')
 expect(await page.evaluate(()=>(window as any).rideReview.h.grounded)).toBe(false)
 await page.keyboard.up('Shift')
 await page.evaluate(()=>{const w=window as any;w.stopAt=260;w.target=2200})
 await page.waitForFunction(()=>(window as any).rideReview.race.player.s>=260)
 await page.keyboard.down('e')
 await page.evaluate(()=>{const w=window as any;w.stopAt=270;w.target=2200})
 await page.waitForFunction(()=>(window as any).rideReview.race.player.s>=270)
 await snapshot(page,'duck')
 expect(await page.evaluate(()=>{
  const r=(window as any).rideReview
  return [r.race.player.clears,r.view.camera.position.y-r.h.y<2,r.h.duck>.7]
 })).toEqual([2,true,true])
 await page.keyboard.up('e');await page.keyboard.up('w')
 await page.evaluate(()=>{const w=window as any;w.stopAt=9999;w.target=3000})
 await page.waitForFunction(()=>(window as any).rideReview.group.crew.some((row:any)=>row.material.opacity<1))
 await page.keyboard.press('p')
 await page.locator('#comfort').check()
 await page.locator('#recover').click()
 await expect.poll(()=>state(page)).toEqual([2,true,false,false])
 await page.keyboard.press('p');await page.locator('#free').click()
 await expect.poll(()=>state(page)).toEqual([2,true,false,false])
 expect(errors).toEqual([])
})

test('touch camera works in all three grids and on tour with safe graphics',async({browser})=>{
 const page=await browser.newPage({hasTouch:true,viewport:{width:821,height:462}})
 try{
  const errors=await open(page)
  await page.locator('#view').tap()
  await expect.poll(()=>state(page)).toEqual([2,true,false,false])
  await page.locator('#pause').tap()
  await page.locator('#quality').selectOption('safe')
  await page.locator('#resume').tap()
  for(const key of ['race="0"','race="1"','race="2"','tour="0"']){
   await page.locator('#valleyMap').tap()
   await page.locator('[data-'+key+']').tap()
   await expect(page.locator('#sprintHud')).toBeVisible()
   await expect.poll(()=>state(page)).toEqual([2,true,false,false])
   if(key.startsWith('tour'))await snapshot(page,'tour')
   if(key==='race="1"')await snapshot(page,'mobile')
   await page.locator('#view').tap()
   await expect.poll(()=>state(page)).toEqual([1,false,true,false])
   await page.locator('#view').tap();await page.locator('#view').tap()
   await page.locator('#pause').tap();await page.locator('#free').tap()
  }
  expect(errors).toEqual([])
 }finally{await page.close()}
})
