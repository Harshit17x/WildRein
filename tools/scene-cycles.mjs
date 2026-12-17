// Exercise real scene switches offline. Skip travel to Oak Bridge and fast-forward each race.
import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {B} from '../src/world/surface.ts'

const browser=await chromium.launch({channel:'chrome'})
const results=[]
try{
 for(const quality of ['auto','safe']){
  const errors=[],cycles=[]
  const page=await browser.newPage({offline:true,viewport:{width:907,height:510}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
  await page.goto(pathToFileURL('output/Wildrein-Phase-9.4.html').href+'?review')
  await page.waitForFunction(()=>window.rideReview?.frames>4)
  const key=s=>page.keyboard.press(s),click=id=>page.locator('#'+id).click()
  await key('p')
  await page.locator('#quality').selectOption(quality)
  await click('resume')
  const sample=async frames=>page.evaluate(async frames=>{
   const r=rideReview,info=r.renderer.info
   const wait=()=>new Promise(resolve=>requestAnimationFrame(resolve))
   for(let i=0;i<6;i++)await wait()
   const ms=[]
   let last=await wait()
   for(let i=0;i<frames;i++){
    const t=await wait()
    ms.push(t-last)
    last=t
   }
   ms.sort((a,b)=>a-b)
   return {...info.memory,shadows:r.renderer.shadowMap.enabled,programs:info.programs.length,calls:info.render.calls,
    median:+ms[Math.floor(frames/2)].toFixed(2),p95:+ms[Math.ceil(.95*frames)-1].toFixed(2)}
  },frames)
  // Count first use of real rival LOD meshes. Each horse and its rider have
  // two persistent variants and an unseen one can appear late in the run.
  await page.evaluate(()=>{
   const r=rideReview,seen=new Map()
   const render=r.renderer.render
   window.observed=seen
   let installed=false
   r.renderer.render=function(...args){
    if(!installed&&r.group){
     installed=true
     for(const [i,row] of r.group.crew.entries()){
      for(const [kind,mesh] of [['horse',row.mesh],['silks',row.rider.mesh]]){
       const before=mesh.onBeforeRender
       mesh.onBeforeRender=function(...params){
        const key=(i+1)+'-'+kind+'-'+(row.low?'far':'near')
        if(!seen.has(key))seen.set(key,this.geometry.id)
        if(seen.get(key)!==this.geometry.id)throw Error('Rebuilt '+key)
        before.apply(this,params)
       }
      }
     }
    }
    return render.apply(this,args)
   }
  })
  for(let i=1;i<=10;i++){
   await key('g')
   await page.waitForFunction(()=>!!rideReview.race)
   await page.evaluate(()=>{
    const r=rideReview.race
    while(!r.result&&r.tick<220)r.step({drive:1})
   })
   const race=await sample(60)
   await page.evaluate(()=>{
    const r=rideReview.race
    while(!r.result&&r.tick<9000)r.step({drive:1})
   })
   await click('roam')
   await key('b')
   await page.locator('#rideNow').waitFor()
   const stable=await sample(18)
   await click('rideNow')
   await key('n')
   await page.evaluate(b=>{
    const r=rideReview
    Object.assign(r.h,{x:0,z:-b,speed:0})
    r.view.reset()
   },B)
   if(i===1){
    await page.waitForFunction(()=>rideReview.mystery.action==='mark')
    await click('find')
   }
   await page.waitForFunction(()=>rideReview.mystery.action==='path')
   await click('find')
   await page.waitForFunction(()=>rideReview.mystery.river)
   const river=await sample(18)
   await key('p');await click('quitQuest')
   await page.waitForFunction(()=>!rideReview.mystery.on&&!rideReview.session.paused)
   const valley=await sample(18)
   assert.equal(await page.evaluate(()=>rideReview.store.p.sequence),i)
   valley.rivalGeometry=await page.evaluate(()=>Array.from(observed.keys()).sort())
   cycles.push({race,stable,river,valley})
   console.log(quality,i,valley.geometries,valley.textures,valley.programs,race.median)
  }
  results.push({quality,cycles,errors})
  await writeFile('review/P09.4/cycles.json',JSON.stringify(results,null,2)+'\n')
  assert.deepEqual(errors,[])
  // Adaptive can disable shadows midway, compiling the second family of
  // materials once. Compare after the same shader variants have been seen.
  const variants=new Set()
  const baselines=new Map()
  for(const [index,cycle] of cycles.entries()){
   for(const [scene,frame] of Object.entries(cycle))variants.add(scene+'-'+frame.shadows)
   if(!index)continue // the first race unlocks a horse and new tack
   const key=variants.size+'/'+cycle.valley.shadows
   const base=baselines.get(key)
   if(!base){baselines.set(key,cycle.valley);continue}
   const added=cycle.valley.rivalGeometry.length-base.rivalGeometry.length
   assert.ok(cycle.valley.geometries<=base.geometries+added,quality+' unaccounted geometry growth on cycle '+(index+1))
   for(const k of ['programs','textures']){
    assert.ok(cycle.valley[k]<=base[k],quality+' cycle '+(index+1)+' resource increase: '+k)
   }
  }
  assert.ok(baselines.size<cycles.length-1)
  await page.close()
 }
}finally{await browser.close()}
