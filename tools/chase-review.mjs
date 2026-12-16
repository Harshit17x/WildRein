// Compare the same view locations with fixed geometry and no simulation drift.
import {B} from '../src/world/surface.ts'
import {chromium} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const channel=process.argv[2]||'chrome'
const browser=await chromium.launch({channel})
const root='review/P09.1/'
const data={channel,viewport:'1280x720',quality:'balanced',frames:60,samples:[]}
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,300))})
 await p.goto(pathToFileURL('output/Wildrein-Phase-9.1.html').href+'?review')
 await p.waitForFunction(()=>window.rideReview?.frames>3)
 await p.keyboard.press('p')
 await p.locator('#quality').selectOption(data.quality)
 await p.locator('#resume').click()
 await p.evaluate(()=>{
  const r=rideReview
  window.target=-180
  r.clock.advance=(dt,step)=>{
   for(let i=0;r.race&&i<5&&r.race.tick<target;i++)step()
   return 1
  }
 })
 const capture=async(name,shot)=>{
  const stats=await p.evaluate(async frames=>{
   const r=rideReview
   const wait=()=>new Promise(resolve=>requestAnimationFrame(resolve))
   for(let i=0;i<30;i++)await wait()
   const from=r.intervals.length
   while(r.intervals.length-from<frames)await wait()
   const samples=r.intervals.slice(from).sort((a,b)=>a-b)
   const {render,memory,programs}=r.renderer.info
   return {mode:r.view.mode,speed:r.frame.speed,calls:render.calls,triangles:render.triangles,
    geometries:memory.geometries,textures:memory.textures,programs:programs.length,
    medianMs:samples[Math.floor(frames*.5)],p95Ms:samples[Math.floor(frames*.95)]}
  },data.frames)
  data.samples.push({name,...stats})
  if(shot)await p.screenshot({path:root+shot+'.jpg',quality:90})
 }
 const toggle=()=>p.keyboard.press('c')
 await capture('valley-head','head')
 await toggle()
 await capture('valley-chase')
 await p.keyboard.press('g')
 await p.waitForFunction(()=>rideReview.race)
 await p.screenshot({path:root+'grid.jpg',quality:90})
 await p.keyboard.down('w');await p.keyboard.down('Shift')
 await p.evaluate(()=>window.target=350)
 await p.waitForFunction(()=>rideReview.race.tick===350)
 await capture('race-chase','sprint')
 await toggle();await toggle()
 await capture('race-head')
 await toggle()
 await capture('warm-chase')
 for(let i=0;i<15;i++){
  await toggle()
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
 }
 await capture('repeat-chase')
 const [a,b]=data.samples.slice(-2)
 for(const prop of ['geometries','textures','programs'])assert.equal(a[prop],b[prop])
 await p.keyboard.up('Shift');await p.keyboard.up('w')
 await p.keyboard.press('p');await p.locator('#free').click()
 await p.locator('#quest').click()
 await p.evaluate(b=>{
  const r=rideReview
  Object.assign(r.h,{x:0,z:-b,speed:0,y:0})
  r.view.reset()
  r.clock.advance=(_,step)=>{step();return 1}
 },B)
 await p.locator('#find').filter({hasText:'Sketch'}).click({timeout:6000})
 await p.locator('#find').filter({hasText:'Ride to Bellwater'}).click({timeout:6000})
 await p.waitForFunction(()=>rideReview.h.river&&rideReview.frame.river)
 await capture('bellwater-chase','bellwater')
 assert.equal(await p.evaluate(()=>rideReview.mare.root.getObjectByName('You • silks').visible),true)
 assert.deepEqual(errors,[])
 console.table(data.samples)
 await writeFile(root+channel+'.json',JSON.stringify(data,null,2)+'\n')
}finally{await browser.close()}
