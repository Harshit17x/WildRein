import test from 'node:test'
import assert from 'node:assert/strict'
import {Sprint} from '../src/race/race.ts'
import {selectCourse} from '../src/race/course.ts'
import {Actions} from '../src/input/actions.ts'
import {preferences,defaults,bind,resolve} from '../src/input/preferences.ts'

function grid(trigger:number,spam=false){
 const r=new Sprint(1)
 const e=r.player,{h}=e,start=[h.x,h.y,h.z,e.s]
 let calls=0,poses=0
 const feet:string[]=[]
 while(r.tick<0){
  r.step({neigh:r.tick===trigger||spam&&r.tick>trigger,drive:1,sprint:true})
  assert.deepEqual([h.x,h.y,h.z,e.s],start)
  assert.equal(h.stamina,100)
  if(h.rear)poses++
  for(const hit of r.events[0]){
   if(hit.type==='neigh')calls++
   if(hit.type==='hoof')feet.push(hit.foot)
  }
 }
 assert.equal(h.rear,0)
 return {r,calls,poses,feet}
}

test('one call, two hoof returns, no pre-bell movement or repeat from key spam',()=>{
 for(const tick of [-180,-99,-67]){
  const {r,calls,poses,feet}=grid(tick,true)
  assert.equal(calls,1);assert.deepEqual(feet,['LF','RF'])
  assert.ok(poses>=66&&poses<=98)
  for(let i=0;i<150;i++){
   r.step({drive:1,neigh:true})
   assert.equal(r.player.h.rear,0)
   assert.ok(!r.events[0].some(e=>e.type==='neigh'))
  }
 }
 assert.equal(grid(-66,true).calls,0)
 assert.equal(grid(-2).poses,0)
})
for(const route of [0,1,2])test('accelerates on course '+route+' without changing speed cap or time',()=>{
 selectCourse(route)
 const runs=[-99,-175,-5].map(trigger=>grid(trigger).r)
 for(const r of runs)for(let i=0;i<60;i++)r.step({drive:1})
 const [clean,early,base]=runs
 assert.ok(clean.player.s>early.player.s&&early.player.s>base.player.s)
 assert.equal(clean.player.h.stamina,93)
 assert.equal(clean.tick,base.tick);assert.equal(base.player.h.stamina,100)
 console.log({route,oneSecond:runs.map(r=>r.player.h.speed),lead:clean.player.s-base.player.s})
 for(const r of runs){
  for(let i=0;i<280;i++)r.step({drive:1})
  assert.equal(r.player.h.speed,12.5)
 }
})
test('no automatic movement, late request, stored burst, tour use or second charge',()=>{
 const {r}=grid(-99)
 for(let n=0;n<20;n++)r.step({})
 assert.equal(r.player.h.speed,0)
 r.step({drive:1})
 assert.equal(r.player.h.stamina,100)
 const tour=new Sprint(2,true)
 tour.step({neigh:true,drive:1})
 assert.equal(tour.player.h.rear,0);assert.equal(tour.player.h.stamina,100)
 const a=grid(-99).r,b=grid(-99).r
 a.step({drive:1});b.step({drive:1})
 a.step({drive:-1})
 for(let i=0;i<50;i++){a.step({drive:1});b.step({drive:1})}
 assert.ok(b.player.h.speed-a.player.h.speed>2)
 assert.equal(a.player.h.stamina,93)
 assert.equal(new Sprint(1).call.used,false)
})
test('a tap is sampled once, including touch released between ticks',()=>{
 const a=new Actions()
 a.press('KeyH','touch');a.release('KeyH','touch')
 assert.equal(a.readCommand(1).neigh,true)
 assert.equal(a.readCommand(2).neigh,false)
 a.press('KeyH');a.clear()
 assert.equal(a.readCommand(3).neigh,false)
})
test('loading the field preserves forward keys but discards action taps',()=>{
 const a=new Actions()
 for(const code of ['KeyW','ArrowUp']){
  a.press(code);a.press('Space');a.press('KeyH');a.clear(true)
  assert.equal(a.readCommand(1).drive,1)
  assert.ok(!a.readCommand(1).jump&&!a.readCommand(1).neigh)
  a.release(code)
  assert.equal(a.readCommand(2).drive,0)
 }
 for(const code of ['ShiftLeft','ShiftRight','KeyF']){
  a.press(code);a.clear(true)
  assert.equal(a.readCommand(3).sprint,true)
  a.release(code)
  assert.equal(a.readCommand(4).sprint,false)
 }
 a.press('KeyW');a.clear()
 assert.equal(a.readCommand(1).drive,0)
})
test('an older remapped keyboard can already use H',()=>{
 const keys=defaults()
 delete keys.KeyH
 bind(keys,'Space','KeyH')
 const migrated=preferences({keys}).keys
 assert.equal(resolve(migrated,'KeyH'),'Space')
 assert.equal(resolve(migrated,migrated.KeyH),'KeyH')
 assert.equal(new Set(Object.values(migrated)).size,Object.keys(defaults()).length)
})
