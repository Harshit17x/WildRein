import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Texture} from 'three'
import {horse,type RideEvent} from '../src/ride/horse.ts'
import {Actions} from '../src/input/actions.ts'
import {Save} from '../src/progress/save.ts'
import {valid} from '../src/progress/profile.ts'
import {Expedition} from '../src/jungle/expedition.ts'
import {station,through,length} from '../src/jungle/deliveryRoad.ts'
import {horizons} from '../src/jungle/horizons.ts'
import type {RideCommand} from '../src/input/actions.ts'

function ride(){
 let raw:string|null=null
 const disk={getItem:()=>raw,setItem:(_:string,s:string)=>{raw=s}}
 const save=new Save(disk),j=new Expedition(save,()=>{}),n=j.delivery
 const h=horse(),prev=horse(),events:RideEvent[]=[]
 horizons(new Scene(),j,new Texture())
 const tick=(cmd:RideCommand={drive:1})=>{
  events.length=0
  n.tick(h,Object.assign(prev,h),cmd,events,true)
  assert.ok(!events.some(e=>e.type==='refuse'))
 }
 function finish(sprint=(s:number)=>false){
  for(let t=0;t<7600&&!n.finished&&!n.missed;t++)tick({drive:1,sprint:sprint(n.s)})
  assert.equal(n.gate,12)
  assert.ok(n.finished&&!n.missed)
 }
 function discover(){save.change(p=>{p.jungle.explored=16})}
 return {disk,save,j,n,h,tick,finish,discover}
}

test('survey both approaches, all gates, shoulders and run-outs with the roadside shelters',()=>{
 const {j}=ride()
 assert.ok(length>1079&&length<1080)
 for(const rev of [false,true])for(const d of [-4,-2,0,2,4])for(let s=-4;s<length+29;s++){
  assert.equal(j.ground.sweep(station(s,d,rev),station(s+1,d,rev),.48),null,'lane '+d+' at '+s)
 }
})
test('the letter needs Reedwatch, an input after waiting, ordered forward gates and a clean finish',()=>{
 const {n,h,tick,discover,save}=ride()
 assert.equal(n.start('duel',h),false)
 discover()
 assert.equal(n.start('return',h),false)
 n.start('duel',h)
 const a=new Actions()
 for(let i=0;i<80;i++)tick(a.readCommand(h.tick+1))
 assert.equal(n.waiting,true)
 a.press('KeyW')
 for(let i=0;i<200;i++)tick(a.readCommand(h.tick+1))
 assert.ok(h.speed>0)
 assert.equal(through(station(84.1),station(83.9),84,false),false)
 assert.equal(through(station(83.9,5),station(84.1,5),84,false),false)
 assert.equal(through(station(80),station(86),84,false),false)
 Object.assign(h,station(length-.2))
 tick()
 assert.equal(n.missed,true)
 assert.equal(save.p.delivery,undefined)
 const before=n.time
 n.recover(h)
 assert.equal(n.time,before)
 assert.equal(n.s,0)
 assert.equal(n.gate,0)
})
test('full pressure loses, saving a kick wins, both unlock story and neither can farm rewards',()=>{
 const {n,h,finish,tick,discover,save,disk}=ride()
 discover();n.start('duel',h)
 finish(()=>true)
 const target=n.rivalTime
 assert.ok(target<n.finished&&target>0)
 assert.equal(save.p.delivery?.won,false)
 for(let i=0;i<480;i++)tick({})
 assert.ok(save.p.delivery?.waited)
 assert.equal(save.p.gold,35)
 n.start('duel',h)
 finish(s=>s>943)
 assert.ok(n.victory)
 for(let i=0;i<540;i++)tick({})
 assert.equal(n.rivalTime,target)
 const best=save.p.delivery!.splits
 assert.ok(save.p.delivery?.wear)
 assert.equal(save.p.gold,55)
 n.start('duel',h);finish()
 assert.equal(n.rivalTime,target)
 assert.deepEqual(save.p.delivery!.splits,best)
 n.start('return',h)
 finish(s=>s>915)
 assert.ok(n.lens>=70)
 assert.equal(save.p.gold,75)
 n.start('return',h);finish()
 assert.equal(save.p.gold,75)
 assert.deepEqual(new Save(disk).p,save.p)
 assert.equal(save.p.saddle,undefined)
 assert.equal(save.p.jungle.done,0)
 assert.equal(save.p.sequence,0)
 for(const patch of [{partner:3},{splits:[3,4,2]},{won:false,wear:true},{lens:-1},{waited:0}]){
  assert.ok(!valid({...save.p,delivery:{...save.p.delivery!,...patch} as typeof save.p.delivery}))
 }
})
test('both practice bends can be retried, with no delivery, including a stop and a fresh horse',()=>{
 const {n,h,finish,tick,discover,save}=ride()
 discover()
 for(const bend of [316,694]){
  n.start('practice',h,bend)
  for(let i=0;i<240;i++)tick()
  for(let i=0;i<480;i++)tick({drive:-1})
  assert.ok(n.rival-n.s<36)
  n.recover(h)
  assert.equal(n.s,bend)
  finish()
  assert.equal(save.p.delivery,undefined)
 }
 assert.equal(save.p.gold,0)
})
test('a hard landing dims the glass, a steady stretch restores it and riding on releases the finish',()=>{
 const {n,save,h,discover,tick,finish}=ride()
 discover();n.start('duel',h);finish()
 for(let i=0;i<500;i++)tick({})
 tick({drive:1})
 assert.equal(n.mode,undefined)
 assert.equal(h.listen,0)
 n.start('return',h)
 while(n.s<125)tick()
 tick({drive:1,jump:true})
 for(let i=0;i<95;i++)tick()
 assert.ok(n.lens<=64)
 for(let i=0;i<900;i++)tick()
 assert.ok(n.lens>90)
 assert.equal(save.p.delivery?.lens,0)
 while(n.s<1045)tick()
 tick({drive:1,jump:true})
 for(let i=0;i<500&&n.gate<12;i++)tick()
 assert.equal(n.gate,12)
 assert.equal(n.finished,0)
 for(let i=0;i<420&&!n.finished;i++)tick({})
 assert.ok(n.finished&&n.lens>=70)
})
