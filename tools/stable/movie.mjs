import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir='review/P06/'
const {earned,worn}=JSON.parse(await readFile(dir+'progression.json','utf8'))
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(save=>{
  localStorage.setItem('wildrein.stable.guest',JSON.stringify(save))
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(dest,...rest){
   if(dest===this.context.destination){
    window.mix=this.context.createMediaStreamDestination()
    connect.call(this,mix)
   }
   return connect.call(this,dest,...rest)
  }
 },{primary:worn,backup:earned})
 await page.goto(pathToFileURL('output/Wildrein-Phase-6.html').href+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>5)
 await page.keyboard.press('b')
 await page.locator('#barn').waitFor()
 await page.waitForTimeout(550)
 await page.evaluate(()=>{
  // Read the actual bay immediately after WebGL submits. Exclude the ledger area.
  const renderer=rideReview.renderer,render=renderer.render
  const target=document.createElement('canvas')
  target.width=896;target.height=720
  const ctx=target.getContext('2d',{alpha:false})
  const stream=target.captureStream(30)
  stream.addTrack(mix.stream.getAudioTracks()[0])
  window.chunks=[]
  const rec=window.rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:2400000})
  rec.ondataavailable=e=>chunks.push(e.data)
  let last=-1
  renderer.render=function(...args){
   render.apply(this,args)
   const t=performance.now()
   if(t-last>24){
    ctx.drawImage(renderer.domElement,384,0,896,720,0,0,896,720)
    last=t
   }
  }
  rec.start(1000)
 })
 const click=selector=>page.locator(selector).click()
 await click('#callHorse')
 await page.waitForTimeout(1500)
 await click('#autoSpin')
 for(const id of [0,1,2,3]){
  await page.waitForTimeout(4600)
  await click('[data-horse="'+id+'"]')
 }
 await click('#autoSpin')
 await click('#callHorse')
 await page.waitForTimeout(4000)
 const data=await page.evaluate(async()=>{
  await new Promise(resolve=>{rec.onstop=resolve;rec.stop()})
  return new Promise(resolve=>{
   const reader=new FileReader()
   reader.onload=()=>resolve(reader.result.split(',')[1])
   reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
  })
 })
 assert.deepEqual(errors,[])
 await writeFile(dir+'stable.webm',Buffer.from(data,'base64'))
}finally{await browser.close()}
