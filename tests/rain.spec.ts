import {test,expect,type Page} from '@playwright/test'
import {pathToFileURL} from 'node:url'
const url=pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+'?review'
const click=(p:Page,id:string)=>p.locator('#'+id).click({timeout:14000})
const photo=(p:Page,id:string)=>p.screenshot({path:'.cache/qa/rain-'+id+'.jpg',quality:92})
async function enter(p:Page,fast=true){
 await p.context().setOffline(true)
 await p.goto(url)
 await p.waitForFunction(()=>(window as any).rideReview?.frames>2)
 if(fast)await p.evaluate(()=>{
  const game=(window as any).rideReview
  const fn=game.clock.advance.bind(game.clock)
  game.clock.advance=(dt:number,step:()=>void)=>{
   if(!game.sun)return fn(dt,step)
   const n=game.sun.hold||game.sun.below?.hold?3:13
   for(let i=0;i<n;i++)step()
   return 1
  }
 })
 await click(p,'valleyMap');await click(p,'sunTravel')
}
async function follow(p:Page){
 await p.keyboard.down('w')
 await p.waitForFunction(()=>(window as any).rideReview.sun.ready)
 await p.keyboard.press('h')
 await p.waitForFunction(()=>(window as any).rideReview.sun.herd>115)
 await p.keyboard.up('w')
}
test('Below · reveal the well, work the sluice, lose the race, light the wild spring, return',async({page})=>{
 test.setTimeout(145000)
 const errors:string[]=[]
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,180));errors.push(m.text())}})
 await enter(page)
 await follow(page)
 await photo(page,'herd')
 await click(page,'rainPick0')
 await page.waitForFunction(()=>(window as any).rideReview.sun.below)
 await photo(page,'well')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.sun.below.solving)
 await page.keyboard.up('w')
 await photo(page,'light')
 await page.keyboard.press('1')
 await expect(page.locator('#toast')).toContainText('hollow')
 await click(page,'rainPick3')
 await page.waitForFunction(()=>(window as any).rideReview.sun.below.pattern>180)
 await photo(page,'gate')
 for(const k of [2,1,3])await page.keyboard.press(String(k))
 await page.waitForFunction(()=>(window as any).rideReview.sun.below.release===90)
 await photo(page,'open')
 await page.keyboard.down('w')
 for(const s of [152,274,362]){
  await page.waitForFunction(s=>(window as any).rideReview.h.z< -s,s)
  await photo(page,'race'+s)
 }
 await page.waitForFunction(()=>(window as any).rideReview.sun.below.arrived)
 await page.keyboard.up('w')
 await photo(page,'pool')
 await click(page,'rainPick0')
 await page.waitForFunction(()=>(window as any).rideReview.sun.book.rain.gift)
 await click(page,'valleyMap')
 await photo(page,'chart')
 await expect(page.locator('#sunLetter')).toContainText('calf')
 await click(page,'rainExit')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.sun.ready)
 await page.keyboard.up('w')
 expect(await page.evaluate(()=>{
  const w=(window as any).rideReview.sun
  return [w.book.step,w.book.rain.gift,w.book.rain.partner,!!w.below]
 })).toEqual([1,'spring',0,false])
 await enter(page);await click(page,'valleyMap')
 await expect(page.locator('#sunLetter')).toContainText('calf')
 await click(page,'rainRoad');await page.keyboard.press('t')
 expect(await page.evaluate(()=>(window as any).rideReview.sun.below.ground.locked)).toBe(false)
 await click(page,'valleyMap');await click(page,'sunBack')
 await expect(page.locator('#game')).not.toHaveClass(/sunland/)
 expect(errors).toEqual([])
})
test('normal speed · follow oryx and clear every crossing in the current',async({page})=>{
 test.setTimeout(230000)
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await enter(page,false)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.sun.ready)
 await page.keyboard.press('h')
 await page.waitForFunction(()=>(window as any).rideReview.h.z< -179)
 await photo(page,'crossing')
 await page.waitForFunction(()=>(window as any).rideReview.h.z< -190)
 await page.keyboard.up('w')
 await photo(page,'calf')
 await page.keyboard.press('1')
 await page.waitForFunction(()=>(window as any).rideReview.sun.below)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.sun.below.solving)
 await page.keyboard.up('w')
 await page.waitForFunction(()=>(window as any).rideReview.sun.below.pattern>180)
 for(const k of [2,1,3])await page.keyboard.press(String(k))
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.h.z< -136)
 await page.keyboard.down('Shift')
 for(const [i,s] of [181,247,324,389,444].entries()){
  await page.waitForFunction(s=>{
   const h=(window as any).rideReview.h
   return (s+h.z)/h.speed<.54
  },s,{timeout:27000})
  await page.keyboard.press(i%2?'e':'Space')
  await page.waitForFunction(i=>(window as any).rideReview.sun.below.next>i,i)
  if(i===0)await page.keyboard.up('Shift')
  if(i===2)await photo(page,'channel')
  if(i===3)await page.keyboard.down('Shift')
 }
 await page.waitForFunction(()=>(window as any).rideReview.sun.below.result)
 await page.keyboard.up('Shift')
 await page.waitForFunction(()=>(window as any).rideReview.sun.below.arrived)
 await page.keyboard.up('w')
 await photo(page,'fountain')
 const run=await page.evaluate(()=>{
  const r=(window as any).rideReview.sun.below
  return {faults:r.faults,ticks:r.result}
 })
 console.log(run)
 expect(run.faults).toBe(0)
 expect(run.ticks).toBeLessThan(1720)
 await click(page,'rainPick1')
 await expect(page.locator('#toast')).toContainText('mint')
 expect(errors).toEqual([])
})
test('touch · first letter detour and all three shutters with screen taps',async({browser})=>{
 test.setTimeout(147000)
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 try{
  await enter(page)
  await page.keyboard.down('w')
  await page.waitForFunction(()=>(window as any).rideReview.sun.hold>410)
  await page.keyboard.up('w')
  await page.locator('#sunCall').tap()
  await page.keyboard.down('w')
  await page.locator('#rainPick0').tap()
  await page.waitForFunction(()=>(window as any).rideReview.sun.book.letters===1)
  await page.waitForFunction(()=>(window as any).rideReview.sun.ready)
  await page.keyboard.up('w')
  await page.locator('#valleyMap').tap()
  await page.locator('#rainRoad').tap()
  await page.keyboard.down('w')
  await page.waitForFunction(()=>(window as any).rideReview.sun.below.solving)
  await page.keyboard.up('w')
  await photo(page,'touch')
  const gap=await page.evaluate(()=>{
   const box=(id:string)=>document.getElementById(id)!.getBoundingClientRect()
   return Math.min(box('rainActions').top-box('valleyMap').bottom,box('sprint').top-box('rainActions').bottom)
  })
  expect(gap).toBeGreaterThan(0)
  for(const k of [1,0,2])await page.locator('#rainPick'+k).tap()
  await page.keyboard.down('w')
  await page.waitForFunction(()=>(window as any).rideReview.sun.below.arrived)
  await page.keyboard.up('w')
  await page.locator('#rainPick1').tap()
  await page.waitForFunction(()=>(window as any).rideReview.sun.book.rain.gift==='garden')
  await page.locator('#rainPick0').tap()
  await page.locator('#valleyMap').tap()
  await page.locator('#sunBack').tap()
  expect(errors).toEqual([])
 }finally{await page.close()}
})
test('lanterns · every letter, first supper and return to the family with the water',async({page})=>{
 test.setTimeout(200000)
 const errors:string[]=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await enter(page)
 for(let i=0;i<4;i++){
  await page.keyboard.down('w')
  await page.waitForFunction(i=>{
   const w=(window as any).rideReview.sun
   return w.ready&&w.book.step===i&&w.hold>420
  },i)
  await page.keyboard.press('h')
  if(i===3)break
  await page.waitForFunction(i=>(window as any).rideReview.sun.branch===i,i)
  await page.keyboard.press('1')
  await page.waitForFunction(i=>(window as any).rideReview.sun.book.letters===(1<<(i+1))-1,i)
 }
 await page.waitForFunction(()=>(window as any).rideReview.sun.meeting)
 await page.keyboard.up('w');await click(page,'sunNell')
 await click(page,'valleyMap');await click(page,'rainRoad')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.sun.below.solving)
 await page.keyboard.up('w')
 for(const k of [2,1,3])await page.keyboard.press(String(k))
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.sun.below.arrived)
 await page.keyboard.up('w')
 await click(page,'rainPick0')
 await click(page,'valleyMap')
 await click(page,'rainTable')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>(window as any).rideReview.sun.invitation)
 await page.keyboard.up('w')
 await click(page,'sunCall')
 await page.waitForFunction(()=>(window as any).rideReview.sun.lights>=524)
 await photo(page,'lanterns')
 await page.waitForFunction(()=>(window as any).rideReview.sun.lights>740)
 await photo(page,'winter')
 await enter(page)
 await click(page,'valleyMap')
 await expect(page.locator('#sunLetter')).toContainText('Thirteen lights')
 await expect(page.locator('#sunLetter')).toContainText('big spoon')
 expect(errors).toEqual([])
})
