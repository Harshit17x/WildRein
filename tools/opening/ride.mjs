import {chromium} from '@playwright/test'
import {pilot} from '../pilot.mjs'
import {writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const which=process.argv[2]||'chrome'
const browser=await chromium.launch({channel:which})
const touch=which==='msedge'||process.argv.includes('--touch')
const dir='review/P09.4/',prefix=dir+(touch?'touch-':'')
try{
 const page=await browser.newPage({offline:true,hasTouch:touch,viewport:touch?{width:800,height:450}:{width:1152,height:648}})
 const errors=[],rows=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(pathToFileURL('output/Wildrein-Phase-9.4.html').href+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>4)
 if(touch){
  await page.locator('#pause').tap()
  await page.locator('[data-page="controlsPage"]').tap()
  await page.locator('#mirror').check()
  await page.locator('[data-page="soundPage"]').tap()
  await page.locator('#hudSize').selectOption('115')
  await page.locator('#resume').tap()
 }
 await page.addScriptTag({content:"window.driver=("+pilot.toString()+")()"})
 await page.evaluate(touch=>{
  window.stopAt=0;window.action=''
  const r=rideReview
  r.clock.advance=(_,step)=>{
   for(let i=0;i<15&&!window.action&&r.h.distance<stopAt&&!r.trail.complete;i++){
    const c=driver(r.h)
    if(touch&&(c.jump||c.duck)){window.action=c.jump?'jump':'duck';break}
    if(!touch)for(const [code,on] of [['Space',c.jump],['KeyE',c.duck]])window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
    step()
   }
   return 1
  }
 },touch)
 const cd=await page.context().newCDPSession(page)
 const point=async selector=>{
  const a=await page.locator('#'+selector).boundingBox()
  const stick=selector==='stick'
  return {id:stick?1:2,x:a.x+a.width*.5,y:a.y+a.height*.5-(stick?40:0)}
 }
 const send=(type,...touchPoints)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints})
 const left=touch?await point('stick'):null
 if(touch)await send('touchStart',left)
 else await page.keyboard.down('w')
 const snapshot=()=>page.evaluate(()=>{
  const r=rideReview,{h,trail,store}=r
  return {x:h.x,z:h.z,tick:h.tick,speed:h.speed,d:h.distance,leg:trail.leg,clean:trail.clean,ground:store.p.ground,
   days:store.p.book.days,ribbon:store.p.book.ribbon,best:store.p.book.trail,
   marks:store.p.bonds[0].length,revision:store.p.revision,tip:document.querySelector('#direction').textContent}
 })
 for(const [d,name] of [[158,'rail'],[288,'mill'],[317,'turn'],[352,'sweep'],[382,'gate'],[416,'orchard'],[444,'descent'],[463,'junction'],[492,'homeward'],[703,'approach'],[725,'line'],[999,'finish']]){
  await page.evaluate(d=>window.stopAt=d,d)
  for(;;){
   await page.waitForFunction(()=>window.action||rideReview.h.distance>=stopAt||rideReview.trail.complete,null,{timeout:32000})
   const action=await page.evaluate(()=>window.action)
   if(!action)break
   const right=await point(action)
   await send('touchStart',left,right)
   await send('touchEnd',right)
   await page.evaluate(()=>window.action='')
  }
  await page.waitForTimeout(145)
  rows.push(await snapshot())
  if([158,317,382,999].includes(d))await page.screenshot({path:prefix+name+'.jpg',quality:90})
 }
 const end=await snapshot()
 console.log(end)
 assert.equal(end.z,0);assert.equal(end.speed,0);assert.equal(end.clean,8)
 assert.equal(end.marks,15);assert.equal(end.ground,'rise')
 assert.ok(await page.locator('#home').isVisible())
 for(const code of ['Escape','g','p','t','v','b'])await page.keyboard.press(code)
 await page.waitForTimeout(350)
 assert.deepEqual(await snapshot(),end)
 if(touch)await send('touchEnd',left)
 else await page.keyboard.up('w')
 if(touch)await page.locator('#homeAgain').tap()
 else await page.locator('#homeMap').click()
 if(!touch){await page.locator('#atlas').waitFor();await page.locator('#fold').click()}
 assert.equal((await snapshot()).d,0)
 await page.reload()
 await page.waitForFunction(()=>window.rideReview?.frames>3)
 const fresh=await snapshot()
 assert.equal(fresh.marks,15);assert.equal(fresh.d,0)
 assert.equal(end.days,1);assert.equal(end.best,8);assert.equal(fresh.ribbon,0)
 assert.deepEqual(errors,[])
 await writeFile(prefix+'ride.json',JSON.stringify({browser:browser.version(),rows,fresh,errors},null,2))
}finally{await browser.close()}
