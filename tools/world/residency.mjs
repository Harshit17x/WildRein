// Estimate GPU storage from live WebGL calls. Excludes driver overhead and browser compositor.
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {trailX,world} from '../../src/world/surface.ts'

const river=process.argv.includes('--river')
const sprint=process.argv.includes('--sprint')
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addInitScript(()=>{
  const prototype=WebGL2RenderingContext.prototype,storage=new Map(),formats=new Set()
  const wrap=(name,fn)=>{
   const original=prototype[name]
   prototype[name]=function(...args){
    const result=original.apply(this,args)
    fn(this,...args)
    return result
   }
  }
  for(const type of ['Texture','Buffer','Renderbuffer'])wrap('delete'+type,(_,object)=>storage.delete(object))
  wrap('bufferData',(g,target,data)=>{
   const bind=target===g.ARRAY_BUFFER?g.ARRAY_BUFFER_BINDING:target===g.ELEMENT_ARRAY_BUFFER?g.ELEMENT_ARRAY_BUFFER_BINDING:null
   if(bind)storage.set(g.getParameter(bind),typeof data==='number'?data:data.byteLength)
  })
  const bytes=(g,format)=>{
   formats.add(format)
   if(format===g.RGBA32F)return 16
   if(format===g.RGBA16F)return 8
   if(format===g.DEPTH_COMPONENT16)return 2
   return 4
  }
  wrap('texStorage2D',(g,target,levels,format,w,h)=>{
   if(target!==g.TEXTURE_2D)return
   let n=0
   for(let level=0;level<levels;level++){n+=w*h;w=Math.max(1,w>>1);h=Math.max(1,h>>1)}
   storage.set(g.getParameter(g.TEXTURE_BINDING_2D),n*bytes(g,format))
  })
  wrap('texImage2D',(g,target,level,format,...rest)=>{
   if(target!==g.TEXTURE_2D||level)return
   const [w,h]=rest.length>=6?rest:[rest[2].width,rest[2].height]
   storage.set(g.getParameter(g.TEXTURE_BINDING_2D),w*h*bytes(g,format))
  })
  wrap('renderbufferStorage',(g,target,format,w,h)=>storage.set(g.getParameter(g.RENDERBUFFER_BINDING),w*h*bytes(g,format)))
  window.readMemory=()=>{
   const r=rideReview,g=r.renderer.getContext(),samples=g.getParameter(g.SAMPLES)
   let buffers=0,textures=0,attachments=0
   for(const [object,bytes] of storage){
    if(object instanceof WebGLBuffer)buffers+=bytes
    else if(object instanceof WebGLTexture)textures+=bytes
    else attachments+=bytes
   }
   const screen=g.drawingBufferWidth*g.drawingBufferHeight*(Math.max(samples,1)*8+4)
   return {samples,buffers,textures,attachments,screen,total:buffers+textures+attachments+screen,
    formats:[...formats],objects:storage.size,regions:r.environment.plants.budget.active.size,
    road:r.environment.scene.children.filter(o=>o.name.startsWith('Resident trail ')).length}
  }
 })
 await page.goto(pathToFileURL(river?'output/Wildrein-Phase-5.html':sprint?'output/Wildrein-Phase-4.html':'output/Wildrein-Phase-3.html').href+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>6)
 const stops=[0,74,138,210,285,301,210,135,62,0].map(s=>{
  const x=trailX(s)
  return {x,z:-s,y:world.sampleSupport(x,-s).height}
 })
 const results=await page.evaluate(async ({stops,sprint,river})=>{
  const r=rideReview,quality=document.querySelector('#quality')
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  const results=[]
  for(const mode of ['balanced','safe']){
   quality.value=mode;quality.dispatchEvent(new Event('change'))
   await frame();await frame()
   const arrivals=[]
   let peak={total:0},minRoad=7
   for(let i=0;i<10;i++){
    if(river){
     const q=r.mystery
     const waitFor=async value=>{
      for(let n=0;n<50&&q.action!==value;n++)await frame()
      if(q.action!==value)throw Error('Expected '+value+' got '+q.action)
     }
     q.begin()
     Object.assign(r.h,{x:0,z:-83,y:0})
     if(!q.journal.seals.has(1)){await waitFor('mark');q.perform()}
     await waitFor('path');q.perform()
     if(!q.river)throw Error('No basin')
     if(!q.journal.tide){
      for(const [x,z] of [[-56,87],[59,52],[-4,5]]){
       Object.assign(r.h,{x,z})
       await waitFor('mark');q.perform()
      }
      Object.assign(r.h,{x:10,z:15})
      await waitFor('mount');q.perform()
     }
     await waitFor('wake');q.perform(true)
     for(let n=0;n<121;n++)q.ford.step(4)
     for(const z of [3,-31,-83,-101]){
      Object.assign(r.h,{x:0,z})
      await frame();await frame()
      const m=readMemory()
      if(m.total>peak.total)peak=m
     }
     q.leave()
     await frame();await frame()
     if(q.on||document.querySelectorAll('canvas').length!==1)throw Error('Multiple views')
    }
    if(sprint){
     r.setSeed(4)
     document.querySelector('#raceEntry').click()
     for(let n=0;n<180&&!r.race;n++)await frame()
     if(!r.race)throw Error('No grid')
     const race=r.race
     for(const s of [-8,65,283,509,779,1021,1220]){
      let steps=0
      while(race.player.s<s&&steps++<2400)race.step({drive:1})
      if(race.player.s<s)throw Error('Stalled on course')
      r.view.reset()
      await frame();await frame()
      const m=readMemory()
      if(m.total>peak.total)peak=m
     }
     document.querySelector('#pause').click()
     document.querySelector('#free').click()
     await frame();await frame()
     if(r.race||document.querySelectorAll('canvas').length!==1)throw Error('Failed to return')
    }
    for(const h of stops){
     Object.assign(r.h,h)
     r.view.reset()
     await frame();await frame()
     const m=readMemory()
     minRoad=Math.min(m.road,minRoad)
     if(m.total>peak.total)peak=m
    }
    arrivals.push(readMemory())
   }
   results.push({mode,peak,minRoad,arrivals})
  }
  return results
 },{stops,sprint,river})
 for(const {mode,peak,minRoad,arrivals} of results){
  console.log(mode,peak,arrivals.map(m=>m.total))
  assert.equal(minRoad,7)
  assert.ok(peak.total>0&&peak.total<(mode==='safe'?128:224)*1048576)
  assert.ok(arrivals.at(-1).total<=arrivals[2].total*1.05)
  assert.ok(arrivals.every(m=>mode==='safe'?m.regions===0:m.regions>0))
 }
 assert.deepEqual(errors,[])
 await writeFile(river?'review/P05/residency.json':sprint?'review/P04/residency.json':'review/P03/residency.json',JSON.stringify({results,errors},null,2))
}finally{await browser.close()}
