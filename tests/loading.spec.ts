import {test,expect} from '@playwright/test'

test('no parallel shader extension and a failed rival download still permit a full retry',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{
  const proto=WebGL2RenderingContext.prototype
  const original=proto.getExtension
  proto.getExtension=function(this:WebGL2RenderingContext,name:string){
   return name==='KHR_parallel_shader_compile'?null:Reflect.apply(original,this,[name])
  } as typeof original
 })
 let attempts=0,sienna=0
 page.on('request',request=>{if(request.url().endsWith('/sienna.glb.gz'))sienna++})
 await page.route('**/field.bin',route=>++attempts===1?route.abort():route.continue())
 await page.goto('./?review')
 await page.waitForFunction(()=>!!(window as any).rideReview?.frames)
 await page.keyboard.press('g')
 await expect(page.locator('#mounting')).toBeHidden()
 await expect(page.locator('#raceEntry')).toBeEnabled()
 expect(await page.evaluate(()=>!!(window as any).rideReview.race)).toBe(false)
 await page.keyboard.press('g')
 await expect(page.locator('#sprintHud')).toBeVisible()
 await page.waitForFunction(()=>(window as any).rideReview?.race?.tick>-177)
 expect(await page.evaluate(()=>{
  const r=(window as any).rideReview
  return [r.group.crew.length,r.store.p.sequence,r.renderer.extensions.has('KHR_parallel_shader_compile')]
 })).toEqual([5,0,false])
 expect([attempts,sienna]).toEqual([2,1])
 expect(errors).toEqual([])
})
