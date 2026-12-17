import {test,expect} from '@playwright/test'
import {pathToFileURL} from 'node:url'

test('Adaptive resolution never presents a cleared buffer over a completed render',async({page})=>{
 await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  let t=0
  window.requestAnimationFrame=cb=>raf(real=>cb((t=Math.max(real,t+145))))
 })
 await page.goto(pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href+'?review')
 await page.waitForFunction(()=>!!(window as any).rideReview?.frames)
 const presented=await page.evaluate(()=>new Promise<string>(resolve=>{
  const r=(window as any).rideReview.renderer
  const size=r.setSize.bind(r),render=r.render.bind(r)
  let last=''
  r.render=(...args:any[])=>{render(...args);last='render'}
  r.setSize=(...args:any[])=>{
   size(...args);last='clear'
   queueMicrotask(()=>resolve(last))
  }
 }))
 expect(presented).toBe('render')
})

