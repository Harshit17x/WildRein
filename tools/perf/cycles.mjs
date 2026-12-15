import {chromium} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const channel=process.argv[2]||'chrome'
const browser=await chromium.launch({channel})
const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
const rows=[],errors=[],root='review/P08/'
page.on('pageerror',e=>errors.push(e.message))
try{
 const cd=await page.context().newCDPSession(page)
 await cd.send('HeapProfiler.enable')
 await page.addInitScript(()=>{
  // Track retained GL stores for this stable loop. Textures use immutable allocations.
  const gl=WebGL2RenderingContext.prototype,stores=new WeakMap(),bindings=new Map()
  let unit=0
  window.bytes=0
  function set(o,n){
   if(o){window.bytes+=n-(stores.get(o)||0);stores.set(o,n)}
  }
  for(const name of ['activeTexture','bindTexture','texStorage2D','deleteTexture','bindBuffer','bufferData','deleteBuffer']){
   const f=gl[name]
   gl[name]=function(...args){
    const [target,n,format,w,h]=args
    if(name==='activeTexture')unit=target
    else if(name==='bindBuffer')bindings.set(target,n)
    else if(name==='bindTexture')bindings.set(target+'-'+unit,n)
    else if(name==='texStorage2D'){
     let pixels=0
     for(let i=0;i<n;i++)pixels+=Math.max(1,w>>i)*Math.max(1,h>>i)
     set(bindings.get(target+'-'+unit),pixels*(format===gl.RGBA32F?16:4))
    }else if(name==='bufferData')set(bindings.get(target),typeof n==='number'?n:n.byteLength)
    else set(target,0)
    return f.apply(this,args)
   }
  }
 })
 await page.goto(pathToFileURL('output/Wildrein-Phase-8.html').href+'?review')
 await page.locator('#pause').click()
 await page.locator('#quality').selectOption('balanced')
 await page.locator('#resume').click()
 const frame=async()=>page.evaluate(async()=>{for(let i=0;i<8;i++)await new Promise(requestAnimationFrame)})
 const snap=async()=>{
  await frame()
  await cd.send('HeapProfiler.collectGarbage')
  const {jsEventListeners,documents,nodes}=await cd.send('Memory.getDOMCounters')
  return {...await page.evaluate(()=>({bytes,...rideReview.renderer.info.memory,canvases:document.querySelectorAll('canvas').length})),jsEventListeners,documents,nodes}
 }
 for(let i=1;i<=10;i++){
  await page.locator('#visit').click()
  await page.locator('#callHorse').click()
  await page.locator('[data-tab="2"]').click()
  await page.locator('[data-tab="0"]').click()
  const stable=await snap()
  await page.locator('#rideNow').click()
  const valley=await snap()
  rows.push({i,stable,valley})
 }
 await writeFile(root+channel+'-cycles.json',JSON.stringify({rows,errors},null,2))
 for(const scene of ['stable','valley']){
  const a=rows[2][scene],b=rows[9][scene]
  console.log(scene,a,b)
  assert.equal(b.canvases,1);assert.equal(b.documents,a.documents)
  assert.ok(b.jsEventListeners<=a.jsEventListeners)
  assert.ok(a.bytes>0&&Math.abs(b.bytes/a.bytes-1)<=.05)
  assert.equal(b.geometries,a.geometries);assert.equal(b.textures,a.textures)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
