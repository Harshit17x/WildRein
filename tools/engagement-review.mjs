// Compare the same fixed tick with a visible pace rider, hidden, and after repeated toggles.
import {chromium} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const errors=[],p=await browser.newPage({viewport:{width:1280,height:720},offline:true})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,150))})
 await p.goto(pathToFileURL('output/Wildrein-Phase-9.3.html').href+'?review')
 await p.waitForFunction(()=>window.rideReview?.frames>=4)
 await p.keyboard.press('p');await p.locator('#quality').selectOption('balanced');await p.locator('#resume').click()
 await p.keyboard.press('g')
 await p.waitForFunction(()=>!!rideReview.race)
 await p.evaluate(()=>{
  const r=rideReview
  r.clock.advance=()=>1
  while(r.race.tick<550)r.race.step({drive:1})
  window.trace=r.race.trace.encode()
 })
 await p.keyboard.press('r')
 await p.evaluate(()=>{
  const r=rideReview
  while(r.race.tick<385)r.race.step({drive:r.race.tick>76?1:0})
 })
 const sample=async(n,enabled,repeat=1)=>p.evaluate(async({n,enabled,repeat})=>{
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  const r=rideReview
  for(let j=0;j<repeat;j++){
   if(j){r.group.reference('');await frame()}
   r.group.reference(enabled?window.trace:'')
   await frame()
  }
  for(let i=0;i<32;i++)await frame()
  const now=performance.now(),a=[]
  let last=now
  for(let i=0;i<90;i++){
   await frame()
   const t=performance.now();a.push(t-last);last=t
  }
  a.sort((a,b)=>a-b)
  const info=r.renderer.info
  return {name:n,visible:r.stage.scene.getObjectByName('Personal best')?.visible??false,
   calls:info.render.calls,triangles:info.render.triangles,geometries:info.memory.geometries,
   textures:info.memory.textures,programs:info.programs.length,medianMs:a[45],p95Ms:a[85]}
 },{n,enabled,repeat})
 const samples=[await sample('no ghost',false),await sample('ghost',true),await sample('12 toggles',true,12),await sample('off',false)]
 console.table(samples)
 assert.deepEqual(samples.map(s=>s.visible),[false,true,true,false])
 assert.equal(samples[1].calls-samples[0].calls,2)
 for(const k of ['calls','triangles','geometries','textures','programs'])assert.equal(samples[1][k],samples[2][k])
 assert.equal(samples[0].calls,samples[3].calls)
 assert.deepEqual(errors,[])
 await writeFile('review/P09.3/pace.json',JSON.stringify({viewport:'1280x720',quality:'balanced',tick:385,frames:90,samples},null,2)+'\n')
}finally{await browser.close()}
