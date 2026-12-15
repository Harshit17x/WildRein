// Separate the simulation step from renderer submission and asynchronous GPU time.
// These probes describe a short race segment. Use route.mjs for the sustained test.
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const channel=process.argv[2]||'chrome'
const browser=await chromium.launch({channel})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
 await page.goto(pathToFileURL('output/Wildrein-Phase-8.html').href+'?review')
 await page.locator('#pause').click()
 await page.locator('#quality').selectOption('balanced')
 await page.locator('#resume').click()
 await page.evaluate(()=>rideReview.setSeed(43))
 await page.locator('#raceEntry').click()
 await page.waitForFunction(()=>rideReview.race?.tick>-100)
 await page.keyboard.down('w')
 const result=await page.evaluate(async()=>{
  const {renderer,clock,race}=rideReview,gl=renderer.getContext()
  const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const samples={simulation:[],presentation:[],submission:[],gpu:[],frame:[]}
  const active=[],advance=clock.advance.bind(clock),render=renderer.render.bind(renderer)
  let afterStep=0,last=0,disjoint=false
  function poll(){
   if(!timer||!active.length)return
   if(gl.getParameter(timer.GPU_DISJOINT_EXT))disjoint=true
   while(active.length&&gl.getQueryParameter(active[0],gl.QUERY_RESULT_AVAILABLE)){
    const q=active.shift()
    samples.gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
    gl.deleteQuery(q)
   }
  }
  clock.advance=(dt,step)=>{
   const start=performance.now(),alpha=advance(dt,step)
   afterStep=performance.now()
   samples.simulation.push(afterStep-start)
   if(last)samples.frame.push(start-last)
   last=start
   return alpha
  }
  renderer.render=(scene,camera)=>{
   samples.presentation.push(performance.now()-afterStep)
   if(timer&&samples.submission.length%6===0){
    const q=gl.createQuery()
    gl.beginQuery(timer.TIME_ELAPSED_EXT,q)
    const start=performance.now()
    render(scene,camera)
    samples.submission.push(performance.now()-start)
    gl.endQuery(timer.TIME_ELAPSED_EXT)
    active.push(q)
   }else{
    const start=performance.now()
    render(scene,camera)
    samples.submission.push(performance.now()-start)
   }
   if(samples.submission.length%6===0)poll()
  }
  let sent=false
  while(race.tick<1200){
   await new Promise(requestAnimationFrame)
   const e=race.player
   if(!sent&&108-e.s<e.h.speed*.5){
    sent=true
    for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code:'Space'}))
   }
  }
  clock.advance=advance;renderer.render=render
  for(let i=0;i<30&&active.length;i++){await new Promise(requestAnimationFrame);poll()}
  if(disjoint)samples.gpu=[]
  const summary={}
  for(const [key,array] of Object.entries(samples)){
   array.sort((a,b)=>a-b)
   const at=q=>+array[Math.ceil(q*array.length)-1].toFixed(3)
   summary[key]=array.length?{count:array.length,p50:at(.5),p95:at(.95),p99:at(.99)}:null
  }
  return {timerAvailable:!!timer,disjoint,metres:race.player.s,clears:race.player.clears,summary}
 })
 console.log(result)
 assert.ok(result.metres>180&&result.clears>=1)
 await writeFile('review/P08/'+channel+'-timing.json',JSON.stringify(result,null,2))
}finally{await browser.close()}
