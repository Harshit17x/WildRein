import {test,expect} from '@playwright/test'
import {B} from '../src/world/surface.ts'

test('the player leaves dust on each ride and clears it between scenes',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto('./?review')
 await page.waitForFunction(()=>(window as any).rideReview?.frames>2)
 await page.keyboard.press('c')
 await page.evaluate(()=>{
  const w=window as any,r=w.rideReview
  w.steps=0
  r.clock.advance=(_:number,step:()=>void)=>{
   for(let i=0;i<10&&w.steps>0;i++,w.steps--)step()
   return 1
  }
 })
 async function advance(n:number){
  await page.evaluate(n=>(window as any).steps=n,n)
  await page.waitForFunction(()=>(window as any).steps===0)
 }
 const active=()=>page.evaluate(()=>{
  const r=(window as any).rideReview,d=r.mare.root.parent.getObjectByName('Hoof dust')
  return d?.visible&&d.geometry.instanceCount>0
 })
 async function ride(ticks:number){
  await expect.poll(active).toBe(false)
  await page.keyboard.down('w')
  await advance(ticks)
  await page.keyboard.up('w')
  expect(await active()).toBe(true)
 }
 await ride(240)
 await page.keyboard.press('r')
 for(const mode of ['tour','race']){
  await page.locator('#valleyMap').click()
  await page.locator('[data-'+mode+'="0"]').click()
  await page.waitForFunction(()=>!!(window as any).rideReview.race)
  // Isolate the player's strikes even in a full race.
  await page.evaluate(()=>{
   for(const e of (window as any).rideReview.race.pack.slice(1))e.delay=600
  })
  await ride(mode==='tour'?240:420)
  await page.keyboard.press('p')
  await page.locator('#free').click()
 }
 await page.locator('#quest').click()
 await page.evaluate(b=>{
  const r=(window as any).rideReview
  Object.assign(r.h,{x:0,z:-b,speed:0,y:0})
  r.view.reset()
 },B)
 await advance(2)
 await page.locator('#find').filter({hasText:'Sketch'}).click()
 await advance(2)
 await page.locator('#find').filter({hasText:'Ride to Bellwater'}).click()
 await page.waitForFunction(()=>(window as any).rideReview.h.river)
 await ride(210)
 expect(errors).toEqual([])
})
