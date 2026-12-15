import {chromium} from '@playwright/test'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {B,terrain,millX,millZ,trailX,overhead} from '../src/world/surface.ts'
import {selectCourse,point,anchors,obstacles,lap} from '../src/race/course.ts'
import {ground} from '../src/discovery/ford.ts'
const before=process.argv.includes('--before')
const folder=before?'.cache/before/':'review/Polish/'
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const errors=[],rows=[]
try{
 const page=await browser.newPage({viewport:{width:960,height:540},offline:true})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,500))})
 await page.goto(pathToFileURL('output/Wildrein-'+(before?'Chase':'Polish')+'.html').href+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>4)
 await page.keyboard.press('p')
 await page.locator('#quality').selectOption('balanced')
 await page.locator('#resume').click()
 await page.keyboard.press('c')

 await page.evaluate(()=>{
  const r=rideReview,v=r.view,update=v.update.bind(v)
  r.clock.advance=(_,step)=>{if(window.running)step();return 1}
  v.update=(...args)=>{
   update(...args)
   if(!window.mark)return
   const {eye,aim}=mark
   v.camera.position.set(...eye)
   v.camera.lookAt(...aim)
   v.camera.fov=44;v.camera.updateProjectionMatrix()
  }
 })
 async function snap(name,eye,aim,h={},station=0){
  const stats=await page.evaluate(async({eye,aim,h,station})=>{
   const r=rideReview
   window.mark=eye?{eye,aim}:null
   if(eye){
    Object.assign(r.h,h)
    if(r.race)r.race.player.s=station
   }
   for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
   const {render,memory}=r.renderer.info
   return {draws:render.calls,triangles:render.triangles,geometries:memory.geometries}
  },{eye,aim,h,station})
  rows.push({name,...stats})
  const url=await page.evaluate(async()=>{
   const r=rideReview,render=r.renderer.render.bind(r.renderer)
   return await new Promise(resolve=>{r.renderer.render=(...args)=>{
    render(...args);r.renderer.render=render
    resolve(r.renderer.domElement.toDataURL('image/jpeg',.94))
   }})
  })
  assert.equal(await page.locator('canvas').first().evaluate(c=>c.width),960)
  await writeFile(folder+name+'.jpg',Buffer.from(url.split(',')[1],'base64'))
 }
 const pose=(x,z)=>({x,z,y:terrain(x,z),yaw:0})
 const y=terrain(-16,11),m=terrain(millX,millZ)
 await snap('cottage',[0,y+6,20],[-16,y+3.2,11],pose(0,0))
 await snap('mill',[millX-23,m+10,millZ+42],[millX,m+12,millZ],pose(millX-12,millZ-6))
 await snap('bridge',[2.2,2,15-B],[-1,1,-B],pose(0,-B-19))
 await snap('gate',[1,terrain(0,-12)+3,-12],[0,terrain(0,0)+3,0],pose(0,8))
 const a=terrain(-55,-151)
 await snap('arch',[-50,a+5,-128],[-55,a+8,-151],pose(-43,-156))
 const o=overhead[1],f=pose(o.x,-o.s)
 await snap('canvas',[o.x+2,f.y+2,-o.s+10],[o.x,f.y+2,-o.s],pose(o.x,-o.s-10))
 const base=pose(0,-12)
 for(const [name,extra] of Object.entries({stand:{},stride:{speed:14,gait:'gallop',cycle:.34,sprinting:true},rise:{gather:0,grounded:false,vy:4.3,y:base.y+.09},air:{vy:0,y:base.y+.91,cycle:.59},touchdown:{grounded:true,landing:.33,cycle:.69,y:base.y,vy:0}})){
  await snap(name,[4.87,base.y+1.77,-13.54],[0,base.y+1.81,-12.15],{...name==='stand'?base:{},...extra})
 }
 await snap('face',[1.52,base.y+2,-14.6],[0,base.y+1.85,-12.91],{...base,cycle:0,landing:0,speed:0,gait:'rest',sprinting:false})
 await page.keyboard.press('b')
 await page.waitForTimeout(480)
 await snap('stable')
 await page.keyboard.press('Escape')
 for(let id=0;id<3;id++){
  selectCourse(id)
  await page.locator('#valleyMap').click()
  await page.locator('[data-race="'+id+'"]').click()
  await page.waitForFunction(()=>!!rideReview.race)
  if(!before){
   const check=await page.evaluate(()=>{
    const scene=rideReview.stage.scene
    const land=scene.getObjectByName('Race terrain').geometry.attributes
    const pin=scene.getObjectByName('Race cloth').geometry.attributes.flutter.array
    const water=scene.getObjectByName('Willow stream')?.geometry.attributes.position
    let gap=0,tilt=0
    for(const field of [land.position,land.normal,land.color]){
     const last=field.array.length-75
     for(let i=0;i<75;i++)gap=Math.max(gap,Math.abs(field.array[i]-field.array[last+i]))
    }
    if(water)for(let j=0;j<water.count;j++){
     tilt=Math.max(tilt,Math.abs(water.getY(j)-water.getY(j-j%7)))
    }
    return {gap,pinned:pin.includes(0)&&pin.some(n=>n>.5),water:!!water,tilt}
   })
   if(id)assert.ok(check.gap<.001,JSON.stringify(check))
   assert.ok(check.pinned)
   assert.equal(check.water,id===2)
   assert.equal(check.tilt,0)
  }
  const list=id===0?{abbey:anchors[4].s,rail:obstacles[0].s,linen:obstacles[1].s}:id===1?{festival:44,loop:lap-3}:{willow:562,village:918}
  for(const [name,s] of Object.entries(list)){
   const ruin=name==='abbey',p=point(s-(ruin?14:13),ruin?13:1),q=point(s,ruin?-13:0)
   await snap(name,[p.x,p.y+(ruin?7:3),p.z],[q.x,q.y+(ruin?6:2),q.z],point(s-37),s)
  }
  await page.keyboard.press('p');await page.locator('#free').click()
 }
 await page.locator('#quest').click()
 await page.evaluate(b=>{Object.assign(rideReview.h,{x:0,y:0,z:-b,speed:0});window.running=true},B)
 await page.locator('#find').filter({hasText:'Sketch'}).click({timeout:6000})
 await page.locator('#find').filter({hasText:'Ride to Bellwater'}).click({timeout:6000})
 await page.waitForFunction(()=>rideReview.h.river)
 await page.evaluate(()=>window.running=false)
 await snap('hamlet',[-52,5,97],[-65,ground(-69,83)+3,83])
 await snap('bell',[4,3,-93],[0,5,-110])
 assert.deepEqual(errors,[])
 await writeFile(folder+'views.json',JSON.stringify(rows,null,2)+'\n')
 console.log(rows.length,'views captured',errors)
}finally{await browser.close()}
