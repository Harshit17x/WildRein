// Live keyboard input only. The review object is read for steering and measurement.
import {chromium} from '@playwright/test'
import {preview} from 'vite'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const stable=process.argv.includes('--stable')
const mode=process.argv[2]||'balanced',dir=stable?'review/P06/':'review/P05/'
const film=mode==='film'
const server=await preview({base:'/river/',preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
 if(film)await page.addInitScript(()=>{
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(destination,...args){
   if(destination===this.context.destination){
    window.mix=this.context.createMediaStreamDestination()
    connect.call(this,mix)
   }
   return connect.call(this,destination,...args)
  }
 })
 await page.goto(server.resolvedUrls.local[0]+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>3)
 await page.keyboard.press('p')
 await page.locator('#quality').selectOption(film?'balanced':mode)
 if(mode==='safe')await page.locator('#comfort').check()
 await page.locator('#resume').click()
 if(mode==='safe')await page.locator('#mute').click()
 await page.keyboard.press('n')
 await page.evaluate(()=>{
  window.metrics={stalls:[],frames:[],calls:0,triangles:0,log:[]}
  const r=rideReview,ctx=r.renderer.getContext()
  metrics.buffer=[ctx.drawingBufferWidth,ctx.drawingBufferHeight]
  metrics.gpu=ctx.getParameter(ctx.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  let last=0
  function measure(t){
   if(r.mystery.river){
    if(last){metrics.frames.push(t-last);if(t-last>50)metrics.stalls.push({dt:t-last,x:r.h.x,z:r.h.z,tick:r.h.tick,index:metrics.frames.length})}
    last=t
    const info=r.renderer.info.render
    metrics.calls=Math.max(metrics.calls,info.calls)
    metrics.triangles=Math.max(metrics.triangles,info.triangles)
   }
   requestAnimationFrame(measure)
  }
  requestAnimationFrame(measure)
 })
 async function ride(x,z){
  const result=await page.evaluate(([x,z])=>new Promise(resolve=>{
   const r=rideReview,h=r.h,keys=new Set(),start=performance.now()
   function key(code,on){
    if(on===keys.has(code))return
    window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
    if(on)keys.add(code);else keys.delete(code)
   }
   function loop(){
    const d=Math.hypot(h.x-x,h.z-z)
    const yaw=Math.atan2(x-h.x,h.z-z)-h.yaw
    const a=Math.atan2(Math.sin(yaw),Math.cos(yaw))-.108*h.turn
    const end=performance.now()-start>20500
    const brake=d<2.7+h.speed*h.speed/15
    const moving=d>2.6&&(!h.river||Math.abs(a)<.45)
    key('KeyA',h.river&&a<-.022&&d>2.6)
    key('KeyD',h.river&&a>.022&&d>2.6)
    key('KeyW',moving&&!brake)
    key('KeyS',(!moving||brake)&&h.speed>.4)
    if(end||d<3.45&&Math.abs(h.speed)<.45){
     for(const code of keys)key(code,false)
     const status={x:h.x,z:h.z,d,end,action:r.mystery.action}
     metrics.log.push(status);resolve(status)
    }else requestAnimationFrame(loop)
   }
   loop()
  }),[x,z])
  console.log(result)
  assert.ok(!result.end)
 }
 async function act(name){
  await page.waitForFunction(v=>rideReview.mystery.action===v,name,{timeout:3000})
  await page.keyboard.press(name==='wake'?'q':'e')
  await page.waitForTimeout(name==='wake'?2300:280)
 }
 await ride(0,-83);await act('mark');await act('path')
 await page.waitForFunction(()=>rideReview.mystery.river)
 await ride(-56,87);await act('mark')
 await ride(59,55);await act('mark')
 await ride(-2,6);await act('mark')
 await ride(10,15);await act('mount')
 if(film)await page.evaluate(()=>{
  const stream=rideReview.renderer.domElement.captureStream(30)
  stream.addTrack(mix.stream.getAudioTracks()[0])
  window.chunks=[]
  const rec=window.rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:4300000})
  rec.ondataavailable=e=>chunks.push(e.data)
  rec.start(1000)
 })
 await act('wake')
 await ride(0,-103);await act('mark')
 await page.waitForTimeout(film?4000:1800)
 await act('wake')
 await ride(0,4);await ride(10,15);await act('home')
 if(film){
  await page.waitForTimeout(3700)
  const data=await page.evaluate(async()=>{
   await new Promise(resolve=>{rec.onstop=resolve;rec.stop()})
   return new Promise(resolve=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result.split(',')[1])
    reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
   })
  })
  await writeFile(dir+'bellwater.webm',Buffer.from(data,'base64'))
 }
 const summary=await page.evaluate(()=>{
  const r=rideReview,m=r.mystery,{frames,...meta}=metrics
  const avg=frames.length*1000/frames.reduce((a,b)=>a+b,0)
  frames.sort((a,b)=>a-b)
  const p=q=>+frames[Math.floor(frames.length*q)].toFixed(1)
  return {...meta,frames:frames.length,fps:+avg.toFixed(2),p50:p(.5),p95:p(.95),p99:p(.99),max:frames.at(-1),
   over50:frames.filter(v=>v>50).length,notes:m.journal.log,seals:[...m.journal.seals],tide:m.journal.tide,
   muted:r.audio.muted,comfort:r.view.comfort,active:m.ford.active,played:r.audio.played}
 })
 const result={...summary,errors,browser:browser.version()}
 await page.screenshot({path:dir+mode+'-return.png'})
 await writeFile(dir+mode+'.json',JSON.stringify(result,null,2))
 console.log(JSON.stringify({...result,notes:undefined,log:undefined}))
 assert.deepEqual(errors,[])
 assert.deepEqual(summary.seals,[1,2,4,3,10])
 assert.ok(summary.tide&&!summary.active&&summary.notes.at(-1).kind==='return')
 assert.equal(summary.notes.filter(o=>o.kind==='claim').length,5)
 assert.equal(summary.muted,mode==='safe')
 assert.equal(summary.comfort,mode==='safe')
 await act('exit')
 await page.locator('#raceEntry').waitFor()
 if(stable){
  const profile=()=>page.evaluate(()=>rideReview.store.p)
  const earned=await profile()
  assert.deepEqual(earned.owned,[0,1,2,3])
  assert.equal(earned.gold,100);assert.equal(earned.xp,260)
  assert.equal(earned.sequence,0)
  await page.keyboard.press('b')
  for(const s of ['[data-tab="1"]','[data-suit="2"]','[data-dye="1"]','#tailor'])await page.locator(s).click()
  await page.waitForTimeout(350)
  await page.screenshot({path:dir+'earned.png'})
  await page.locator('#rideNow').click()
  const worn=await profile(),reloads=[]
  assert.deepEqual([worn.gold,worn.mount,worn.outfit,worn.dye],[40,3,2,1])
  for(let i=0;i<3;i++){
   await page.reload()
   await page.waitForFunction(()=>window.rideReview?.frames>5)
   const next=await profile()
   reloads.push(next.revision)
   assert.deepEqual(next,worn)
  }
  await page.screenshot({path:dir+'saddle.png'})
  const bytes=await page.evaluate(()=>new Blob([localStorage.getItem(rideReview.store.key)]).size)
  assert.ok(bytes>0&&bytes<=64000)
  assert.deepEqual(errors,[])
  await writeFile(dir+'progression.json',JSON.stringify({earned,worn,bytes,reloads,errors},null,2))
  console.log({bytes,reloads})
 }
}finally{await browser.close();await server.close()}
