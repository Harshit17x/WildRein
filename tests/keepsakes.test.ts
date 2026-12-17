import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Group} from 'three'
import {oakLights} from '../src/view/oak.ts'
import {fresh,valid} from '../src/progress/profile.ts'
import {pack,Save} from '../src/progress/save.ts'
import {chooseCall,hooks,lightBridge,openSketch,rememberFit,saddleUp,seeking} from '../src/progress/keepsakes.ts'
import {OakVisit} from '../src/discovery/oak.ts'
import {horse,stepHorse,type RideEvent} from '../src/ride/horse.ts'
import {world} from '../src/world/surface.ts'

test('previous profiles, interrupted escort, different companion and one permanent discovery',()=>{
 const p=JSON.parse(JSON.stringify(fresh()))
 assert.ok(valid(p))
 assert.deepEqual(hooks(p),[true,false,false])
 p.saddle={post:2,partner:0}
 assert.equal(openSketch(p),false)
 assert.equal(lightBridge(p),false)
 p.saddle.post=3
 assert.deepEqual(hooks(p),[true,true,false])
 let data=pack(p,fresh())
 const storage={getItem:()=>data,setItem:(_:string,s:string)=>{data=s}}
 const store=new Save(storage)
 assert.equal(store.change(openSketch),true)
 assert.ok(seeking(new Save(storage).p))
 store.change(d=>{d.owned.push(1);saddleUp(d,1)})
 assert.ok(store.change(lightBridge))
 assert.equal(store.change(lightBridge),false)
 const after=new Save(storage).p
 assert.equal(after.homeRail?.lantern,1)
 assert.equal(after.saddle?.partner,0)
 assert.equal(after.gold,25)
 assert.equal(after.xp,40)
 assert.equal(seeking(after),false)
})
test('gear, calls and malformed memories stay isolated by horse',()=>{
 const p=fresh()
 p.owned.push(1);p.dyes.push(3);p.xp=160
 assert.equal(chooseCall(p,0,2),false)
 p.bonds[0]=Array.from({length:9},(_,i)=>i)
 chooseCall(p,0,2)
 saddleUp(p,1)
 p.outfit=2;p.dye=3;rememberFit(p)
 saddleUp(p,0)
 assert.deepEqual([p.outfit,p.dye],[0,0])
 saddleUp(p,1)
 assert.deepEqual([p.outfit,p.dye],[2,3])
 assert.deepEqual(p.homeRail?.songs,[2,0,0,0])
 assert.ok(valid(p))
 for(const patch of [{gear:[]},{gear:[null,{outfit:4,dye:3},null,null]},{songs:[0,0,0,3]},{sketch:true},{lantern:1}]){
  assert.equal(valid({...p,homeRail:{...p.homeRail!,...patch}}),false)
 }
})
test('the post waits for two uninterrupted grounded seconds off the main road',()=>{
 const oak=new OakVisit(),h=horse()
 h.z=-63
 for(let i=0;i<180;i++)assert.equal(oak.step(h,true),false)
 h.x=3.9
 for(let i=0;i<119;i++)assert.equal(oak.step(h,true),false)
 h.grounded=false
 assert.equal(oak.step(h,true),false)
 h.grounded=true;h.speed=-1
 assert.equal(oak.step(h,true),false)
 assert.equal(oak.hold,0)
 h.speed=0
 for(let i=0;i<120;i++)assert.equal(oak.step(h,false),false)
 for(let i=0;i<130;i++)assert.equal(oak.step(h,true),i===119)
})
test('three bridge lights follow the chime and stay on after reload',()=>{
 const art=oakLights(new Scene())
 const count=()=>art.root.children.filter(g=>g instanceof Group&&g.position.y===2.05&&g.visible).length
 art.draw(0,false,Infinity,false)
 assert.equal(count(),0)
 for(const [t,n] of [[0,1],[.58,1],[.6,2],[1.37,3],[Infinity,3]]){
  art.draw(1,true,t,true)
  assert.equal(count(),n)
 }
})
test('all four breeds can follow the dry shoulder and leave the guide at will',()=>{
 for(let id=0;id<4;id++){
  const oak=new OakVisit(),h=horse(),events:RideEvent[]=[]
  h.breed=id;oak.guided=true
  for(let i=0;i<960;i++){
   stepHorse(h,oak.guide(h,{drive:1}),world,events)
   if(oak.step(h,true))break
  }
  assert.equal(oak.hold,120)
  assert.ok(h.x>2&&h.z< -60&&h.speed===0)
  assert.equal(events.some(e=>e.type==='splash'||e.type==='refuse'),false)
  const cmd={drive:1,steer:-1}
  assert.equal(oak.guide(h,cmd),cmd)
  assert.equal(oak.guided,false)
 }
})
