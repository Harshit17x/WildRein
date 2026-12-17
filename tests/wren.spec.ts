import {test,expect} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {postRoad} from '../src/jungle/postRoad.ts'
const url=pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+'?review'

test('Empty Saddle · ride from the gate to Saltwind, read the letter and come back offline',async({page,context})=>{
 test.setTimeout(130000)
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await context.setOffline(true)
 await page.goto(url)
 await page.locator('#jungleRide').click()
 await expect(page.locator('#game')).toHaveClass(/jungle/)
 await page.keyboard.press('m')
 // Steer via real key transitions at fixed steps. Increase ticks per render,
 // keeping physics, collisions, animation events and persistence on the game clock.
 await page.evaluate(points=>{
  const r=(window as any).rideReview
  const {h,clock}=r
  const advance=clock.advance.bind(clock)
  const held=new Set<string>()
  function key(code:string,on:boolean){
   if(on===held.has(code))return
   if(on)held.add(code);else held.delete(code)
   window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))
  }
  const ride=(window as any).rideTest={index:0,stop:points.length,run:true,stuck:0}
  clock.advance=(dt:number,tick:()=>void)=>{
   if(!ride.run)return advance(dt,tick)
   for(let i=0;i<30&&ride.run;i++){
    const dist=(n:number)=>Math.hypot(points[n].x-h.x,points[n].z-h.z)
    while(ride.index<points.length-1&&dist(ride.index+1)<dist(ride.index))ride.index++
    const target=points[Math.min(points.length-1,ride.index+7)]
    const a=Math.atan2(target.x-h.x,h.z-target.z)-h.yaw
    const turn=Math.atan2(Math.sin(a),Math.cos(a))-.11*h.turn
    const remaining=ride.stop-ride.index
    const forward=remaining>h.speed*h.speed/10&&Math.abs(turn)<.85
    key('KeyW',forward)
    key('KeyS',!forward&&h.speed>.1)
    key('KeyA',turn<-.035);key('KeyD',turn>.035)
    tick()
    if(remaining<=0&&h.speed<=.12||h.tick>26000){
     for(const code of held)key(code,false)
     ride.run=false
    }
   }
   return 1
  }
  ride.stop=548+135
 },[...Array.from({length:548},(_,i)=>({x:0,z:712+i})),...Array.from({length:959},(_,i)=>postRoad(i))])
 const rideTo=async(s?:number)=>{
  if(s!==undefined)await page.evaluate(stop=>Object.assign((window as any).rideTest,{stop,run:true}),548+s)
  await page.waitForFunction(()=>!(window as any).rideTest.run,undefined,{timeout:50000})
  const report=await page.evaluate(()=>{
   const {h,jungle:j}=(window as any).rideReview
   return {x:h.x,z:h.z,at:(window as any).rideTest.index-548,tick:h.tick,stage:j.wren.stage,gap:j.wren.gap,s:j.wren.s}
  })
  expect(report.tick,JSON.stringify(report)).toBeLessThan(26000)
 }
 const photo=async(label:string)=>page.screenshot({path:'.cache/qa/empty-'+label+'.jpg',quality:93})
 await rideTo()
 await expect(page.locator('#echoCall')).toBeVisible()
 await photo('encounter')
 await page.keyboard.press('h')
 await page.waitForFunction(()=>(window as any).rideReview.jungle.wren.stage==='following')
 await page.keyboard.press('c')
 await rideTo(320)
 await photo('following')
 await rideTo(415)
 await expect(page.locator('#echoCall')).toBeVisible()
 await photo('scarf')
 await page.locator('#echoCall').click()
 await page.waitForFunction(()=>(window as any).rideReview.jungle.wren.stage==='together')
 await page.keyboard.press('c');await page.keyboard.press('c')
 await rideTo(760)
 await photo('lead')
 await rideTo(942)
 await expect(page.locator('#toast')).toContainText('brought Wren home')
 await photo('home')
 await page.keyboard.press('v')
 await page.locator('#readMail').click()
 await expect(page.locator('#saltwindMail')).toContainText('inland')
 await expect(page.locator('#saltwindMail p').first()).toHaveCSS('color','rgb(67, 46, 30)')
 await page.locator('#saltwindMail').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
 await photo('letter')
 await page.getByRole('button',{name:'Fold letter'}).click()
 await page.locator('#leaveJungle').click()
 await page.reload()
 await page.locator('#jungleRide').click()
 await expect(page.locator('#game')).toHaveClass(/jungle/)
 await page.keyboard.press('v')
 await expect(page.locator('#postRoad')).toContainText('Sienna brought Wren home')
 await page.locator('#postRoad').click()
 await expect(page.locator('#toast')).toContainText('Wren remembers Sienna')
 expect(await page.evaluate(()=>(window as any).rideReview.store.p.gold)).toBe(35)
 expect(errors).toEqual([])
})

test('touch · recover after sprinting away, calm Wren with sound on and read mail on a short screen',async({browser})=>{
 const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:844,height:390}})
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 try{
  await page.goto(url)
  const enter=async()=>{
   await page.locator('#valleyMap').tap()
   await page.locator('#jungleTravel').tap()
   await expect(page.locator('#game')).toHaveClass(/jungle/)
  }
  await enter()
  await page.evaluate(()=>{
   const {jungle:j,h,view}=(window as any).rideReview
   const p=j.wren.arrival
   Object.assign(h,p,{y:j.ground.sampleSupport(p.x,p.z).height})
   view.reset()
  })
  const call=page.locator('#echoCall')
  await expect(call).toBeVisible()
  const hintBox=(await page.locator('#toast').boundingBox())!,button=(await call.boundingBox())!
  expect(hintBox.y+hintBox.height).toBeLessThanOrEqual(button.y+1)
  await call.tap()
  await page.waitForFunction(()=>(window as any).rideReview.jungle.wren.speaking>.3)
  await page.evaluate(p=>{
   const {h,jungle:j}=(window as any).rideReview
   Object.assign(h,p,{y:j.ground.sampleSupport(p.x,p.z).height})
  },postRoad(190))
  await expect(page.locator('#toast')).toContainText('Ride back')
  await page.locator('#valleyMap').tap()
  await page.locator('#postRoad').tap()
  await expect(page.locator('#toast')).toContainText('waited for you')
  await page.evaluate(()=>{
   const {store}=(window as any).rideReview
   store.change((p:any)=>{p.saddle={post:3,partner:0};p.names[0]='Junebug'})
  })
  await page.reload();await enter()
  await page.locator('#valleyMap').tap()
  await page.locator('#readMail').tap()
  await expect(page.locator('#saltwindMail')).toBeVisible()
  await page.getByRole('button',{name:'Fold letter'}).tap()
  await page.locator('#postRoad').tap()
  await expect(page.locator('#toast')).toContainText('Junebug')
  await page.locator('#valleyMap').tap()
  await page.locator('#leaveJungle').tap()
  expect(errors).toEqual([])
 }finally{await page.close()}
})
