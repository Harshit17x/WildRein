// Diagnostic unminified build for sampling. Never touch a release directory.
import {build,preview} from 'vite'
import {chromium} from '@playwright/test'
const outDir='.cache/loading-profile'
await build({build:{outDir,minify:false},logLevel:'error'})
const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:0}})
const b=await chromium.launch({channel:'chrome'})
try{
 const page=await b.newPage({viewport:{width:907,height:510}})
 const cd=await page.context().newCDPSession(page)
 await cd.send('Profiler.enable')
 await cd.send('Profiler.setSamplingInterval',{interval:250})
 const report=async name=>{
  const {profile:{nodes,samples,timeDeltas}}=await cd.send('Profiler.stop')
  const byId=new Map(nodes.map(n=>[n.id,n]))
  const own={},total={}
  for(const n of nodes)for(const id of n.children||[])byId.get(id).parent=n
  samples.forEach((id,i)=>{
   let node=byId.get(id)
   const seen=new Set()
   while(node){
    const f=node.callFrame.functionName||'#'+node.callFrame.lineNumber
    if(!seen.has(f)){
     if(!seen.size)own[f]=(own[f]||0)+timeDeltas[i]
     total[f]=(total[f]||0)+timeDeltas[i]
     seen.add(f)
    }
    node=node.parent
   }
  })
  for(const [k,v] of Object.entries({own,total}))console.log(name,k,Object.entries(v).sort((a,b)=>b[1]-a[1]).slice(0,32).map(([f,us])=>f+' '+Math.round(us/1000)).join(', '))
 }
 await cd.send('Profiler.start')
 await page.goto(server.resolvedUrls.local[0]+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>0)
 await report('start')
 await page.waitForFunction(()=>rideReview.frames>=25)
 await page.keyboard.press('w')
 await page.waitForFunction(()=>rideReview.audio.banks.size===14)
 await cd.send('Profiler.start')
 await page.keyboard.press('g')
 await page.waitForFunction(()=>rideReview.race?.tick>-177)
 await report('race')
}finally{await b.close();await server.close()}
