import {test,expect} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import type {RideState} from '../src/ride/horse.ts'
import type {WebGLRenderer} from 'three'

interface Study {h:RideState,renderer:WebGLRenderer,frame:(now:number)=>void,select:(i:number)=>void}
test('study controls drive the live skin, both leads, pause and quarter speed',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('./?review#study')
 await page.getByText('Gallop',{exact:true}).click()
 await page.locator('#lead').click()
 await expect(page.locator('#lead')).toHaveText('Left lead')
 const results=await page.evaluate(()=>{
  const {h,renderer,frame,select}=(window as unknown as {studyReview:Study}).studyReview
  renderer.setAnimationLoop(null)
  let time=performance.now()
  const tick=()=>frame(time+=40)
  tick()
  const delta=()=>{const t=h.cycle;tick();return h.cycle-t}
  const normal=delta()
  document.getElementById('slow')!.click()
  const slow=delta()
  document.getElementById('freeze')!.click()
  const paused=delta()
  document.getElementById('freeze')!.click()
  document.getElementById('slow')!.click()
  select(6)
  let peak=0,landed=false
  for(let i=0;i<51;i++){
   tick()
   peak=Math.max(peak,h.y)
   if(peak>.8&&h.grounded&&h.landing>0)landed=true
  }
  select(7);tick()
  return {ratio:normal/slow,paused,peak,landed,lead:h.lead,back:h.speed}
 })
 expect(results.ratio).toBeCloseTo(4)
 expect(results.paused).toBe(0)
 expect(results.lead).toBe(-1)
 expect(results.back).toBeLessThan(0)
 expect(results.peak).toBeCloseTo(.92,1)
 expect(results.landed).toBe(true)
 expect(errors).toEqual([])
})
for(const [name,hash,label] of [['ride','','#gait'],['study','#study','#orbit']]){
 test('offline '+name+' embeds the Mustang and needs no network',async({page,context})=>{
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await context.setOffline(true)
  await page.goto(pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+hash)
  await expect(page.locator(label)).toBeVisible()
  if(name==='ride'){
   await page.keyboard.down('w')
   await expect(page.locator(label)).toHaveText(/walk|trot|canter|gallop/i)
  }else{
   await page.locator('#face').click()
   await page.locator('#orbit').click()
   await expect(page.locator('#orbit')).toHaveClass(/active/)
  }
  expect(errors).toEqual([])
 })
}
