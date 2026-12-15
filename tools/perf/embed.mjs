import {chromium} from '@playwright/test'
import {preview} from 'vite'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {B} from '../../src/world/surface.ts'
const root='review/P08/'
const sizes=JSON.parse(await (await import('node:fs/promises')).readFile(root+'sizes.json','utf8'))
const server=await preview({base:'/embed/wildrein/',preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome'})
const errors=[],rows=[]
try{
 for(const touch of [false,true]){
  const page=await browser.newPage({viewport:{width:1920,height:1080},hasTouch:touch})
  const url=server.resolvedUrls.local[0]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/outer.html',route=>route.fulfill({contentType:'text/html',body:'<style>body{margin:0}iframe{display:block;border:0}</style><iframe allow="autoplay" width="800" height="450" src="'+url+'?review"></iframe>'}))
  await page.goto(url+'outer.html')
  const host=page.locator('iframe')
  const frame=page.frames().find(f=>f.parentFrame())
  const press=async selector=>{
   const node=frame.locator(selector)
   if(touch)await node.tap()
   else await node.click()
  }
  const inspect=async(name,ids)=>{
   const dimensions=touch?sizes.filter(s=>[800,1080].includes(s.width)):sizes
   for(const size of dimensions){
    await host.evaluate((e,size)=>{e.width=size.width;e.height=size.height},size)
    await frame.waitForFunction(({width,height})=>innerWidth===width&&innerHeight===height,size)
    const values=await frame.evaluate(async ids=>{
     await new Promise(requestAnimationFrame)
     const missing=[]
     for(const id of ids.split(' ')){
      const el=document.querySelector('#'+id)
      if(!el){missing.push(id);continue}
      el.scrollIntoView({block:'nearest',inline:'nearest'})
      const b=el.getBoundingClientRect()
      if(!b.width||!b.height||b.left<-.5||b.top<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5||
       !el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))missing.push(id)
     }
     return {missing,overflow:document.body.scrollWidth>innerWidth}
    },ids)
    rows.push({touch,name,...size,...values})
    if(values.missing.length||values.overflow)console.log(rows.at(-1))
   }
   await host.evaluate(e=>{e.width=800;e.height=450})
   await frame.waitForFunction(()=>innerWidth===800)
  }
  await frame.locator('canvas[aria-label]').waitFor()
  const pad=touch?' stick jump duck sprint':''
  await inspect('trail','pause mute view visit valleyMap quest raceEntry'+pad)
  await press('#visit')
  await inspect('stable','turnLeft turnRight callHorse exitBarn rideNow')
  await press('#rideNow')
  await press('#valleyMap')
  await inspect('map','fold')
  await press('[data-tour="2"]')
  await frame.locator('#trailNote').waitFor()
  await inspect('explore','trailExit valleyMap pause'+pad)
  await press('#trailExit')
  await press('#quest')
  await frame.evaluate(B=>{Object.assign(rideReview.h,{x:0,z:-B,speed:0})},B)
  await frame.locator('#find').waitFor()
  await inspect('clue','find pause'+pad)
  await press('#find')
  await frame.waitForFunction(()=>rideReview.store.p.seals.includes(1))
  await press('#pause')
  await press('#quitQuest')
  await frame.evaluate(()=>{
   rideReview.trail.next=5;rideReview.trail.orchard=2
   Object.assign(rideReview.h,{z:-.05,x:0,yaw:Math.PI,speed:15,distance:736})
  })
  await frame.locator('#home').waitFor()
  await inspect('home','homeRace homeMap homeStable homeAgain')
  await press('#homeRace')
  await frame.locator('#sprintHud').waitFor()
  await inspect('race','pause view mute'+pad)
  await frame.evaluate(()=>{
   const g=rideReview.race
   while(!g.result&&g.tick<9200)g.step({drive:1})
  })
  await frame.locator('#podium').waitFor()
  await inspect('podium','again roam')
  await press('#roam')
  await frame.locator('#raceEntry').waitFor()
  assert.equal(await frame.evaluate(()=>rideReview.store.p.sequence),1)
  await page.close()
 }
 assert.deepEqual(errors,[])
 assert.ok(rows.length===96&&rows.every(r=>!r.overflow&&!r.missing.length))
}finally{
 await writeFile(root+'embed.json',JSON.stringify({errors,rows},null,2))
 console.log('Screen checks',rows.length)
 await browser.close()
 await server.close()
}
