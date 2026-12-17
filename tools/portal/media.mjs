// Direct captures of the game at 60 simulation ticks and 30 displayed frames per second.
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir=process.argv.includes('--stage')?'.cache/portal/candidate/media/':'output/P09/media/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const [name,width,height] of [['landscape',1920,1080],['portrait',1080,1620],['square',800,800]]){
  const page=await browser.newPage({offline:true,viewport:{width,height}})
  page.on('pageerror',console.error)
  await page.goto(pathToFileURL('output/Wildrein-Phase-9.4.html').href+'?review')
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
   const r=rideReview,renderer=r.renderer
   let race=r.race
   let job=null,now=performance.now()
   window.requestAnimationFrame=cb=>{window.draw=cb;return 1}
   let jump=false
   function key(code,on){window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))}
   key('KeyW',true)
   r.clock.advance=(_,step)=>{
    if(!job)return 1
    let i=0
    while(i++<job.ticks||(race?race.player.s:-r.h.z)<job.target){
     if(i>4500)throw Error('Unreachable cut')
     if(!race){
      const takeoff=-r.h.z>44.5&&-r.h.z<48
      if(takeoff!==jump)key('Space',jump=takeoff)
      step();continue
     }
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
    return image?renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]:race?[race.player.s,race.player.clears,race.player.misses]:[-r.h.z]
   }
   window.setScene=name=>{
    key('KeyW',false)
    document.getElementById('free').click()
    if(name==='race'){
     r.setSeed(1)
     document.getElementById('raceEntry').click()
    }
    race=r.race
    r.view.mode=0;r.view.reset()
    key('KeyW',true)
   }
   window.ready=()=>!!window.draw
  })
  await page.waitForFunction(()=>window.ready(),null,{polling:50})
  await page.evaluate(()=>{
   const r=rideReview
   r.view.mode=2
   shoot(1,108,false)
   // Photograph the real rail jump from trackside. The video uses player views.
   const cam=r.view.camera,h=r.frame
   r.group.draw(r.race,1,false)
   const wide=innerWidth>innerHeight
   const reach=wide?5.05:6.55,side=wide?3.5:3.6
   const sn=Math.sin(h.yaw),cs=Math.cos(h.yaw)
   cam.position.set(h.x+sn*reach+cs*side,h.y+1.06,h.z-cs*reach+sn*side)
   cam.fov=wide?45:innerWidth===innerHeight?40:47
   const lead=wide?.5:1.18
   cam.lookAt(h.x-cs*lead,h.y+1.52,h.z-sn*lead)
   cam.updateProjectionMatrix()
   r.renderer.render(r.stage.scene,cam)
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
   await page.evaluate(()=>{
    document.getElementById('mast').remove()
    setScene('race')
    shoot(1,63,false)
    for(let i=0;i<12;i++)shoot(2,0,false)
   })
   const ff=spawn('ffmpeg',['-loglevel','error','-y','-framerate','30','-f','image2pipe','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-crf','19','-maxrate','20M','-bufsize','24M','-pix_fmt','yuv420p','-movflags','+faststart',dir+name+'.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
   const exit=once(ff,'exit')
   for(let frame=0;frame<9;frame++)ff.stdin.write(coverFrame)
   for(let i=0;i<531;i++){
    if(i===165)await page.evaluate(()=>shoot(0,237,false))
    if(i===270)await page.evaluate(()=>{
     rideReview.view.mode=2;rideReview.view.reset();shoot(0,453,false)
    })
    if(i===421){
     const result=await page.evaluate(()=>shoot(0,0,false))
     assert.deepEqual(result.slice(1),[3,0])
     console.log(name,result)
     await page.evaluate(()=>{
      setScene('valley')
      shoot(1,53,false)
      for(let i=0;i<10;i++)shoot(2,0,false)
     })
    }
    const frame=await page.evaluate(i=>{
     if(i>=475&&i<522)rideReview.view.look(.020,.001)
     return shoot(2)
    },i)
    if(!ff.stdin.write(Buffer.from(frame,'base64')))await once(ff.stdin,'drain')
   }
   ff.stdin.end()
   assert.equal((await exit)[0],0)
   assert.ok(await page.evaluate(()=>-rideReview.h.z>80))
  }
  await page.close()
 }
}finally{await browser.close()}
