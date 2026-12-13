// Track a galloping mount along a measured flat plane. Each line is half a metre apart.
// This camera is for review only. The asset and solver are the ones used for the ride.
import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import {writeFile} from 'node:fs/promises'
const server=await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{host:'127.0.0.1',port:45149}})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1152,height:648}})
 page.on('pageerror',console.error)
 await page.goto(server.resolvedUrls.local[0]+'?review#study')
 await page.waitForFunction(()=>window.studyReview?.h)
 const {video,poses}=await page.evaluate(async()=>{
  const {renderer,scene,camera,h,mare}=studyReview
  renderer.setAnimationLoop(null)
  const T=await import('/node_modules/three/build/three.module.js')
  const {strideLength}=await import('/src/ride/stride.ts')
  const {stepHorse}=await import('/src/ride/horse.ts')
  const {world,B}=await import('/src/world/surface.ts')
  const line=new T.MeshBasicMaterial({color:0x857862}),geo=new T.BoxGeometry(2.8,.001,.017)
  for(let i=-3;i<=80;i++){
   const m=new T.Mesh(geo,line)
   m.position.set(0,.001,-i/2);scene.add(m)
  }
  const lights=scene.children.filter(o=>o.isDirectionalLight)
  for(const o of lights){o.userData.z=o.position.z;scene.add(o.target)}
  const view=()=>{
   camera.position.set(6.3,1.59,h.z-.035)
   camera.lookAt(0,1.32,h.z-.035)
   for(const o of lights){o.position.z=o.userData.z+h.z;o.target.position.z=h.z}
   renderer.render(scene,camera)
  }
  const sheet=document.createElement('canvas');sheet.width=1560;sheet.height=1110
  const ctx=sheet.getContext('2d')
  Object.assign(h,{speed:12.5,gait:'gallop'})
  for(let i=0;i<9;i++){
   h.cycle=i/8;h.grounded=i!==8;h.vy=0
   h.z=-h.cycle*strideLength(h.speed,h.gait)
   mare.draw(h,0,1,0,false)
   view()
   ctx.drawImage(renderer.domElement,166,64,820,583,i%3*520,Math.floor(i/3)*370,520,370)
  }
  // Simulate on a flat support without other world geometry or trigger volumes.
  const flat={...world,sampleSupport:()=>world.sampleSupport(0,-B),sweep:()=>null}
  Object.assign(h,{x:0,y:0,z:0,cycle:0,grounded:true,gait:'gallop',speed:12.5})
  const events=[],chunks=[],stream=renderer.domElement.captureStream(30)
  const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:3600000})
  rec.ondataavailable=e=>chunks.push(e.data)
  rec.start()
  const start=performance.now()
  let last=-1
  await new Promise(resolve=>{
   function draw(t){
    const frame=Math.min(162,Math.floor((t-start)*.015))
    if(frame!==last&&frame>=0){
     while(last<frame){
      if(last>=0)stepHorse(h,{drive:1,jump:last===53},flat,events)
      last++
     }
     mare.draw(h,frame/60,1,0,false)
     view()
    }
    if(frame<162)requestAnimationFrame(draw)
    else resolve()
   }
   requestAnimationFrame(draw)
  })
  await new Promise(r=>{rec.onstop=r;rec.stop()})
  if(!events.some(e=>e.type==='land'))throw Error('jump missed')
  const video=await new Promise(r=>{
   const reader=new FileReader()
   reader.onload=()=>r(reader.result.split(',')[1])
   reader.readAsDataURL(new Blob(chunks))
  })
  return {video,poses:sheet.toDataURL().split(',')[1]}
 })
 await writeFile('review/P02/side.webm',Buffer.from(video,'base64'))
 await writeFile('review/P02/legs.png',Buffer.from(poses,'base64'))
}finally{await browser.close();await server.close()}
