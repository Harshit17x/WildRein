import {chromium} from '@playwright/test'
import {preview} from 'vite'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const serve=outDir=>preview({base:'/perf94/',build:{outDir},preview:{host:'127.0.0.1',port:0}})
const current=await serve('dist')
// Optionally point the fourth argument at an untouched build of 9.3.
// Alternate order to distribute first-in-browser and GPU cache effects.
const prior=process.argv[4]?await serve(process.argv[4]):undefined
const b=await chromium.launch({channel:'chrome'})
const runs=Number(process.argv[2]||1),report=[]
const warm=process.argv[3]==='warm'
try{
 for(let i=0;i<runs;i++)for(const slow of (warm||process.argv[3]==='quick')?[false]:process.argv[3]==='stress'?[true]:[false,true]){
  const builds=prior?[current,prior]:[current]
  if(i%2===0)builds.reverse()
  for(const server of builds){
   console.log("Test",i+1,server===prior?"9.3":"9.4",slow?"stress":"local")
   const p=await b.newPage({viewport:{width:907,height:510},deviceScaleFactor:1})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,160))})
   const cd=await p.context().newCDPSession(p)
   await cd.send('Network.enable')
   if(warm){
    await p.goto(server.resolvedUrls.local[0]+'?review')
    await p.waitForFunction(()=>window.rideReview?.frames>=25)
    await p.goto('about:blank')
   }else await cd.send('Network.setCacheDisabled',{cacheDisabled:true})
   if(slow){
    await cd.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:1250000,uploadThroughput:500000})
    await cd.send('Emulation.setCPUThrottlingRate',{rate:4})
   }
   await p.addInitScript(()=>{
    window.blocks=[]
    new PerformanceObserver(l=>l.getEntries().forEach(e=>blocks.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask'})
   })
   await p.goto(server.resolvedUrls.local[0]+'?review',{waitUntil:'commit'})
   await p.waitForFunction(()=>window.rideReview?.frames>=25,null,{timeout:60000})
   await p.evaluate(()=>window.addEventListener('keydown',()=>{
    window.t0=performance.now()
    requestAnimationFrame(()=>window.t1=performance.now()-t0)
   },{capture:true,once:true}))
   await p.keyboard.down('w')
   await p.waitForFunction(()=>window.t1!==undefined&&rideReview.h.speed>1)
   const opening=await p.evaluate(()=>({
    marks:Object.fromEntries(performance.getEntriesByType('mark').map(m=>[m.name,Math.round(m.startTime)])),
    workers:['trails','grove'].map(name=>Math.round(performance.getEntriesByName(name+'-worker')[0]?.startTime||0)),
    valley:Math.round(performance.getEntriesByName('valley-ready')[0].startTime),
    ready:Math.round(rideReview.ms),keyToFrame:Math.round(t1),moving:Math.round(performance.now()-t0),
    cached:performance.getEntriesByType('resource').filter(e=>e.transferSize===0&&e.decodedBodySize>0).length,
    requested:Math.round(performance.getEntriesByName('saddling')[0].startTime),
    horse:performance.getEntriesByType('resource').filter(e=>e.name.endsWith('/sienna.glb.gz')).map(e=>[Math.round(e.startTime),Math.round(e.responseEnd)]),
    parallel:rideReview.renderer.extensions.has('KHR_parallel_shader_compile'),
    longest:blocks.sort((a,b)=>b[1]-a[1]).slice(0,3)
   }))
   await p.keyboard.up('w')
   await p.evaluate(()=>{blocks=[];window.raceRequest=performance.now()})
   await p.keyboard.press('g')
   await p.waitForFunction(()=>window.rideReview?.race?.tick>-177,null,{timeout:60000})
   const race=await p.evaluate(()=>({race:Math.round(performance.now()-raceRequest),courseWorker:Math.round((performance.getEntriesByName("course-worker")[0]?.startTime||raceRequest)-raceRequest),raceBlocks:blocks.sort((a,b)=>b[1]-a[1]).slice(0,3)}))
   await p.waitForFunction(()=>rideReview.audio.banks.size===14)
   if(!slow){
    // Exit via the real pause menu, then time the already prepared course.
    await p.keyboard.press('p')
    await p.locator('#free').click()
    await p.waitForFunction(()=>!rideReview.race&&!rideReview.session.paused)
    await p.evaluate(()=>{window.raceRequest=performance.now()})
    await p.keyboard.press('g')
    await p.waitForFunction(()=>rideReview.race?.tick>-177)
    race.returnGrid=await p.evaluate(()=>Math.round(performance.now()-raceRequest))
   }
   const row={run:i+1,phase:server===prior?'9.3':'9.4',slow,...opening,...race}
   assert.equal(row.horse.length,1)
   if(server===current){
    assert.ok(row.workers.every(t=>t>0)&&row.courseWorker>0,'scenery worker fallback')
   }
   console.log(JSON.stringify({ready:row.ready,race:row.race,returnGrid:race.returnGrid}))
   assert.deepEqual(errors,[])
   report.push(row)
   await p.context().close()
   const file=warm?'warm':prior?'comparison':process.argv[3]==='quick'?'quick':'startup'
   await writeFile('review/P09.4/'+file+'.json',JSON.stringify({browser:b.version(),report},null,2)+'\n')
  }
 }
}finally{await b.close();await current.close();await prior?.close()}
