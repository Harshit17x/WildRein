import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,valid} from '../src/progress/profile.ts'
import {Save} from '../src/progress/save.ts'
import {bit,homecoming,matchPace,postHeat,score,signUp} from '../src/progress/cup.ts'
import {selectCourse} from '../src/race/course.ts'
import {nextEffort} from '../src/race/opponent.ts'
import {Sprint} from '../src/race/race.ts'
import {HomePair} from '../src/ride/homePair.ts'
import {B,world} from '../src/world/surface.ts'
import {horse,stepHorse} from '../src/ride/horse.ts'
import {Expedition} from '../src/jungle/expedition.ts'

function result(place:number,other:number,rival=1){
 const order=[2,3,4,5].map(i=>i===rival?1:i)
 order.splice(place-1-(other<place?1:0),0,0)
 order.splice(other-1,0,rival)
 return {place,order,times:[],ticks:6000,distances:[],clean:1,xp:50,passes:0}
}
test('old saves, interruption, tie, no replay credit and permanent paired silk',()=>{
 const p=fresh()
 assert.equal(valid(JSON.parse(JSON.stringify(p))),true)
 signUp(p,1)
 assert.equal(signUp(p,2),false)
 assert.equal(postHeat(p,1,result(1,2),false),false)
 postHeat(p,0,result(1,3),true)
 assert.equal(postHeat(p,0,result(3,1),false),false)
 assert.equal(valid(p),true)
 postHeat(p,1,result(2,1),false)
 postHeat(p,2,result(4,3),true)
 assert.deepEqual(score(p.cup!),{you:14,them:14,paired:2})
 assert.equal(p.cup!.ties,1)
 assert.equal(p.cup!.gold,bit(1))
 p.cup!.wear=1
 assert.equal(valid(p),true)
 p.owned.push(2);p.mount=2
 for(const rival of [2,3,4,5]){
  signUp(p,rival)
  for(let i=0;i<3;i++)postHeat(p,i,result(rival%2?1:6,3,rival),false)
  assert.equal(valid(p),true)
 }
 const c=p.cup!
 assert.deepEqual([c.runs,c.wins,c.first,c.silks,c.gold,c.wear],[5,2,0,31,1,1])
 assert.equal(valid({...p,cup:{...c,rival:0}}),false)
 assert.equal(valid({...p,cup:{...c,heats:[...c.heats,c.heats[0]]}}),false)
 assert.equal(valid({...p,cup:{...c,returnHorse:0}}),false)
})
test('pairing requires riding close at speed past the start, outside recovery',()=>{
 const r=new Sprint(17),a=r.player,b=r.pack[2]
 r.cupRival=2
 a.s=b.s=120;a.h.x=b.h.x;a.h.z=b.h.z
 assert.equal(matchPace(r),false)
 a.h.speed=b.h.speed=9
 assert.equal(matchPace(r),true)
 b.delay=10;assert.equal(matchPace(r),false)
 b.delay=0;b.h.x+=5;assert.equal(matchPace(r),false)
 b.h.x=a.h.x;a.s=b.s=12;assert.equal(matchPace(r),false)
})
test('matching Sorrel through all three real courses earns braid even without a cup win',()=>{
 const p=fresh()
 signUp(p,1)
 try{
  for(let course=0;course<3;course++){
   selectCourse(course)
   const r=new Sprint(4)
   r.cupRival=1
   for(let i=0;i<38000&&!r.result;i++){
    const a=r.player,o=nextEffort(a),eta=o?(o.s-a.s)/a.h.speed:4,gap=r.pack[1].s-a.s
    // Once the paired mark is secure, drop to a trot and let Sorrel pass.
    const paired=r.pairedTicks===240
    r.step({drive:paired?.4:gap< -1.8?.8:1,sprint:!paired&&gap>1.8,jump:eta<.49&&!o?.duck&&!a.h.gather&&a.h.grounded,duck:eta<.49&&o?.duck})
   }
   assert.ok(r.result)
   postHeat(p,course,r.result,r.pairedTicks===240)
  }
  assert.equal(p.cup!.gold,1)
  assert.equal(p.cup!.wins,0)
 }finally{selectCourse(0)}
})

test('a friend joins the home stretch at a canter, gallop or sprint, then leaves the Valley rig free',()=>{
 for(const drive of [.5,1,1.5]){
  const pair=new HomePair(),h=horse(0,-B-41,Math.PI)
  let hellos=0
  for(let tick=0;tick<1650&&h.z<0;tick++){
   stepHorse(h,{drive:Math.min(drive,1),sprint:drive>1},world,[])
   if(pair.tick(h,2))hellos++
   if(Math.abs(h.z+65)<.1&&drive===1)assert.ok(pair.body.z>h.z)
  }
  assert.equal(hellos,1)
  assert.ok(pair.jumped&&pair.together)
  pair.tick(h,0)
  assert.equal(pair.id,0)
  assert.equal(pair.near,0)
 }
})

test('Nell waits for a quiet call, interrupted meeting resumes, first horses persist',()=>{
 let raw:string|null=null
 const disk={getItem:()=>raw,setItem:(_:string,data:string)=>{raw=data}}
 const save=new Save(disk)
 save.change(p=>{
  signUp(p,1)
  for(let i=0;i<3;i++)postHeat(p,i,result(6,1),false)
  p.owned.push(1,2);p.mount=2
  p.saddle={post:3,partner:0}
 })
 assert.equal(homecoming(save.p),false)
 save.change(p=>{p.coast={lit:1,marks:3,high:true,post:0}})
 assert.equal(homecoming(save.p),true)
 const w=new Expedition(save,()=>{}).wren,h=Object.assign(horse(),w.arrival)
 const wait=(ticks:number)=>{for(let i=0;i<ticks;i++)w.tick(h,false)}
 wait(460);assert.match(w.hint,/gate/)
 h.speed=3;w.tick(h,true);assert.equal(w.reunion,0)
 h.speed=0;w.tick(h,false);w.tick(h,true);wait(86)
 assert.equal(w.voice,'boots')
 h.x+=50;wait(2)
 assert.equal(w.reunion,0);assert.equal(save.p.cup?.returnHorse,undefined)
 w.reset();Object.assign(h,w.arrival);wait(450);w.tick(h,true);wait(899)
 assert.match(w.hint,/Hollowwood/)
 const again=new Save(disk)
 again.change(p=>{p.mount=1;signUp(p,5)})
 const visit=new Expedition(again,()=>{}).wren
 assert.equal(visit.returned,true)
 assert.deepEqual([again.p.saddle?.partner,again.p.coast?.lit,again.p.cup?.returnHorse],[0,1,2])
})
