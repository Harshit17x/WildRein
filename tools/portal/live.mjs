// Official SDK on localhost, no ad requests, test context only.
import {chromium} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
import serve,{manifest} from './serve.mjs'
const close=await serve()
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const log={sha256:manifest.sha256,errors:[],external:[]}
 page.on('pageerror',e=>log.errors.push(e.message))
 page.on('requestfailed',r=>console.log(r.url().split('?')[0],r.failure()))
 page.on('request',r=>{if(r.url().startsWith('https:'))log.external.push(new URL(r.url()).hostname)})
 await page.goto('http://127.0.0.1:45129/preview/wildrein/?muteAudio=true')
 await page.locator('canvas[aria-label]').waitFor()
 log.sdk=await page.evaluate(()=>window.CrazyGames?.SDK?.environment)
 log.warning=await page.locator('#saveState').textContent()
 console.log(log)
 if(log.sdk!=='local'||log.warning)throw Error('SDK unavailable')
 await page.keyboard.press('m')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>4)
 await page.keyboard.up('w')
 await page.keyboard.press('p')
 await page.locator('#resume').click()
 await page.reload()
 await page.locator('canvas[aria-label]').waitFor()
 log.restored=await page.locator('#mute').getAttribute('aria-label')
 if(log.restored!=='Enable audio'||log.errors.length)throw Error(JSON.stringify(log))
 console.log(log)
 await page.close()
 log.iframe=[]
 for(const rate of [10,5]){
  const p=await browser.newPage({viewport:{width:1024,height:600}})
  p.on('pageerror',e=>log.errors.push(e.message))
  await p.route('http://127.0.0.1:45129/host.html',route=>route.fulfill({contentType:'text/html',body:'<html></html>'}))
  await p.goto('http://127.0.0.1:45129/host.html')
  const cd=await p.context().newCDPSession(p)
  await cd.send('Network.enable')
  await cd.send('Network.setCacheDisabled',{cacheDisabled:true})
  await cd.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:rate*125000,uploadThroughput:125000})
  await p.setContent('<style>body{margin:0}</style><iframe style="border:0" width="1024" height="576" src="http://127.0.0.1:45129/preview/wildrein/"></iframe>',{waitUntil:'domcontentloaded'})
  const f=p.frames()[1]
  await f.locator('canvas[aria-label]').waitFor()
  await f.locator('#mute').focus()
  await p.keyboard.down('w')
  await f.waitForFunction(()=>Number(document.getElementById('speed').textContent)>0)
  await p.keyboard.up('w')
  const sample=await f.evaluate(()=>({ready:Math.round(performance.getEntriesByName('ride-ready')[0].startTime),
   move:Math.round(performance.now()),env:window.CrazyGames?.SDK?.environment,warning:document.getElementById('saveState').textContent,
   horses:performance.getEntriesByType('resource').filter(x=>x.name.endsWith('.glb.gz')).length}))
  console.log(rate,sample)
  if(sample.horses!==1||sample.env!=='local'||sample.warning||log.errors.length)throw Error('Embedded SDK test failed')
  log.iframe.push({rate,...sample})
  await p.close()
 }
 const dir=process.env.WILDREIN_CANDIDATE==='1'?'.cache/portal/candidate':'review/P09'
 await writeFile(dir+'/sdk-local.json',JSON.stringify(log,null,2)+'\n')
}finally{await browser.close();await close()}
