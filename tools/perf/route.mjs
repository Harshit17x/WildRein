// Wall-clock frame traces. QA fixtures place the horse at scene boundaries only.
// Run browsers one at a time, without another rendering workload.
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {B} from '../../src/world/surface.ts'
import sprint from '../../content/valley/sprint.json' with {type:'json'}
const root='review/P08/',file='output/Wildrein-Phase-8.html'
const channel=process.argv[2]||'chrome',quick=process.argv.includes('--quick')
const presets=process.argv.slice(3).filter(s=>!s.startsWith('--'))
if(!presets.length)presets.push('safe','balanced','high','auto')
await mkdir(root,{recursive:true})
const sha256=createHash('sha256').update(await readFile(file)).digest('hex')
const browser=await chromium.launch({channel})
const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
const report={channel,version:browser.version(),sha256,quick,rows:[],errors:[]}
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
const start=Date.now()
async function save(){
 report.elapsed=(Date.now()-start)/1000
 await writeFile(root+channel+(quick?'-smoke':'-route')+'.json',JSON.stringify(report,null,2))
}
try{
 await page.addInitScript(()=>{
  window.tasks=[]
  new PerformanceObserver(list=>{for(const t of list.getEntries())tasks.push([t.startTime,t.duration])}).observe({type:'longtask',buffered:true})
  // Account for allocated buffers and immutable texture mip levels without synchronous GL readbacks.
  const gl=WebGL2RenderingContext.prototype,bytes=new WeakMap(),bound=new Map()
  window.liveBytes=0
  function count(object,size){
   if(!object)return
   window.liveBytes+=size-(bytes.get(object)||0)
   bytes.set(object,size)
  }
  for(const name of ['bindBuffer','bindTexture','bufferData','texStorage2D','deleteTexture','deleteBuffer']){
   const base=gl[name]
   gl[name]=function(...args){
    const [target,data,format,w,h]=args
    if(name.startsWith('bind'))bound.set(target,data)
    else if(name==='bufferData')count(bound.get(target),typeof data==='number'?data:data.byteLength)
    else if(name==='texStorage2D'){
     let size=0
     for(let i=0;i<data;i++)size+=Math.max(w>>i,1)*Math.max(h>>i,1)
     count(bound.get(target),size*(format===gl.RGBA32F?16:format===gl.RGBA16F?8:4))
    }else count(target,0)
    return base.apply(this,args)
   }
  }
 })
 await page.goto(pathToFileURL(file).href+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>5)
 report.device=await page.evaluate(()=>{
  const gl=rideReview.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
  window.samples=Math.max(1,gl.getParameter(gl.SAMPLES))
  return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',samples,ready:rideReview.ms,dpr:devicePixelRatio}
 })
 console.log(report.device)
 await page.keyboard.press('x')
 const t0=Date.now()
 for(const preset of presets){
  await page.setViewportSize(preset==='high'?{width:1920,height:1080}:{width:1280,height:720})
  await page.evaluate(p=>{
   const q=document.querySelector('#quality')
   q.value=p;q.dispatchEvent(new Event('change',{bubbles:true}))
  },preset)
  for(let rep=0;rep<=(quick?1:3);rep++){
   const seconds=quick?(rep?12:4):rep?90:15
   const row=await page.evaluate(async({B,efforts,seconds})=>{
    const r=rideReview,h=r.h,renderer=r.renderer,canvas=renderer.domElement
    const $=id=>document.getElementById(id),click=id=>$(id).click()
    const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
    const tap=code=>{key(code,true);key(code,false)}
    const next=()=>new Promise(requestAnimationFrame)
    const dt=[],sizes=[],parts={},seen=new Set()
    let previous=0,calls=0,triangles=0,peak=0,shape='',phase=''
    function sample(t){
     if(previous)dt.push(t-previous)
     previous=t
     const info=renderer.info.render,w=canvas.width,height=canvas.height
     const size=w+'×'+height
     if(size!==shape){sizes.push([dt.length,size,renderer.shadowMap.enabled]);shape=size}
     peak=Math.max(peak,liveBytes+w*height*(8*samples+4))
     calls=Math.max(calls,info.calls)
     triangles=Math.max(triangles,info.triangles)
     if(phase){
      const part=parts[phase]??={calls:0,triangles:0,frames:0}
      part.calls=Math.max(part.calls,info.calls);part.triangles=Math.max(part.triangles,info.triangles);part.frames++
     }
    }
    const dropped=r.clock.dropped
    r.store.change(p=>{p.mount=0})
    r.setSeed(43);click('raceEntry')
    for(let i=0;!r.race;i++){if(i>480)throw Error('race did not start');await next()}
    const start=await next()
    let t=start,turns=0,riverTurns=0
    const elapsed=()=> (t-start)/1000
    phase='race';key('KeyW',true)
    while(elapsed()<seconds*.5){
     t=await next();sample(t)
     for(const [s,act] of efforts)if(!seen.has(s)&&s-r.race.player.s<h.speed*.52){
      seen.add(s);tap(act==='jump'?'Space':'KeyE')
     }
    }
    const raceMetres=Math.round(r.race.player.s)
    key('KeyW',false);click('free');tap('KeyR')
    phase='bridge'
    Object.assign(h,{x:0,z:-B+17,speed:10,yaw:0})
    key('KeyW',true)
    while(elapsed()<seconds*.72){
     t=await next();sample(t)
     if(turns%2===0?-h.z>B+17:-h.z<B-17){turns++;h.yaw=turns%2?Math.PI:0;r.view.center()}
    }
    key('KeyW',false)
    r.store.change(p=>{p.seals=[1,2,3,4];p.mount=3;p.owned=[0,1,2,3];p.ground='bank'})
    r.mystery.restore();r.mystery.perform(true)
    if(!r.mystery.ford.active)throw Error('ford not active')
    phase='ford'
    key('KeyW',true)
    let far=0
    while(elapsed()<seconds){
     t=await next();sample(t);far=Math.max(far,-h.z)
     if(riverTurns%2===0?h.z< -94:h.z> -4){riverTurns++;h.yaw=riverTurns%2?Math.PI:0}
    }
    key('KeyW',false);r.mystery.leave()
    const sorted=[...dt].sort((a,b)=>a-b),pct=q=>+sorted[Math.ceil(q*sorted.length)-1].toFixed(2)
    const stalls=dt.filter(d=>d>50)
    return {seconds:elapsed(),frames:dt.length,fps:+(1000*dt.length/dt.reduce((a,b)=>a+b,0)).toFixed(2),
     p50:pct(.5),p95:pct(.95),p99:pct(.99),over50:stalls.length,over100:stalls.filter(d=>d>100).length,
     longest:pct(1),longTasks:tasks.filter(a=>a[0]>=start&&a[0]<t),dropped:r.clock.dropped-dropped,
     calls,triangles,estimatedMiB:+(peak/1048576).toFixed(2),sizes,parts,raceMetres,turns,riverTurns,fordMetres:Math.round(far),
     resources:{...renderer.info.memory},audio:r.audio.played}
   },{B,efforts:sprint.efforts,seconds})
   report.rows.push({preset,rep,...row})
   console.log(preset,rep,row.fps,row.p95,row.p99,row.calls,row.triangles,row.estimatedMiB,row.raceMetres,row.turns,row.fordMetres)
   await save()
  }
 }
 if(!quick&&presets.length===4){
  // Keep this renderer in repeated play for a full 20 minutes, independent of boot time.
  await page.locator('#raceEntry').click()
  await page.keyboard.down('w')
  await page.waitForTimeout(Math.max(1000,1201000-(Date.now()-t0)))
  report.soakSeconds=(Date.now()-t0)/1000
  report.end=await page.evaluate(()=>({tick:rideReview.race.tick,frames:rideReview.frames,canvases:document.querySelectorAll('canvas').length,paused:rideReview.session.paused}))
  assert.ok(report.end.tick> -180&&!report.end.paused&&report.end.canvases===1)
 }
 assert.deepEqual(report.errors,[])
}finally{await save();await browser.close()}
