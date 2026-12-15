// The normal Playwright Page keeps focus emulation on. Create an independent
// temporary Chromium context through the same browser pipe to observe tab events.
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const channel=process.argv[2]||'chrome'
const browser=await chromium.launch({channel})
try{
 const cd=await browser.newBrowserCDPSession()
 const {browserContextId}=await cd.send('Target.createBrowserContext',{disposeOnDetach:true})
 const tab=async()=> (await cd.send('Target.createTarget',{url:'about:blank',browserContextId})).targetId
 const targetId=await tab()
 const {sessionId}=await cd.send('Target.attachToTarget',{targetId,flatten:false})
 let id=0
 const send=(method,params={})=>new Promise((resolve,reject)=>{
  const call=++id
  const timeout=setTimeout(()=>{cd.off('Target.receivedMessageFromTarget',receive);reject(Error(method+' timeout'))},20000)
  function receive(data){
   if(data.sessionId!==sessionId)return
   const packet=JSON.parse(data.message)
   if(packet.id!==call)return
   clearTimeout(timeout)
   cd.off('Target.receivedMessageFromTarget',receive)
   if(packet.error)reject(Error(packet.error.message))
   else resolve(packet.result)
  }
  cd.on('Target.receivedMessageFromTarget',receive)
  cd.send('Target.sendMessageToTarget',{sessionId,message:JSON.stringify({method,params,id:call})}).catch(reject)
 })
 const evaluate=async expression=>{
  const {result,exceptionDetails}=await send('Runtime.evaluate',{expression,returnByValue:true})
  if(exceptionDetails)throw Error(result.description)
  return result.value
 }
 const until=async expression=>{
  for(let i=0;i<140;i++){
   if(await evaluate(expression))return
   await wait(150)
  }
  throw Error(expression)
 }
 await send('Runtime.runIfWaitingForDebugger')
 await send('Page.navigate',{url:pathToFileURL('output/Wildrein-Phase-8.html').href+'?review'})
 await cd.send('Target.activateTarget',{targetId})
 await until('window.rideReview?.frames>3')
 await evaluate(`window.tabEvents=[]
 for(const name of ['blur','focus','visibilitychange'])
  window.addEventListener(name,e=>tabEvents.push([e.type,document.visibilityState,document.hasFocus()]),true)`)
 const press=type=>send('Input.dispatchKeyEvent',{type,code:'KeyW',key:'w',windowsVirtualKeyCode:87})
 await press('keyDown')
 await until('rideReview.h.speed>2')
 const status=()=>evaluate(`({events:tabEvents,hidden:document.hidden,tick:rideReview.h.tick,
  paused:rideReview.session.paused,quiet:rideReview.audio.paused,menu:document.getElementById('settings').open})`)
 const other=await tab()
 await cd.send('Target.activateTarget',{targetId:other})
 await wait(450)
 const away=await status()
 await wait(600)
 const still=await status()
 await cd.send('Target.activateTarget',{targetId})
 await wait(400)
 await press('keyUp')
 const back=await status()
 await evaluate("document.getElementById('resume').click()")
 await wait(600)
 const ride=await status()
 const data={away,still,back,ride}
 console.log(data)
 await writeFile('review/P08/'+channel+'-tabs.json',JSON.stringify(data,null,2))
 assert.ok(away.hidden&&away.quiet&&away.menu&&away.paused)
 assert.equal(away.tick,still.tick)
 assert.equal(away.tick,back.tick)
 assert.ok(!back.hidden&&back.menu&&back.paused)
 assert.ok(!ride.menu&&!ride.paused&&!ride.quiet&&ride.tick>back.tick)
}finally{await browser.close()}
