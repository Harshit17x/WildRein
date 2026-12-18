import test from 'node:test'
import assert from 'node:assert/strict'
import {Save} from '../src/progress/save.ts'
import {fresh,valid} from '../src/progress/profile.ts'
import {horse,stepHorse} from '../src/ride/horse.ts'
import {GhostRoad} from '../src/hollow/story.ts'
import {rails} from '../src/hollow/pursuit.ts'
import {pools,station} from '../src/hollow/road.ts'

function ride(){
 let raw:string|null=null
 const disk={getItem:()=>raw,setItem:(_:string,data:string)=>{raw=data}}
 const store=new Save(disk),road=new GhostRoad(store),h=horse(),prev=horse()
 function place(i:number){
  Object.assign(h,horse(),road.reset(i),{jungle:road.ground})
  h.y=road.ground.sampleSupport(h.x,h.z).height
 }
 function tick(drive=1,call=false){
  Object.assign(prev,h)
  const c={drive}
  road.guide(h,c);stepHorse(h,c,road.ground,[])
  road.tick(h,prev,call)
 }
 function reach(i:number){
  for(let j=0;j<4300;j++){
   tick()
   if(i===3?road.canCall:road.ready&&road.fork===i)return
  }
  assert.fail(JSON.stringify({i,x:h.x,s:-h.z,v:h.speed,yaw:h.yaw,fork:road.fork,choice:road.choice,b:road.book,hint:road.hint(h)}))
 }
 return {disk,road,h,store,tick,place,reach}
}
test('recover all three reflections by riding from the south, reload, return with another horse',()=>{
 const {disk,h,road,store,tick,reach,place}=ride()
 place(-1)
 for(let i=0;i<3;i++){
  reach(i)
  assert.ok(Math.abs(-h.z-station(i))<6)
  assert.equal(road.book.step,i)
  road.choose(pools[i].side)
  tick()
 }
 reach(3)
 for(let n=0;n<320;n++)tick(0)
 tick(0,true)
 assert.equal(road.book.partner,0)
 assert.equal(road.book.waited,true)
 const xp=store.p.xp
 store.change(p=>{p.owned.push(1);p.mount=1})
 const next=new GhostRoad(new Save(disk))
 assert.equal(next.book.partner,0)
 assert.equal(next.save.p.xp,xp)
 assert.equal(next.save.p.mount,1)
 assert.equal(valid(next.save.p),true)
})
test('other arches have their own memories and cannot skip a crossing',()=>{
 const {road,h,place,tick,reach}=ride()
 place(-1)
 for(let i=0;i<3;i++){
  reach(i);road.choose(-pools[i].side)
  for(let j=0;j<2000&&!road.missed;j++)tick()
  assert.equal(road.book.keeps,2**(i+1)-1)
  assert.equal(road.book.step,i)
  place(i);reach(i);road.choose(pools[i].side);tick()
 }
 reach(3);tick(0,true)
 assert.equal(road.book.waited,false)
 assert.equal(road.book.keeps,7)
 assert.ok(h.grounded)
})
test('Midnight Pursuit requires a continuous ride, scores three jumps and protects the best run',()=>{
 const {road,place,store,h}=ride()
 store.change(p=>{p.wood={step:3,keeps:0,seen:7,partner:0,waited:false,coat:true}})
 place(-2)
 for(let i=0;i<100;i++)road.tick(h,h,false)
 assert.equal(road.run!.ticks,0)
 h.x=14;h.speed=3;road.tick(h,h,false)
 assert.match(road.run!.result,/faded/)
 assert.equal(road.book.best,undefined)
 let best=Infinity
 for(const jump of [true,false]){
  place(-2)
  const run=road.run!,prev=horse()
  for(let n=0;n<8300&&!run.result;n++){
   Object.assign(prev,h)
   const gap=rails[run.gates]+h.z
   const c={drive:1,jump:jump&&gap>0&&gap/h.speed<.49&&!h.gather&&h.grounded}
   road.guide(h,c);stepHorse(h,c,road.ground,[]);road.tick(h,prev,false)
   assert.equal(h.jungle,road.ground)
  }
  assert.equal(run.gates,3)
  assert.equal(run.faults,jump?0:3)
  assert.equal(run.score<run.target,jump)
  best=Math.min(best,run.score)
  assert.equal(road.book.best,best)
 }
})
test('reject impossible memories and passing a mirror at speed',()=>{
 const p=fresh()
 assert.equal(valid(p),true)
 assert.equal(valid({...p,wood:{seen:0,step:2,keeps:0}}),false)
 assert.equal(valid({...p,wood:{seen:7,step:3,keeps:0,partner:3,waited:true,coat:true}}),false)
 const {road,h}=ride()
 h.z=-80;h.speed=3
 for(let i=0;i<100;i++)road.tick(h,h,false)
 assert.equal(road.book.seen,0)
})
