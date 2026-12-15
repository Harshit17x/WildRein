// Capture the live WebGL canvas and Web Audio master together, without HUD.
import {chromium} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const channel=process.argv[2]||'chrome'
const dev=process.argv.includes('--dev')
const browser=await chromium.launch({channel})
try{
 const page=await browser.newPage({viewport:{width:1152,height:648},offline:!dev})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto((dev?'http://127.0.0.1:5173/':pathToFileURL('output/Wildrein-Neigh.html').href)+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>3)
 await page.keyboard.press('w')
 await page.evaluate(()=>{
  const r=rideReview,c=r.audio.context
  const destination=c.createMediaStreamDestination()
  r.audio.master.connect(destination)
  const stream=r.renderer.domElement.captureStream(30)
  stream.addTrack(destination.stream.getAudioTracks()[0])
  window.chunks=[]
  const recorder=window.recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:7000000})
  recorder.ondataavailable=e=>chunks.push(e.data)
  window.finished=new Promise(resolve=>recorder.onstop=resolve)
  window.calls=0
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer?.duration>2.2&&this.buffer.duration<2.35)calls++
   start.apply(this,args)
  }
  const old=r.clock.advance.bind(r.clock)
  r.clock.advance=(dt,step)=>old(dt,()=>{
   if(r.race?.tick===-99)dispatchEvent(new KeyboardEvent('keydown',{code:'KeyH'}))
   step()
  })
  recorder.start()
 })
 await page.keyboard.down('w')
 await page.keyboard.press('g')
 await page.waitForFunction(()=>rideReview.race?.tick>154)
 const sample=await page.evaluate(async()=>{
  recorder.stop()
  await finished
  const r=rideReview
  return {calls,boost:r.race.call.strong,distance:r.h.distance,codec:recorder.mimeType}
 })
 console.log({channel,dev,sample,errors})
 assert.deepEqual(errors,[])
 assert.equal(sample.calls,1)
 assert.ok(sample.boost)
 const data=await page.evaluate(async()=>{
  const b=new Uint8Array(await new Blob(chunks).arrayBuffer())
  let text=''
  for(let i=0;i<b.length;i+=16384)text+=String.fromCharCode(...b.subarray(i,i+16384))
  return btoa(text)
 })
 const raw='.cache/neigh-'+channel+'.webm'
 await writeFile(raw,Buffer.from(data,'base64'))
 if(!dev)execFileSync('ffmpeg',['-y','-loglevel','error','-i',raw,'-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','160k','-movflags','+faststart','review/Neigh/start.mp4'])
}finally{await browser.close()}
