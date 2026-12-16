import {test,expect,type Page} from '@playwright/test'
import {B} from '../src/world/surface.ts'
import {ground} from '../src/discovery/ford.ts'

// Skip travel time only. All discoveries, purchases and equips use player input.
// tools/river/loop.mjs balanced --stable covers the continuous ride.
async function stop(page:Page,x:number,z:number){
 await page.evaluate(p=>{
  const r=(window as any).rideReview
  Object.assign(r.h,p);r.view.reset()
 },{x,z,y:ground(x,z),speed:0})
}
const profile=(page:Page)=>page.evaluate(()=>(window as any).rideReview.store.p)
test('four horses without racing, purchase, three reloads and a second mount revisiting a seal',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await page.goto('./?review')
 await page.locator('#quest').click()
 const act=async(word:string)=>{
  await page.waitForFunction(w=>(window as any).rideReview.mystery.action===w,word)
  await page.locator('#find').click()
 }
 await stop(page,0,-B)
 await act('mark')
 expect((await profile(page)).book).toMatchObject({days:1,ribbon:0})
 await act('path')
 for(const [x,z] of [[-56,87],[59,55],[-2,6]]){
  await stop(page,x,z);await act('mark')
 }
 await page.locator('#pause').click()
 await page.locator('#quitQuest').click()
 await page.keyboard.press('b')
 const click=async(s:string)=>page.locator(s).click()
 await click('[data-horse="1"]')
 await click('#equip')
 const name=page.locator('#horseName')
 await name.fill('  ');await click('#rename button')
 await expect(name).toHaveValue('Alba')
 await name.fill('<b>Ivy</b>');await name.press('Enter')
 await expect(page.locator('#sName')).toHaveText('<b>Ivy</b>')
 await expect(page.locator('#sName b')).toHaveCount(0)
 await click('[data-tab="1"]')
 await click('[data-suit="2"]');await click('[data-dye="1"]')
 await click('#tailor');await click('#tailor')
 await click('[data-dye="2"]')
 await expect(page.locator('#tailor')).toBeDisabled()
 await click('#rideNow')
 const p=await profile(page)
 expect(p).toMatchObject({gold:20,xp:160,mount:1,owned:[0,1,2,3],dyes:[0,1],outfit:2,dye:1,ground:'rise',sequence:0})
 for(let i=0;i<3;i++){
  await page.reload()
  await page.waitForFunction(()=>(window as any).rideReview?.frames>4)
  expect(await profile(page)).toEqual(p)
 }
 await page.keyboard.press('n')
 await stop(page,0,-B)
 await expect.poll(async()=>(await profile(page)).bonds[1]).toContain(17)
 expect((await profile(page)).gold).toBe(20)
 expect(errors).toEqual([])
})
test('touch stable protects locked items, pauses travel, and retries quota failure',async({browser})=>{
 const page=await browser.newPage({hasTouch:true,viewport:{width:821,height:462}})
 try{
  await page.addInitScript(()=>{
   const set=Storage.prototype.setItem
   Storage.prototype.setItem=function(k,v){
    if(k.startsWith('wildrein.stable.')&&!(window as any).allowSave)throw new DOMException('quota','QuotaExceededError')
    set.call(this,k,v)
   }
  })
  await page.goto('./?review')
  const tap=(s:string)=>page.locator(s).tap()
  await tap('#visit')
  const tick=()=>page.evaluate(()=>(window as any).rideReview.h.tick)
  const before=await tick()
  await tap('[data-horse="3"]')
  await expect(page.locator('#equip')).toHaveCount(0)
  await tap('#autoSpin');await tap('#callHorse')
  await tap('[data-tab="1"]');await tap('[data-suit="2"]')
  await expect(page.locator('#tailor')).toBeDisabled()
  await tap('[data-tab="0"]')
  await page.locator('#horseName').fill('Briar')
  await tap('#rename button')
  await expect(page.locator('#saveState')).toContainText('Unsaved')
  await page.evaluate(()=>{(window as any).allowSave=true})
  await tap('#saveState')
  await expect(page.locator('#saveState')).toBeHidden()
  expect(await tick()).toEqual(before)
  await tap('#rideNow')
  await page.reload()
  await tap('#visit')
  await expect(page.locator('#sName')).toHaveText('Briar')
  await tap('#exitBarn')
  await expect(page.locator('#raceEntry')).toBeVisible()
 }finally{await page.close()}
})

test('a quick stable exit still has hoof audio and clears held input',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('./?review')
 await page.locator('#visit').waitFor()
 await page.keyboard.press('b')
 await page.keyboard.down('w')
 await page.keyboard.press('Escape')
 await page.keyboard.up('w')
 await expect(page.locator('#barn')).toBeHidden()
 expect(await page.evaluate(()=>(window as any).rideReview.h.speed)).toBe(0)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>{
  const r=(window as any).rideReview
  return r.h.speed>2&&r.audio.played>0
 })
 await page.keyboard.up('w')
 expect(errors).toEqual([])
})
