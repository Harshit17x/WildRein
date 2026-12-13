// Inspect the actual uploaded terrain buffers, then follow the bell using normal controls.
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import {columns} from '../../src/world/land.ts'
import assert from 'node:assert/strict'
const root='review/P03/'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addInitScript(()=>{
  const start=OscillatorNode.prototype.start
  window.notes=[]
  OscillatorNode.prototype.start=function(...args){
   const hz=this.frequency.value
   if(Math.abs(hz-493.88)<.1||Math.abs(hz-659.26)<.1)notes.push([hz,args[0]])
   return start.call(this,...args)
  }
 })
 await page.goto(pathToFileURL('output/Wildrein-Phase-3.html').href+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>5)
 const survey=await page.evaluate(n=>{
  const road=rideReview.environment.scene.children.filter(o=>o.name.startsWith('Resident trail '))
   .sort((a,b)=>Number(a.name.split(' ').pop())-Number(b.name.split(' ').pop()))
  let maxGap=0,points=0
  for(let i=1;i<road.length;i++){
   const a=road[i-1].geometry.attributes.position,b=road[i].geometry.attributes.position
   for(let j=0;j<n;j++){
    maxGap=Math.max(maxGap,Math.hypot(...['getX','getY','getZ'].map(k=>a[k](a.count-n+j)-b[k](j))))
    points++
   }
  }
  return {road:road.length,points,maxGap}
 },columns(0).length)
 assert.ok(survey.road===7&&survey.maxGap<.01)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Jump now'))
 await page.keyboard.press('Space')
 await page.waitForFunction(()=>!rideReview.h.grounded)
 await page.waitForTimeout(230)
 await page.screenshot({path:root+'leap.png'})
 await page.waitForFunction(()=>document.querySelector('#listen').textContent.includes('Look left'))
 await page.keyboard.up('w')
 await page.screenshot({path:root+'hint.png'})
 await page.mouse.move(720,440);await page.mouse.down();await page.mouse.move(578,440,{steps:6});await page.mouse.up()
 await page.waitForFunction(()=>rideReview.lookout.seen)
 await page.waitForTimeout(200)
 await page.screenshot({path:root+'heard.png'})
 const result=await page.evaluate(()=>({notes,turn:rideReview.h.yaw,clue:document.querySelector('#listen').textContent}))
 console.log(survey,result,errors)
 assert.equal(result.notes.length,2)
 assert.ok(Math.abs(result.notes[1][1]-result.notes[0][1]-.59)<.01)
 assert.match(result.clue,/missing/)
 assert.equal(result.turn,0)
 assert.deepEqual(errors,[])
 await writeFile(root+'inspection.json',JSON.stringify({survey,...result,errors},null,2))
}finally{await browser.close()}
