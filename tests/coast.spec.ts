import {test,expect} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const url=pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+'?review'
test('Daybreak · two tides, interrupted ride, shutters, letter and return',async({page})=>{
 test.setTimeout(165000)
 const errors:string[]=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.log(e.text())}})
 await page.context().setOffline(true)
 const click=async(id:string)=>page.locator('#'+id).click()
 const photo=async(name:string)=>{
  const bytes=await page.screenshot({quality:88,type:'jpeg'})
  if(['port','high','hull','deck','tower'].includes(name)){
   // Measure the presented JPEG, excluding the HUD and any edge vignette.
   const visible=await page.evaluate(async url=>{
    const img=new Image();img.src=url;await img.decode()
    const sample=document.createElement('canvas'),c=sample.getContext('2d')!
    c.drawImage(img,64,36,172,84)
    const data=c.getImageData(96,60,108,36).data
    let n=0
    for(let i=0;i<data.length;i+=4)if(data[i]+data[i+1]+data[i+2]>75)n++
    return n/(data.length/4)
   },'data:image/jpeg;base64,'+bytes.toString('base64'))
   expect(visible,name+' world disappeared').toBeGreaterThan(.35)
  }
  await writeFile('.cache/qa/coast-'+name+'.jpg',bytes)
 }
 const key=async(k:string)=>page.keyboard.press(k)
 async function enter(){
  await page.goto(url)
  await page.waitForFunction(()=>(window as any).rideReview?.frames>3)
  await key('v')
  await click('coastTravel')
  await expect(page.locator('#game')).toHaveClass(/coasting/)
  await page.evaluate(()=>{
   const r=(window as any).rideReview,advance=r.clock.advance.bind(r.clock)
   r.clock.advance=(dt:number,step:()=>void)=>{
    if(!r.coast||!r.fast)return advance(dt,step)
    for(let i=0;i<95;i++){
     step()
     if(r.coast.done||(r.coast.atClue(r.h)&&r.h.speed<1)){r.fast=false;break}
    }
    return 1
   }
  })
 }
 async function run(){
  await page.keyboard.down('w')
  await page.evaluate(()=>{(window as any).rideReview.fast=true})
  await page.waitForFunction(()=>!(window as any).rideReview.fast,undefined,{timeout:48000})
  await page.keyboard.up('w')
 }
 await enter()
 await photo('port')
 await run()
 await expect(page.locator('#bayAction')).toContainText('brass')
 await photo('hull')
 await key('e')
 await click('acceptMark')
 await expect(page.locator('#acceptMark')).toContainText('backwards')
 await click('adjust');await click('acceptMark')
 await photo('chart')
 await expect(page.locator('#shipsPapers')).toContainText('Thirteen')
 await click('returnFork')
 await click('bayAction')
 await expect(page.locator('#distance')).toHaveText('High tide')
 await page.waitForFunction(()=>!(window as any).rideReview.renderer.domElement.getAnimations().length)
 await page.evaluate(()=>new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
 await photo('high')
 await run()
 await photo('deck')
 await key('e');await click('adjust');await click('adjust');await click('acceptMark')
 await expect(page.locator('#shipsPapers')).toContainText('apology')
 await page.reload()
 await enter()
 await key('v')
 await expect(page.locator('#bayChapter')).toHaveText('A light for home')
 await click('returnFork')
 await run()
 await expect(page.locator('#bayAction')).toContainText('reply')
 await page.evaluate(()=>{
  const r=(window as any).rideReview,advance=r.clock.advance.bind(r.clock)
  r.clock.advance=(dt:number,step:()=>void)=>{
   if(!r.coast||r.coast.finish<0||r.h.tick-r.coast.finish>286)return advance(dt,step)
   for(let i=0;i<25;i++)step()
   return 1
  }
 })
 await page.waitForFunction(()=>{const r=(window as any).rideReview;return r.h.tick-r.coast.finish>286})
 await photo('tower')
 await click('bayAction')
 await expect(page.locator('#shipsPapers')).toContainText('Wren')
 await expect(page.locator('#shipsPapers')).toContainText('Sienna')
 await photo('reply')
 await click('backValley')
 await expect(page.locator('#game')).not.toHaveClass(/coasting/)
 await key('v');await click('coastTravel')
 await key('v')
 await expect(page.locator('#bayChapter')).toHaveText('A letter for Kit')
 await click('backValley')
 expect(errors).toEqual([])
})

test('Touch · returning rider, high tide first, chart and dry recovery',async({browser})=>{
 test.setTimeout(95000)
 const page=await browser.newPage({hasTouch:true,viewport:{width:844,height:390},reducedMotion:'reduce'})
 try{
  const tap=(id:string)=>page.locator('#'+id).tap()
  await page.context().setOffline(true)
  await page.goto(url)
  await page.waitForFunction(()=>(window as any).rideReview?.frames>2)
  await page.evaluate(()=>(window as any).rideReview.store.change((p:any)=>{
   p.coast={post:1,high:false,marks:0}
   p.saddle={post:3,partner:0}
   p.delivery={partner:0,won:false,waited:true,splits:[20,40,70],lens:1}
  }))
  await tap('valleyMap');await tap('coastTravel');await tap('bayAction')
  await expect(page.locator('#distance')).toHaveText('High tide')
  await page.screenshot({path:'.cache/qa/coast-touch.jpg'})
  await tap('valleyMap')
  await expect(page.locator('#shipsPapers')).toContainText('Foals first')
  await tap('returnFork')
  await expect(page.locator('#destination')).toHaveText('Bell Lookout')
  await tap('bayAction')
  await expect(page.locator('#distance')).toHaveText('Low tide')
  await tap('valleyMap');await tap('backValley')
  await expect(page.locator('#game')).not.toHaveClass(/coasting/)
 }finally{await page.close()}
})

test('The skiff and lens remember different horses across return rides',async({page})=>{
 test.setTimeout(120000)
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.context().setOffline(true)
 await page.goto(url)
 await page.waitForFunction(()=>(window as any).rideReview?.frames>3)
 await page.evaluate(()=>(window as any).rideReview.store.change((p:any)=>{
  p.names[0]='Clover';p.owned=[0,1];p.saddle={partner:0,post:3}
  p.coast={post:1,high:false,marks:3,lit:1}
 }))
 const tap=(id:string)=>page.locator('#'+id).click()
 const memory:number[][]=[]
 for(let i=0;i<4;i++){
  await page.keyboard.press('v');await tap('coastTravel')
  await expect(page.locator('#destination')).toHaveText('Bell Lookout')
  if(i===0){
   // Isolate the optional encounter on the beach. The main story test rides the whole route.
   await page.evaluate(()=>{
    const r=(window as any).rideReview
    Object.assign(r.h,{x:48,z:-129,y:r.coast.ground.sampleSupport(48,-129).height})
   })
   await expect(page.locator('#bayAction')).toContainText('Inspect the skiff')
   await page.screenshot({path:'.cache/qa/coast-skiff.jpg'})
   await tap('bayAction')
   await expect(page.locator('#shipsPapers')).toContainText('Clover knew')
  }else{
   await page.keyboard.press('v')
   await expect(page.locator('#shipsPapers')).toContainText('Alba brought')
   await expect(page.locator('#shipsPapers')).toContainText('Clover knew')
  }
  await tap('backValley')
  await expect(page.locator('#game')).not.toHaveClass(/coasting/)
  memory.push(await page.evaluate(()=>{
   const m=(window as any).rideReview.renderer.info.memory
   return [m.geometries,m.textures]
  }))
 }
 expect(memory.at(-1)![0]).toBeLessThanOrEqual(memory[1][0]+3)
 expect(memory.at(-1)![1]).toBeLessThanOrEqual(memory[1][1]+3)
 await page.keyboard.press('b')
 await page.locator('[data-tab="2"]').click()
 await expect(page.locator('#barn')).toContainText('Alba lit the fourth lamp')
 await page.screenshot({path:'.cache/qa/coast-stable.jpg'})
 expect(errors).toEqual([])
})

