// Diagnostic trackside camera. The player only has a first-person rig in the race.
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {riders} from '../../src/race/opponent.ts'
const dir='review/P04/'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
 const errors=[],metrics=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(pathToFileURL('output/Wildrein-Phase-4.html').href+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>2)
 await page.evaluate(()=>{rideReview.clock.advance=()=>1;rideReview.setSeed(1703)})
 await page.locator('#raceEntry').click()
 await page.waitForFunction(()=>rideReview.race)
 await page.addStyleTag({content:'#game>*:not(canvas){display:none!important}'})
 const setup=await page.evaluate(()=>{
  const r=rideReview,g=r.race
  while(g.player.s<35)g.step({drive:1})
  const pack=r.group.crew,ids=pack.map(({mesh})=>mesh.skeleton)
  const elapsed=g.tick/60
  const player=r.mare
  const uniform=r.silks(player.root,player.motion.b,0)
  for(const link of player.tack.links){link.grip.visible=false;player.root.children.find(obj=>obj.geometry===link.g).visible=false}
  uniform(r.h,elapsed,g.pack,g.player,false)
  r.view.update=()=>{
   const cam=r.view.camera,player=r.h,i=window.targetIndex??0
   const state=i?g.pack[i].h:player
   const dist=i?4.8:24
   const angle=state.yaw+(i?(i%2?-1:1)*1.06:window.reverse?0:Math.PI)
   cam.position.set(state.x+Math.sin(angle)*dist,state.y+(i?1.46:6.6),state.z-Math.cos(angle)*dist)
   cam.fov=i?34:39;cam.updateProjectionMatrix()
   cam.lookAt(state.x,state.y+(i?1.27:1),state.z)
  }
  const render=r.renderer.render.bind(r.renderer)
  r.renderer.render=(scene,cam)=>{
   const k=window.targetIndex
   uniform(r.h,elapsed,g.pack,g.player,!r.renderer.shadowMap.enabled)
   r.mare.root.visible=!k
   if(k)pack.forEach((o,i)=>o.contact.visible=o.m.root.visible=i+1===k)
   render(scene,cam)
  }
  return {elapsed,skeletons:new Set(ids).size,sharedPositions:new Set(pack.map(o=>o.mesh.geometry.attributes.position)).size,phases:g.pack.map(e=>e.h.cycle%1)}
 })
 for(const mode of ['safe','balanced']){
  await page.evaluate(mode=>{const q=document.querySelector('#quality');q.value=mode;q.dispatchEvent(new Event('change'))},mode)
  for(const reverse of [false,true]){
   const name='C-'+(reverse?'front':'rear')+'-'+mode
   await page.evaluate(x=>window.reverse=x,reverse)
   await page.waitForTimeout(270)
   metrics.push(await page.evaluate(name=>({name,...rideReview.renderer.info.render}),name))
   await page.screenshot({path:dir+name+'.png'})
  }
 }
 for(let i=1;i<=5;i++){
  await page.evaluate(i=>window.targetIndex=i,i)
  await page.waitForTimeout(125)
  await page.screenshot({path:dir+riders[i].name+'.png'})
 }
 console.log({setup,metrics,errors})
 await writeFile(dir+'poses.json',JSON.stringify({setup,metrics,errors},null,2))
 assert.deepEqual(errors,[])
 assert.equal(setup.skeletons,5)
 assert.equal(setup.sharedPositions,1)
 assert.equal(new Set(setup.phases).size,6)
}finally{await browser.close()}
