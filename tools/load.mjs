import {chromium} from '@playwright/test'
import {preview} from 'vite'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const host='127.0.0.1',root='review/P08/'
await mkdir(root,{recursive:true})
const server=await preview({base:'/wildrein/',preview:{host,port:0}})
const channel=process.argv[2]||'chrome'
const browser=await chromium.launch({channel})
const rows=[],errors=[]
try{
 for(const down of [10,5])for(let i=1;i<=5;i++){
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',e=>errors.push(e.message))
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,
   downloadThroughput:down*125000,uploadThroughput:250000})
  await page.addInitScript(()=>{
   addEventListener('keydown',e=>{
    if(e.code==='KeyW')performance.mark('first-input')
   },{capture:true,once:true})
   const observe=()=>{
    if(window.rideReview?.h.speed>0)performance.mark('first-motion')
    else requestAnimationFrame(observe)
   }
   requestAnimationFrame(observe)
  })
  await page.goto(server.resolvedUrls.local[0]+'?review')
  await page.waitForFunction(()=>performance.getEntriesByName('ride-ready').length>0)
  await page.keyboard.down('w')
  await page.waitForFunction(()=>performance.getEntriesByName('first-motion').length>0)
  const record=await page.evaluate(()=>{
   const timing=mark=>Math.round(performance.getEntriesByName(mark)[0].startTime)
   const resources=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
    .map(r=>({resource:new URL(r.name).pathname,encoded:r.encodedBodySize,transfer:r.transferSize,raw:r.decodedBodySize,
     start:Math.round(r.startTime),end:Math.round(r.responseEnd)}))
   const bytes=resources.reduce((sum,r)=>sum+r.encoded,0)
   return {ready:timing('ride-ready'),input:timing('first-input'),response:timing('first-motion'),bytes,resources}
  })
  rows.push({down,i,...record})
  console.log(down,i,record.ready,record.input,record.response,record.bytes)
  await page.close()
 }
 const medians=[10,5].map(rate=>{
  const runs=rows.filter(r=>r.down===rate).sort((a,b)=>a.response-b.response)
  return {rate,medianResponse:runs[2].response,slowestResponse:runs[4].response}
 })
 console.log(medians)
 await writeFile(root+channel+'-boot.json',JSON.stringify({method:'Chromium CDP, independent contexts, cache disabled, 80 ms latency, units ms and bytes',browser:browser.version(),medians,rows,errors},null,2))
 assert.deepEqual(errors,[])
 assert.ok(medians[0].medianResponse<10000&&medians[0].slowestResponse<12000)
 assert.ok(rows.every(r=>r.bytes>100000&&r.bytes<=4e6))
}finally{
 await browser.close()
 await server.close()
}
