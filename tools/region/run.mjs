import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {selectCourse,obstacles,finish} from '../../src/race/course.ts'
const browser=await chromium.launch({channel:'chrome'})
const dir='review/P07.1/'
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
 const errors=[]
 const timeout=setTimeout(()=>browser.close(),340000).unref()
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message,e.stack?.slice(0,350))})
 page.on('console',m=>{if(m.type()==='warning')console.warn(m.text().slice(0,180));if(m.type()==='error'){errors.push(m.text().slice(0,440));console.log(errors.at(-1))}})
 const click=s=>page.locator(s).click({timeout:15000})
 const shot=async name=>{await page.waitForTimeout(225);await page.screenshot({path:dir+name+'.png'})}
 const profile=()=>page.evaluate(()=>rideReview.store.p)
 await page.goto(pathToFileURL('output/Wildrein-Phase-7.1.html').href+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>6)
 await shot('entry');await click('#valleyMap');await shot('atlas');await click('#fold')
 const rows=[]
 async function start(id,tour=false){
  selectCourse(id)
  await page.keyboard.press('v')
  await click('[data-'+(tour?'tour':'race')+'="'+id+'"]')
  await page.waitForFunction(()=>window.rideReview.race,null,{timeout:15000})
  await page.evaluate(()=>{rideReview.clock.advance=()=>0})
 }
 // Accelerate fixed simulation steps between photographs. No position or currency edits.
 async function go(stop,fast=true,cut=false){
  return page.evaluate(({stop,fast,cut,finish,obstacles})=>{
   const r=rideReview,g=r.race
   function push(code,on){
    window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
   }
   const keys=new Set()
   const key=(code,on)=>{if(keys.has(code)===on)return;push(code,on);if(on)keys.add(code);else keys.delete(code)}
   return new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error(JSON.stringify([r.frames,r.session.paused,g.tick,g.player.s]))),60000)
    r.clock.advance=(_,tick)=>{
     for(let i=0;i<50||g.result;i++){
      const e=g.player,h=e.h,v=h.speed,s=e.s,o=obstacles.find(o=>o.s>s)
      if(g.result||g.tick>15500||s>=stop-.6&&v<.45){
       for(const k of keys)push(k,false)
       r.clock.advance=()=>0
       clearTimeout(timeout);resolve({s,tick:g.tick,clears:e.clears,misses:e.misses,resets:e.resets,place:g.place,gate:e.next,ticks:g.result?.ticks})
       break
      }
      const brake=stop-s<v*v/11+.24&&v>0
      key('KeyS',brake);key('KeyW',!brake)
      key('ShiftLeft',fast&&s>finish-147&&s<finish)
      key('KeyA',cut&&s>485&&s<590&&e.lane> -4.45)
      key('KeyD',cut&&s>590&&e.lane<0)
      const act=!!o&&(o.s-s)/v<.49&&fast&&!(cut&&o.s===577)
      key('Space',act&&!o.duck&&h.grounded&&!h.gather)
      key('KeyE',act&&o.duck)
      tick()
     }
     return 1
    }
   })
  },{stop,fast,cut,finish,obstacles})
 }
 for(const [id,fast] of [[0,false],[0,true],[1,true],[2,true]]){
  await start(id)
  await shot('start-'+id)
  const result=await go(finish+200,fast)
  console.log(id,result)
  assert.ok(result.ticks)
  await shot('end-'+id)
  rows.push({id,...result})
  await click('#roam')
 }
 assert.ok(rows[1].ticks<rows[0].ticks)
 assert.equal((await profile()).owned.length,3)
 // On the race path, only Oak Bridge and Reed bank are needed for Tidewalker.
 const journey=[]
 await page.reload()
 await page.waitForFunction(()=>window.rideReview?.frames>5)
 await page.keyboard.press('n')
 async function ride(x,z){
  const data=await page.evaluate(([x,z])=>new Promise((resolve,reject)=>{
   const r=rideReview,h=r.h,keys=new Set()
   let count=0
   function key(code,on){
    if(on===keys.has(code))return
    window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
    if(on)keys.add(code);else keys.delete(code)
   }
   r.clock.advance=(_,tick)=>{
    for(let i=0;i<8;i++){
     const d=Math.hypot(h.x-x,h.z-z)
     const yaw=Math.atan2(x-h.x,h.z-z)-h.yaw
     const a=Math.atan2(Math.sin(yaw),Math.cos(yaw))-.108*h.turn
     const brake=d<2.7+h.speed*h.speed/15
     const moving=d>2.6&&(!h.river||Math.abs(a)<.45)
     key('KeyA',h.river&&a<-.022&&d>2.6)
     key('KeyD',h.river&&a>.022&&d>2.6)
     key('KeyW',moving&&!brake)
     key('KeyS',(!moving||brake)&&h.speed>.4)
     if(++count>1600||d<3.45&&Math.abs(h.speed)<.45){
      for(const code of keys)key(code,false)
      r.clock.advance=(_,step)=>{step();return 1}
      if(count>1600)reject(Error('Did not reach '+[x,z,h.x,h.z]))
      else resolve({x:h.x,z:h.z,d})
      break
     }
     tick()
    }
    return 1
   }
  }),[x,z])
  journey.push(data)
 }
 async function act(name){
  await page.waitForFunction(n=>rideReview.mystery.action===n,name,{timeout:4000})
  await page.keyboard.press(name==='wake'?'q':'e')
  if(name==='wake')await page.waitForFunction(()=>rideReview.mystery.ford.raised===120)
 }
 async function mark(id){await shot('seal-'+id);await act('mark');assert.ok((await profile()).seals.includes(id))}
 await ride(0,-83);await mark(1);await act('path')
 await ride(-2,6);await mark(3)
 const racePath=await profile()
 assert.deepEqual(racePath.seals,[1,3]);assert.equal(racePath.owned.length,4)
 await ride(-56,87);await mark(2)
 await ride(59,55);await mark(4)
 await ride(10,15);await act('mount');await act('wake')
 await ride(0,-103);await mark(10)
 await act('wake');await ride(0,4);await ride(10,15);await act('home');await act('exit')
 await page.keyboard.press('b');await click('[data-horse="0"]');await click('#equip');await click('#rideNow')
 for(const id of [0,2]){
  await start(id,true)
  for(const [seal,s] of (id?[[9,694]]:[[5,34],[6,211],[7,602],[8,821]])){
   const state=await go(s-13,true,id===2)
   console.log(seal,state)
   await shot('seal-'+seal)
   await click('#takeSeal')
   assert.ok((await profile()).seals.includes(seal))
  }
  await click('#trailExit')
 }
 const p=await profile()
 console.log(p);assert.equal(p.seals.length,10)
 assert.ok(p.sketch&&p.posts===7&&p.challenge)
 await page.reload();await page.waitForFunction(()=>window.rideReview?.frames>5)
 assert.deepEqual(await profile(),p)
 await click('#valleyMap');await shot('postcard');await click('[data-post="2"]')
 await page.locator('#trailExit').waitFor();await click('#trailExit')
 await page.keyboard.press('b');await shot('pennant')
 for(let i=0;i<3;i++){
  await click('[data-tab="1"]');await click('[data-suit="'+i+'"]');await click('#tailor');assert.equal((await profile()).outfit,i)
  await click('#rideNow');await page.keyboard.press('c');await page.waitForTimeout(750);await shot('cuffs-'+i)
  await page.keyboard.press('c');await page.keyboard.press('b')
 }
 assert.deepEqual(errors,[])
 clearTimeout(timeout)
 await writeFile(dir+'region.json',JSON.stringify({profile:p,racePath,journey,rows,errors,browser:browser.version()},null,2))
}finally{await browser.close()}
