import {chromium} from '@playwright/test'
import {preview} from 'vite'
import {pilot} from './pilot.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const bond=process.argv.includes('--bond')
const root=bond?'review/P06/':'review/P03/'
await mkdir(root,{recursive:true})
const long=process.argv.includes('--soak'),video=process.argv.includes('--video')
const safe=process.argv.includes('--safe'),balanced=process.argv.includes('--balanced')
const profile=process.argv.includes('--profile'),repeat=process.argv.includes('--repeat')
const label=bond?'bond':long?'soak':repeat?'repeat':balanced?'balanced':profile?'profile':video?'movie':safe?'safe':'ride'
const server=await preview({base:'/wildrein/',preview:{port:0,host:'127.0.0.1'}})
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const wait=(predicate,timeout=30000)=>page.waitForFunction(predicate,null,{timeout})
const shot=name=>page.screenshot({path:root+name+'.png'})
const metrics=intervals=>{
 const s=[...intervals].sort((a,b)=>a-b)
 const p=q=>+(s[Math.max(0,Math.ceil(s.length*q)-1)]||0).toFixed(2)
 return {frames:s.length,avgFps:+(s.length*1000/s.reduce((x,y)=>x+y,0)).toFixed(1),p50:p(.5),p95:p(.95),p99:p(.99),max:p(1),over50:s.filter(v=>v>50).length,over100:s.filter(v=>v>100).length}
}
try{
 if(video)await page.addInitScript(()=>{
  const start=AudioBufferSourceNode.prototype.start
  window.impacts=[];window.soles=[]
  AudioBufferSourceNode.prototype.start=function(...args){
   if(window.runStats?.active&&window.footEvent&&!window.footEvent.scheduled){
    window.footEvent.scheduled=true
    const delay=Math.max(0,(args[0]||0)-this.context.currentTime)
    impacts.push({tick:footEvent.tick,foot:footEvent.foot,time:performance.now()+delay*1000})
   }
   return start.call(this,...args)
  }
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(dest,...rest){
   if(dest===this.context.destination){
    window.audioOut=this.context.createMediaStreamDestination()
    connect.call(this,window.audioOut)
   }
   return connect.call(this,dest,...rest)
  }
 })
 await page.goto(server.resolvedUrls.local[0]+'?review=1')
 await wait(()=>window.rideReview?.frames>20)
 if(safe||balanced){
  await page.evaluate(level=>{
   const quality=document.getElementById('quality')
   quality.value=level
   quality.dispatchEvent(new Event('change'))
  },safe?'safe':'balanced')
  await page.waitForTimeout(1200)
 }
 const host=await page.evaluate(()=>{
  const r=rideReview,g=r.renderer.getContext()
  const ext=g.getExtension('WEBGL_debug_renderer_info')
  return {agent:navigator.userAgent,gpu:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable',width:g.drawingBufferWidth,height:g.drawingBufferHeight,
    readyMs:r.ms,downloadBytes:[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((a,b)=>a+b.encodedBodySize,0)}
 })
 console.log(host)
 if(!long&&!video&&!profile&&!balanced)await shot(safe?'safe':'departure')
 await page.keyboard.down('w')
 if(video){
  await page.evaluate(()=>{
   const audio=rideReview.audio,send=audio.event.bind(audio)
   audio.event=e=>{
    window.footEvent=e.type==='hoof'?{tick:e.tick,foot:e.foot}:null
    send(e);window.footEvent=null
   }
   const stream=document.querySelector('canvas').captureStream(30)
   for(const track of window.audioOut.stream.getAudioTracks())stream.addTrack(track)
   window.chunks=[]
   const rec=window.rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:4000000})
   rec.ondataavailable=e=>chunks.push(e.data)
   rec.start(1000)
  })
 }
 await page.addScriptTag({content:'window.testPilot='+pilot.toString()})
 if(repeat)await page.evaluate(()=>window.monitorStalls=true)
 await page.evaluate(()=>{
  const r=rideReview,keys=new Set(['KeyW'])
  const emit=(code,on)=>{
   if(keys.has(code)===on)return
   window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
   if(on)keys.add(code);else keys.delete(code)
  }
  let choose=testPilot()
  window.runStats={snapshots:[],loops:0,drawCalls:0,triangles:0,finished:[],sizes:[],active:true}
  if(window.monitorStalls){
   runStats.stalls=[]
   runStats.longTasks=[]
   new PerformanceObserver(list=>{
    for(const task of list.getEntries())if(task.startTime>=rideIntervalStart){
     runStats.longTasks.push([task.startTime-rideIntervalStart,task.duration,task.name])
    }
   }).observe({type:'longtask'})
  }
  const frame=()=>{
   const s=window.runStats,h=r.h,cmd=choose(h)
   if(!s.active)return
   if(s.stalls&&r.intervals.at(-1)>50)s.stalls.push({elapsed:performance.now()-rideIntervalStart,ms:r.intervals.at(-1),loop:s.loops,tick:h.tick,x:h.x,z:h.z,cells:[...r.environment.plants.budget.active.keys()]})
   if(window.soles){
    const b=r.mare.motion.b,points=['LF','RF','LH','RH'].map(id=>{
     const m=b[id+'Sole'].matrixWorld.elements
     return [m[12],m[13],m[14]]
    })
    soles.push({time:performance.now(),points,grounded:h.grounded,tick:h.tick,gait:h.gait,turn:h.turn})
   }
   if(cmd.home){
    s.loops++
    s.snapshots.push({...r.renderer.info.memory,cells:r.environment.plants.budget.active.size})
    s.finished.push([h.tick,h.distance,document.querySelector('#destination').textContent,r.trail.clean])
    for(const k of keys)emit(k,false)
    emit('KeyR',true);emit('KeyR',false)
    choose=testPilot()
   }else{
    emit('KeyW',cmd.drive>0)
    emit('KeyS',cmd.drive<0)
    emit('KeyD',cmd.steer>0)
    emit('KeyA',cmd.steer<0)
    emit('Space',cmd.jump)
    emit('KeyE',cmd.duck)
   }
   if(r.frames%60===0)s.sizes.push([r.renderer.domElement.width,r.renderer.domElement.height])
   const info=r.renderer.info.render
   s.drawCalls=Math.max(s.drawCalls,info.calls)
   s.triangles=Math.max(s.triangles,info.triangles)
   requestAnimationFrame(frame)
  }
  r.intervals.length=0
  window.droppedStart=r.clock.dropped
  window.rideIntervalStart=performance.now()
  requestAnimationFrame(frame)
 })
 if(long){
  for(let i=0;i<10;i++){
   await page.waitForTimeout(30000)
   console.log(await page.evaluate(()=>[runStats.loops,rideReview.h.tick,rideReview.h.x,rideReview.h.z,rideReview.session.paused]))
  }
 }else if(repeat){
  await wait(()=>runStats.loops>=2,150000)
 }else if(safe||profile||balanced){
  await wait(()=>runStats.loops>0,80000)
 }else if(video){
  await wait(()=>performance.now()-rideIntervalStart>32200,47000)
  const bytes=await page.evaluate(async()=>{
   runStats.active=false
   await new Promise(resolve=>{rec.onstop=resolve;rec.stop()})
   const blob=new Blob(chunks,{type:'video/webm'})
   return new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(blob)})
  })
  await writeFile(root+'sync-trace.json',JSON.stringify(await page.evaluate(()=>({soles,impacts}))))
  await writeFile(root+'ride.webm',Buffer.from(bytes,'base64'))
 }else{
  for(const [s,name] of [[34,'pool'],[46,'waterjump'],[60,'bridge'],[82,'deck'],[111,'oak'],[122,'duck'],[158,'rail'],[179,'jump'],[238,'canvas'],[248,'tuck'],[272,'mill']]){
   await page.waitForFunction(x=>-rideReview.h.z>x,s,{timeout:16000})
   await shot(name)
  }
  await wait(()=>rideReview.h.distance>510,39000)
  await shot('back')
  await wait(()=>runStats.loops>0,30000)
 }
 const output=await page.evaluate(()=>{
  runStats.active=false
  const r=rideReview
  return {elapsed:(performance.now()-rideIntervalStart)/1000,...runStats,droppedSeconds:r.clock.dropped-droppedStart,memory:{...r.renderer.info.memory},sounds:r.audio.played,events:r.record,intervals:r.intervals,samples:r.samples}
 })
 const {events,samples,intervals,...stats}=output
 const summary={label,quality:safe?'safe':balanced?'balanced':'auto',host,errors,...stats,frames:metrics(intervals),steady:metrics(intervals.slice(180)),hoofCount:events.filter(e=>e.type==='hoof').length,
  woodCount:events.filter(e=>e.type==='hoof'&&e.surface==='wood').length,clears:events.filter(e=>e.type==='clear').length,misses:events.filter(e=>e.type==='brush'||e.type==='splash').length,refusals:events.filter(e=>e.type==='refuse').length,landings:events.filter(e=>e.type==='land').length}
 summary.sizes=[...new Set(summary.sizes.map(a=>a.join('x')))]
 if(long){
  let t=0
  const bins=[[],[],[]]
  for(const ms of intervals){t+=ms;const j=Math.floor((t-15000)/90000);if(bins[j])bins[j].push(ms)}
  summary.windows=bins.map(metrics)
 }
 if(bond){
  summary.marks=await page.evaluate(()=>rideReview.store.p.bonds[0])
  await page.keyboard.press('b')
  await page.locator('#barn').waitFor()
  await page.waitForTimeout(450)
  await shot('heartwood')
  assert.deepEqual([...summary.marks].sort((a,b)=>a-b),Array.from({length:14},(_,i)=>i))
  assert.match(await page.locator('#sBody').innerText(),/Heartwood/)
  await page.reload()
  await wait(()=>window.rideReview?.frames>5)
  assert.deepEqual(await page.evaluate(()=>rideReview.store.p.bonds[0]),summary.marks)
 }
 console.log(summary)
 await writeFile(root+label+'-summary.json',JSON.stringify(summary,null,2))
 await writeFile(root+label+'-trace.json',JSON.stringify({seed:1703,columns:['tick','east','south','m/s','gait','stamina','height','surface','command'],events,samples,intervals}))
 assert.deepEqual(errors,[])
 assert.ok(summary.sounds>0 && summary.woodCount>0)
 assert.equal(summary.refusals,0)
 assert.equal(summary.misses,0)
 assert.ok(summary.finished.every(f=>f[3]===8))
 assert.ok(video||summary.loops>=(long?5:repeat?2:1))
}finally{
 await browser.close()
 await server.close()
}
