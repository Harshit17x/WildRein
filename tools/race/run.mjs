// Real-time browser rides with normal controls. Observe the simulation without advancing its clock.
import {chromium} from '@playwright/test'
import {preview} from 'vite'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {obstacles} from '../../src/race/course.ts'
const dir='review/P04/',rows=JSON.parse(readFileSync(dir+'field.json'))
const mode=process.argv[2]||'balanced',film=mode==='film',safe=mode==='safe'
const field=rows.toSorted((a,b)=>a.fast-b.fast)
const seed=film?4:safe?field.at(-1).seed:mode==='tail'?rows.toSorted((a,b)=>b.last-a.last)[0].seed:field[0].seed
const preset=safe?'safe':mode==='tail'?'auto':'balanced'
const server=await preview({base:'/race/',preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,620))})
 if(film)await page.addInitScript(()=>{
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(dest,...rest){
   if(dest===this.context.destination){
    window.mix=this.context.createMediaStreamDestination()
    connect.call(this,mix)
   }
   return connect.call(this,dest,...rest)
  }
 })
 await page.goto(server.resolvedUrls.local[0]+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>4)
 await page.evaluate(n=>rideReview.setSeed(n),seed)
 await page.keyboard.press('p')
 await page.locator('#quality').selectOption(preset)
 await page.locator('#resume').click()
 const started=Date.now()
 await page.locator('#raceEntry').click()
 await page.waitForFunction(()=>window.rideReview?.race?.tick> -170)
 const gridMs=Date.now()-started
 console.log(mode,seed,'ready',gridMs)
 await page.keyboard.down('w')
 await page.evaluate(({safe,film,hazards})=>{
  const r=rideReview,g=r.race,e=g.player,ctx=r.renderer.getContext()
  const ext=ctx.getExtension('WEBGL_debug_renderer_info')
  const gpu=ext?ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'
  const cmd=new Set()
  function key(code,on){
   if(on===cmd.has(code))return
   window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
   if(on)cmd.add(code);else cmd.delete(code)
  }
  if(film){
   const stream=r.renderer.domElement.captureStream(30)
   stream.addTrack(mix.stream.getAudioTracks()[0])
   window.chunks=[]
   const rec=window.rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:4700000})
   rec.ondataavailable=e=>chunks.push(e.data)
   rec.start(1000)
  }
  const report=window.trace={gpu,draws:0,triangles:0,sizes:[],events:[],signals:[],resources:[],positions:[],passes:[],dropped:r.clock.dropped}
  let place=0,sent=-1,epoch=false,pass=0
  function frame(){
   if(!epoch&&g.tick>=0){epoch=true;r.intervals.length=0;report.dropped=r.clock.dropped}
   const {calls,triangles}=r.renderer.info.render
   const dim=ctx.drawingBufferWidth+'x'+ctx.drawingBufferHeight
   if(report.sizes.at(-1)!==dim)report.sizes.push(dim)
   report.draws=Math.max(report.draws,calls)
   report.triangles=Math.max(report.triangles,triangles)
   if(g.place!==place){
    place=g.place
    report.events.push([g.tick,Math.round(e.s),place])
   }
   if(e.passed!==pass){
    report.passes.push([g.tick,Math.round(e.s),...g.passes]);pass=e.passed
   }
   if(r.frames%90===0)report.positions.push([g.tick,...g.pack.map(e=>Math.round(e.s*10)/10)])
   if(r.frames%600===0)report.resources.push({...r.renderer.info.memory})
   if(!safe){
    const o=hazards.find(o=>o.s>e.s)
    const act=!!o&&(o.s-e.s)/Math.max(1,e.h.speed)<.485
    key('ShiftLeft',e.s>700)
    key('Space',act&&!o.duck)
    key('KeyE',act&&o.duck)
    if(act&&sent!==o.s){report.signals.push([g.tick,o.label,e.s]);sent=o.s}
   }
   if(!g.result&&!window.done)requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 },{safe,film,hazards:obstacles})
 if(film){
  await page.waitForFunction(()=>rideReview.race.tick>1690,null,{timeout:62000})
  const data=await page.evaluate(async()=>{
   window.done=true
   await new Promise(res=>{rec.onstop=res;rec.stop()})
   const blob=new Blob(chunks,{type:'video/webm'})
   return new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(blob)})
  })
  writeFileSync(dir+'sprint.webm',Buffer.from(data,'base64'))
 }else{
  await page.waitForFunction(()=>rideReview.race.tick>2600,null,{timeout:92000})
  console.log(await page.evaluate(()=>[rideReview.race.tick,rideReview.race.place,rideReview.race.player.clears]))
  await page.waitForFunction(()=>document.querySelector('#podium').open,null,{timeout:135000})
 }
 const result=await page.evaluate(()=>{
  const r=rideReview,g=r.race
  return {...trace,outcome:g.result,passesBySide:g.passes,gateCounts:g.pack.map(e=>e.next),resets:g.pack.map(e=>e.resets),
   soundEvents:r.audio.played,intervals:r.intervals,dropped:r.clock.dropped-trace.dropped}
 })
 const {intervals,positions,...summary}=result
 const sorted=[...intervals].sort((a,b)=>a-b),at=q=>+sorted[Math.ceil(q*sorted.length)-1].toFixed(2)
 const frames={n:sorted.length,avgFps:+(sorted.length*1000/intervals.reduce((a,b)=>a+b,0)).toFixed(2),median:at(.5),p95:at(.95),p99:at(.99),max:at(1),over50:sorted.filter(v=>v>50).length,over100:sorted.filter(v=>v>100).length}
 let rematchMs
 await page.keyboard.up('w')
 if(!film){
  await page.screenshot({path:dir+mode+'-finish.png'})
  const stamp=Date.now()
  await page.locator('#again').click()
  await page.waitForFunction(()=>rideReview.race.tick> -180&&rideReview.race.tick<0)
  rematchMs=Date.now()-stamp
 }
 console.log(mode,{frames,place:summary.outcome?.place,clean:summary.outcome?.clean,draws:summary.draws,triangles:summary.triangles,rematchMs,errors})
 writeFileSync(dir+mode+'.json',JSON.stringify({seed,preset,gridMs,rematchMs,browser:browser.version(),frames,...summary,errors},null,2))
 writeFileSync(dir+mode+'-trace.json',JSON.stringify({positions,intervals}))
 assert.deepEqual(errors,[])
 if(!film){
  assert.equal(summary.gateCounts[0],19)
  assert.equal(summary.outcome.clean,safe?0:7)
  assert.ok(rematchMs<3000)
  assert.equal(summary.resets[0],0)
 }
}finally{await browser.close();await server.close()}
