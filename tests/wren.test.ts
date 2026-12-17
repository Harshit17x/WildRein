import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Texture} from 'three'
import {horse,stepHorse} from '../src/ride/horse.ts'
import {Save} from '../src/progress/save.ts'
import {fresh,valid} from '../src/progress/profile.ts'
import {Expedition} from '../src/jungle/expedition.ts'
import {distance,land} from '../src/jungle/land.ts'
import {postRoad,onRoad,clearing,scarf,home} from '../src/jungle/postRoad.ts'
import {horizons} from '../src/jungle/horizons.ts'
import {moonfen} from '../src/jungle/moonfen.ts'
import {mailStops} from '../src/jungle/mailArt.ts'

function ride(){
 let raw:string|null=null
 const disk={getItem:()=>raw,setItem:(_:string,data:string)=>{raw=data}}
 const save=new Save(disk),j=new Expedition(save,()=>{}),w=j.wren
 const h=horse(),prev=horse()
 function place(s:number,side=0){
  const p=postRoad(s,side)
  Object.assign(h,p,{y:land(p.x,p.z),speed:0,turn:0})
 }
 function step(drive=0,neigh=false,sprint=false){
  Object.assign(prev,h)
  const {s}=onRoad(h),target=postRoad(s+6)
  const angle=Math.atan2(target.x-h.x,h.z-target.z)-h.yaw
  const steer=Math.max(-1,Math.min(1,Math.atan2(Math.sin(angle),Math.cos(angle))*3.2))
  w.checkApproach(h)
  stepHorse(h,{drive:sprint?drive:Math.min(w.pace,drive),steer,sprint},j.ground,[])
  j.tick(h,prev,neigh)
 }
 return {save,disk,j,w,h,place,step}
}

test('old profiles remain valid, malformed memories and unowned partners fail closed',()=>{
 const p=fresh()
 delete (p as any).saddle
 assert.ok(valid(p))
 for(const [post,partner] of [[0,1],[1,-1],[4,0],[2.2,0]]){
  p.saddle={post,partner};assert.equal(valid(p),false)
 }
 p.saddle={post:3,partner:0};assert.ok(valid(p))
})
test('the horse that found the brass sun gets a reply at Saltwind without replacing the escort',()=>{
 const {save,w,place,step}=ride()
 save.change(p=>{
  p.saddle={post:3,partner:0};p.owned.push(1);p.mount=1
  p.homeRail={sketch:true,lantern:1,gear:[null,null,null,null],songs:[0,0,0,0]}
 })
 w.reset();place(home-6);step()
 assert.match(w.hint,/brass sun.*Alba/)
 assert.equal(w.voice,'brass')
 assert.match(w.journal,/Sienna brought Wren home/)
 assert.equal(save.p.gold,0)
})
test('both lanes and all return points on the post road are clear with real scenery',()=>{
 const {j}=ride(),scene=new Scene(),map=new Texture()
 horizons(scene,j,map);moonfen(scene,j,map);mailStops(scene,j,map)
 for(let s=2;s<=home;s++){
  for(const lane of [0,-1.95,1]){
   const p=postRoad(s,lane)
   assert.ok(Math.abs(onRoad(p).s-s)<.4)
   assert.equal(j.ground.sweep(postRoad(s-1,lane),p,.48),null,'blocked at '+s+' / '+lane)
  }
 }
})
test('rush, settle, separate, reunite and recover the saved post',()=>{
 const {j,h,place,w,step,save,disk}=ride()
 place(30);step();assert.equal(save.p.saddle,undefined)
 place(clearing-6);h.speed=8;step(1,true)
 assert.ok(!w.canCall&&w.stage==='stray')
 place(clearing-4)
 for(let i=0;i<100;i++)step()
 assert.ok(w.s>clearing)
 step(0,true);assert.equal(String(w.stage),'following')
 place(205);step()
 assert.ok(w.waiting)
 const p=w.s
 for(let i=0;i<200;i++)step()
 assert.ok(w.s-p<4)
 place(w.s+5);step();assert.ok(!w.waiting)
 const reload=new Expedition(new Save(disk),()=>{})
 assert.equal(reload.wren.s,clearing)
 assert.ok(distance(reload.wren.arrival,reload.wren.body)<12)
 assert.equal(j.book.done,0)
})
test('riding directly at Wren checks the approach but leaves a way out',()=>{
 const {place,h,w,step}=ride()
 place(clearing-7,-1.95)
 for(let i=0;i<150;i++){
  const b=w.body
  h.yaw=Math.atan2(b.x-h.x,h.z-b.z)
  step(1,false,true)
  assert.ok(distance(b,h)>1.8)
 }
 h.yaw+=Math.PI
 for(let i=0;i<48;i++)step(1)
 assert.ok(distance(h,w.body)>2.45)
})
test('ride every metre with the mounted controller, lead, calm and let Wren take over',()=>{
 const {h,j,w,step,place,disk,save}=ride()
 const scene=new Scene(),map=new Texture()
 horizons(scene,j,map);moonfen(scene,j,map);mailStops(scene,j,map)
 save.change(p=>{p.names[0]='Marigold';p.settings.dwell=true})
 place(50)
 let followed=false,led=false,hoofbeats=0,answers=0,halts=0
 for(let t=0;t<15000&&w.stage!=='home';t++){
  const road=onRoad(h)
  const halt=w.stage==='stray'?clearing-6:w.stage==='following'||w.stage==='listening'?scarf:home-2
  const drive=road.s<halt-Math.max(.1,h.speed*h.speed/10)?1:h.speed>.02?-1:0
  const before=w.s
  step(drive)
  assert.ok(!w.waiting,'separated at '+road.s+' / '+w.s)
  assert.ok(w.s>=before&&w.s-before<.19)
  assert.ok(road.off<2,'off path '+road.off)
  assert.ok(Number.isFinite(w.body.cycle))
  assert.ok(w.gap>1.1)
  if(w.stage==='following'&&road.s-w.s>3)followed=true
  if(w.stage==='listening')halts++
  if(w.stage==='together'&&w.s-road.s>4)led=true
  if(w.voice==='answer')answers++
  hoofbeats+=w.events.length
 }
 assert.equal(w.stage,'home','player '+onRoad(h).s+' Wren '+w.s)
 assert.ok(led&&followed&&halts>=120)
 assert.equal(answers,2)
 // Each gait has 2–4 audible contacts per cycle, including diagonal pairs.
 assert.ok(hoofbeats>=Math.floor(w.body.cycle)*2&&hoofbeats<=Math.ceil(w.body.cycle)*4)
 assert.ok(Math.abs(w.body.distance-(home-clearing))<3)
 assert.equal(save.p.gold,35)
 assert.equal(j.book.done,0)
 const after=new Save(disk),revisit=new Expedition(after,()=>{})
 assert.equal(revisit.wren.stage,'home')
 assert.ok(revisit.wren.journal.includes('Marigold'))
 Object.assign(h,revisit.wren.arrival)
 for(let t=0;t<800;t++)revisit.tick(h,h,t%250===0)
 assert.equal(after.p.gold,35);assert.equal(after.p.xp,60)
 Object.assign(h,postRoad(home,.5),{speed:0})
 for(let i=0;i<330;i++)revisit.tick(h,h)
 assert.ok(revisit.wren.rest>.95)
 assert.match(revisit.wren.hint,/Marigold/)
 after.change(p=>{p.owned.push(1);p.mount=1})
 revisit.reset()
 for(let i=0;i<330;i++)revisit.tick(h,h)
 assert.equal(revisit.wren.rest,0)
 assert.equal(after.p.gold,35)
})
