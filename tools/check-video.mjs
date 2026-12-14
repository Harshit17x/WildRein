import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {writeFile,stat} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome'})
const race=process.argv.includes('--sprint')
const river=process.argv.includes('--river')
const stable=process.argv.includes('--stable')
const path=stable?'review/P06/stable.webm':river?'review/P05/bellwater.webm':race?'review/P04/sprint.webm':'review/P03/ride.webm'
try{
 const page=await browser.newPage()
 await page.route('http://127.0.0.1/ride.webm',route=>route.fulfill({path,contentType:'video/webm',headers:{'access-control-allow-origin':'*'}}))
 const checks=await page.evaluate(async()=>{
  const bytes=await (await fetch('http://127.0.0.1/ride.webm')).arrayBuffer()
  const clip=new Blob([bytes],{type:'video/webm'})
  const video=document.createElement('video')
  video.src=URL.createObjectURL(clip)
  video.muted=true
  document.body.appendChild(video)
  await video.play()
  const canvas=document.createElement('canvas')
  canvas.width=80;canvas.height=45
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  let previous
  const samples=[]
  for(const seconds of [1,5,11,18,22]){
   await new Promise(resolve=>{
    video.onseeked=resolve
    video.currentTime=seconds
   })
   ctx.drawImage(video,0,0,80,45)
   const data=ctx.getImageData(0,0,80,45).data
   let delta=0,luma=0
   for(let i=0;i<data.length;i+=4){
    if(previous)delta+=Math.abs(data[i+1]-previous[i+1])
    luma+=data[i+1]
   }
   samples.push([video.currentTime,Math.round(luma/3600),Math.round(delta/3600)])
   previous=data
  }
  const audio=await new OfflineAudioContext(2,48000,48000).decodeAudioData(bytes)
  let peak=0,power=0
  const a=audio.getChannelData(0)
  for(const v of a){peak=Math.max(peak,Math.abs(v));power+=v*v}
  return {width:video.videoWidth,height:video.videoHeight,samples,channels:audio.numberOfChannels,
    duration:audio.duration,sampleRate:audio.sampleRate,peak,rms:Math.sqrt(power/a.length)}
 })
 checks.bytes=(await stat(path)).size
 console.log(checks)
 await writeFile(stable?'review/P06/movie-check.json':river?'review/P05/movie-check.json':race?'review/P04/movie-check.json':'review/P03/movie-check.json',JSON.stringify(checks,null,2))
 assert.ok(checks.width>=896&&checks.height>=504)
 assert.ok(checks.samples.slice(1).every(s=>s[1]>10&&s[2]>3))
 assert.ok(checks.duration>21&&checks.rms>.001)
}finally{await browser.close()}
