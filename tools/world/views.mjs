// Fixed rider frames from the actual offline build. The second mount is review-only.
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import {world,B,trailX,F} from '../../src/world/surface.ts'
import assert from 'node:assert/strict'
const root='review/P03/'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
 const errors=[],stats=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(pathToFileURL('output/Wildrein-Phase-3.html').href+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>8)
 await page.evaluate(()=>{window.second=rideReview.company()})
 const views=[
  ['opening',0,0,0],['approach',58,0,0],['lookout',B,0,-.678],['ford',B,0,1.23],
  ['fork',F-26,.095,0],['red-sail',259,.46,-.085],['homeward',238,-2.64,0],
  ['A',0,0,0,10.8,2.23],['B',B-15,0,-.147,B-5.1,2.36]
 ]
 for(const [name,s,heading,yaw,ss,side] of views){
  const at=(s,d=0)=>{const x=trailX(s)+d;return {x,z:-s,y:world.sampleSupport(x,-s).height}}
  const h={...at(s),yaw:heading,distance:s}
  const other=ss?{...at(ss,side),yaw:.22,cycle:.4,gait:'canter',speed:7.2}:null
  for(const quality of ['balanced','safe']){
   if(quality==='safe'&&!['A','B','opening','fork','lookout'].includes(name))continue
   await page.evaluate(({h,yaw,quality,other,s})=>{
    const r=rideReview,select=document.querySelector('#quality')
    select.value=quality;select.dispatchEvent(new Event('change'))
    Object.assign(r.h,h)
    r.view.reset();r.view.look(yaw,s>245?.059:0)
    r.trail.next=s<82?0:s<181?1:s>235&&h.yaw<0?3:2
    second.root.visible=!!other
    if(other)second.draw({...r.h,...other},1.25,1,0,false)
   },{h,yaw,quality,other,s})
   await page.waitForTimeout(500)
   const record=await page.evaluate(()=>{
    const r=rideReview,canvas=r.renderer.domElement
    return {w:canvas.width,h:canvas.height,calls:r.renderer.info.render.calls,triangles:r.renderer.info.render.triangles,clones:second.root.visible,
     independent:r.mare.motion.b.EarL!==second.motion.b.EarL,cells:r.environment.plants.budget.active.size}
   })
   assert.ok(record.independent&&record.w===(quality==='safe'?960:1280))
   assert.equal(record.clones,!!other)
   stats.push({name,quality,s,...record})
   await page.screenshot({path:root+name+(quality==='safe'?'-safe':'')+'.png'})
  }
 }
 console.log(stats.filter(r=>r.clones),errors)
 await writeFile(root+'views.json',JSON.stringify({errors,stats},null,2))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
