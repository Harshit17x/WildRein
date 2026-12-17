// Compare actual WebGL output from both standalone builds at matched simulation ticks.
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const dir='review/P09.4/',reference={},report=[]
try{
 for(const phase of ['9.3','9.4']){
  const page=await browser.newPage({viewport:{width:907,height:510},offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  await page.goto(pathToFileURL('output/Wildrein-Phase-'+phase+'.html').href+'?review')
  await page.waitForFunction(()=>window.rideReview?.frames>5,null,{timeout:60000})
  await page.keyboard.press('p')
  await page.locator('#quality').selectOption('balanced')
  await page.evaluate(()=>{
   const r=rideReview
   const camera=r.view.update.bind(r.view)
   r.view.update=(h,elapsed,racing)=>camera(h,1/60,racing)
   r.clock.advance=()=>1
   r.h.tick=20
   r.h.cycle=0
   r.view.reset()
  })
  await page.locator('#resume').click()
  async function capture(name){
   const sample=await page.evaluate(async old=>{
    const r=rideReview,renderer=r.renderer
    r.view.reset()
    const frame=()=>new Promise(done=>requestAnimationFrame(done))
    for(let i=0;i<14;i++)await frame()
    const image=await new Promise(resolve=>{
     const render=renderer.render
     renderer.render=function(...args){
      render.apply(this,args)
      this.render=render
      resolve(this.domElement.toDataURL())
     }
    })
    const arrays=new Set()
    const scene=r.race?r.stage.scene:r.environment.scene
    scene.traverse(m=>{
     if(!m.geometry)return
     for(const a of Object.values(m.geometry.attributes))arrays.add(a.array)
     if(m.geometry.index)arrays.add(m.geometry.index.array)
     if(m.instanceMatrix)arrays.add(m.instanceMatrix.array)
    })
    const bytes=[...arrays].reduce((n,a)=>n+a.byteLength,0)
    const {calls,triangles}=renderer.info.render
    const camera=r.view.camera
    const stats={calls,triangles,pose:[...camera.position.toArray(),camera.fov],tick:r.race?.tick??r.h.tick,width:renderer.domElement.width,height:renderer.domElement.height}
    if(!old)return {stats,image,bytes}
    async function rgb(url){
     const img=new Image()
     img.src=url
     await img.decode()
     const ctx=new OffscreenCanvas(img.width,img.height).getContext('2d')
     ctx.drawImage(img,0,0)
     return ctx.getImageData(0,0,img.width,img.height).data
    }
    const a=await rgb(old),b=await rgb(image)
    let sum=0,changed=0,bright=0
    for(let i=0;i<a.length;i+=4){
     const error=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
     sum+=error
     if(error>30)changed++
     if(b[i]+b[i+1]+b[i+2]>90)bright++
    }
    return {stats,bytes,mean:sum/(a.length*.75),changed:changed/(a.length/4),bright:bright/(a.length/4)}
   },reference[name]?.image)
   if(phase==='9.3')reference[name]=sample
   else report.push({name,baseline:reference[name].stats,baselineBytes:reference[name].bytes,...sample})
   console.log(phase,name,JSON.stringify(sample.stats),sample.mean,sample.changed)
   await page.screenshot({path:dir+name+'-'+phase+'.jpg',quality:90})
  }
  await capture('opening')
  await page.keyboard.press('g')
  await page.waitForFunction(()=>!!rideReview.race,null,{timeout:60000})
  await capture('grid')
  await page.keyboard.press('c')
  await capture('chase')
  await page.keyboard.down('w')
  await page.evaluate(()=>{
   const r=rideReview
   r.clock.advance=(_,step)=>{
    if(r.race.tick<390)for(let i=0;i<10&&r.race.tick<390;i++)step()
    return 1
   }
  })
  await page.waitForFunction(()=>rideReview.race.tick===390)
  await page.keyboard.up('w')
  await capture('pack')
  assert.deepEqual(errors,[])
  await page.close()
 }
 await writeFile(dir+'visual.json',JSON.stringify(report,null,2)+'\n')
 for(const row of report){
  assert.deepEqual(row.stats,row.baseline)
  assert.equal(row.bytes,row.baselineBytes)
  assert.ok(row.bright>.4&&row.mean<1&&row.changed<.015,row.name+' differs from reference')
 }
}finally{await browser.close()}
