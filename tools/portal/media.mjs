// Direct captures of the game at 60 simulation ticks and 30 displayed frames per second.
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir='output/P09/media/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const [name,width,height] of [['landscape',1920,1080],['portrait',1080,1620],['square',800,800]]){
  const page=await browser.newPage({offline:true,viewport:{width,height}})
  page.on('pageerror',console.error)
  await page.goto(pathToFileURL('output/Wildrein-Phase-9.html').href+'?review')
  await page.waitForFunction(()=>window.rideReview?.frames>1)
  await page.evaluate(()=>{
   const r=rideReview
   r.clock.advance=()=>1
   const quality=document.querySelector('#quality')
   quality.value='high';quality.onchange()
   r.renderer.setSize(innerWidth,innerHeight,false)
   r.view.fov=innerWidth<innerHeight?75:62
   document.querySelector('#raceEntry').click()
  })
  await page.waitForFunction(()=>window.rideReview?.race)
  await page.addStyleTag({content:'#game>*:not(canvas){display:none!important}canvas{cursor:none}'})
  await page.evaluate(()=>{
   const r=rideReview,race=r.race,renderer=r.renderer
   let job=null,now=performance.now()
   window.requestAnimationFrame=cb=>{window.draw=cb;return 1}
   let jump=false
   function key(code,on){window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))}
   key('KeyW',true)
   r.clock.advance=(_,step)=>{
    if(!job)return 1
    let i=0
    while(i++<job.ticks||race.player.s<job.target){
     if(i>4500)throw Error('Unreachable cut')
     const s=race.player.s
     const takeoff=[108,493].some(n=>n-s<5.5&&n-s>1)
     if(takeoff!==jump)key('Space',jump=takeoff)
     key('KeyE',s>257&&s<269)
     step()
    }
    return 1
   }
   window.shoot=(ticks,target=0,image=true)=>{
    job={ticks,target}
    now+=1000/30
    window.draw(now)
    job=null
    return image?renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]:[race.player.s,race.player.clears,race.player.misses]
   }
   window.ready=()=>!!window.draw
  })
  await page.waitForFunction(()=>window.ready(),null,{polling:50})
  await page.evaluate(()=>{
   shoot(1,27,false)
   for(let i=0;i<12;i++)shoot(2,0,false)
   const title=document.createElement('div')
   title.id='mast'
   title.style.cssText='position:absolute;inset:0;text-align:center;padding-top:4.1vh;background:linear-gradient(#14254173,transparent 34%);color:#fff3cb;pointer-events:none'
   const size=Math.min(innerWidth*.169,innerHeight*.201)
   title.innerHTML=`<div style="display:inline-block;transform:skewX(-8deg) scaleX(.92);font:bold ${size}px/1 Georgia,serif;letter-spacing:-.056em;-webkit-text-stroke:.041em #321f19;paint-order:stroke;text-shadow:0 .032em #b55f30,0 .056em #321f19,0 .08em .14em #281710b0">Wildrein</div>
   <svg style="margin:-.3vh auto 0;display:block;width:${size*3.95}px" viewBox="0 0 640 37"><path fill="#ffc265" stroke="#442112" stroke-width="3" d="M14 18L293 12L304 18L293 24ZM626 18L347 12L336 18L347 24ZM320 2L336 18L320 34L304 18Z"/></svg>`
   document.body.append(title)
  })
  const cover=dir+name+'.png'
  if(name==='portrait'){
   const resize=await page.context().newCDPSession(page)
   const {data}=await resize.send('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width,height,scale:800/width}})
   const {writeFile}=await import('node:fs/promises')
   await writeFile(cover,Buffer.from(data,'base64'))
  }else await page.screenshot({path:cover})
  console.log(name,'cover')
  if(name!=='square'&&!process.argv.includes('--covers')){
   const coverFrame=await page.screenshot({type:'jpeg',quality:97})
   await page.evaluate(()=>document.getElementById('mast').remove())
   const ff=spawn('ffmpeg',['-loglevel','error','-y','-framerate','30','-f','image2pipe','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-crf','19','-maxrate','20M','-bufsize','24M','-pix_fmt','yuv420p','-movflags','+faststart',dir+name+'.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
   const exit=once(ff,'exit')
   for(let frame=0;frame<9;frame++)ff.stdin.write(coverFrame)
   for(let i=0;i<480;i++){
    if(i===232||i===352)console.log(await page.evaluate(s=>shoot(0,s,false),i===232?237:459))
    const frame=await page.evaluate(()=>shoot(2))
    if(!ff.stdin.write(Buffer.from(frame,'base64')))await once(ff.stdin,'drain')
   }
   ff.stdin.end()
   assert.equal((await exit)[0],0)
   const result=await page.evaluate(()=>shoot(0,0,false))
   assert.deepEqual(result.slice(1),[3,0])
   console.log(name,result)
  }
  await page.close()
 }
}finally{await browser.close()}
