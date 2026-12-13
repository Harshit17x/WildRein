// Replay the recorded saddle camera end to end and keep a timed frame sheet for review.
import {chromium} from '@playwright/test'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const root='review/P02/'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const webm=await readFile(root+'ride.webm')
 await page.route('http://127.0.0.1/ride.webm',r=>r.fulfill({body:webm,contentType:'video/webm',headers:{'access-control-allow-origin':'*'}}))
 const {url,stats}=await page.evaluate(async()=>{
  const movie=document.createElement('video')
  movie.muted=true
  movie.src=URL.createObjectURL(await (await fetch('http://127.0.0.1/ride.webm')).blob())
  document.body.append(movie)
  const sheet=document.createElement('canvas')
  sheet.width=1200;sheet.height=810
  const ctx=sheet.getContext('2d'),stats=[]
  for(const rate of [1,.25]){
   movie.currentTime=0;movie.playbackRate=rate
   const start=performance.now()
   let count=0,index=0
   const sample=(_,meta)=>{
    if(meta.mediaTime>=index+.5&&index<30){
     const x=240*(index%5),y=Math.floor(index/5)*135
     ctx.drawImage(movie,x,y,240,135)
     ctx.fillStyle='#17110bcc';ctx.fillRect(x,y,42,16)
     ctx.fillStyle='white';ctx.fillText(meta.mediaTime.toFixed(1)+' s',x+6,y+11)
     index++
    }
    count++;id=movie.requestVideoFrameCallback(sample)
   }
   let id=movie.requestVideoFrameCallback(sample)
   const end=new Promise((resolve,reject)=>{movie.onended=resolve;movie.onerror=reject})
   await movie.play();await end
   movie.cancelVideoFrameCallback(id)
   stats.push({rate,count,samples:index,duration:movie.currentTime,elapsed:(performance.now()-start)/1000})
  }
  return {url:sheet.toDataURL(),stats}
 })
 console.log(stats)
 await writeFile(root+'playback.png',Buffer.from(url.split(',')[1],'base64'))
 await writeFile(root+'playback.json',JSON.stringify(stats,null,2))
 assert.ok(stats.every(s=>s.samples===30&&s.count>300&&s.duration>=30&&Math.abs(s.elapsed*s.rate-s.duration)<2))
}finally{await browser.close()}
