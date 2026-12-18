import test from 'node:test'
import assert from 'node:assert/strict'
import {Save} from '../src/progress/save.ts'
import {valid,fresh} from '../src/progress/profile.ts'
import {horse,stepHorse} from '../src/ride/horse.ts'
import {SunRoad} from '../src/sun/story.ts'
import {posts} from '../src/sun/road.ts'

function ride(){
 let raw=''
 const disk={getItem:()=>raw||null,setItem:(_:string,t:string)=>{raw=t}}
 const store=new Save(disk),r=new SunRoad(store),h=horse()
 function reset(i:number){
  const {x,z,yaw}=r.reset(i)
  Object.assign(h,horse(x,z,yaw),{jungle:r.ground,y:r.ground.sampleSupport(x,z).height})
 }
 function tick(call=false){
  const cmd={drive:1,neigh:call}
  r.guide(h,cmd);stepHorse(h,cmd,r.ground,[]);r.tick(h,call)
 }
 function arrive(i:number){
  for(let n=0;n<7000;n++){
   tick()
   if(i===4?r.meeting:r.ready)return
  }
  assert.fail(JSON.stringify({i,x:h.x,z:h.z,speed:h.speed,yaw:h.yaw,hold:r.hold,friend:r.friend}))
 }
 reset(-1)
 return {store,r,h,reset,tick,arrive,disk}
}
for(const optional of [false,true])test('Caravan crossing, letters '+optional+', escort, first decision and reload',()=>{
 const {r,h,store,disk,arrive,tick}=ride()
 for(let i=0;i<=4;i++){
  arrive(i)
  assert.ok(Math.abs(h.z+posts[i].s)<5)
  if(i<4){
   tick(true)
   assert.equal(r.book.step,i+1)
   if(optional&&i<3)r.detour=i
  }
 }
 assert.equal(r.book.letters,optional?7:0)
 const gold=store.p.gold
 assert.ok(r.seat(h,optional?'nell':'rider'))
 assert.equal(r.seat(h,'nell'),false)
 assert.equal(store.p.gold,gold+55)
 store.change(p=>{p.mount=1;p.owned.push(1)})
 const next=new SunRoad(new Save(disk))
 assert.equal(next.book.partner,0)
 assert.equal(next.book.guest,optional?'nell':'rider')
 assert.equal(next.book.together,true)
 assert.equal(next.save.p.mount,1)
})
test('A missed call never locks a rider out. Recovery restores the active shade.',()=>{
 const {r,reset,tick,arrive}=ride()
 while(r.hold<56)tick()
 tick(true)
 assert.equal(r.book.step,0)
 for(let j=0;j<600;j++)tick()
 assert.ok(r.ready)
 tick(true)
 reset(1);arrive(1);tick(true)
 assert.equal(r.book.step,2)
})
test('Older profiles load and incomplete roads cannot carry vault rewards',()=>{
 const p=fresh()
 delete (p as Partial<typeof p>).sun
 assert.ok(valid(p))
 p.sun={step:4,letters:0,vault:true}
 assert.ok(!valid(p))
 p.sun={step:5,letters:3,partner:0,guest:'nell',together:false,vault:false,wear:true}
 assert.ok(!valid(p))
})
test('Windbreak recovery, three replies, no repeated rewards and no worse score overwrite',()=>{
 const {r,store,arrive,tick,reset,h}=ride()
 for(let i=0;i<4;i++){arrive(i);tick(true)}
 reset(4)
 assert.equal(-h.z,posts[3].s)
 arrive(4)
 assert.ok(r.seat(h,'nell'))
 const earned=store.p.gold
 for(const reply of [true,false]){
  reset(-2)
  for(let n=0;r.replay&&n<8000;n++)tick(reply&&r.askingNow)
  assert.ok(!r.replay)
  assert.equal(r.book.duet,3)
  assert.equal(r.replies,reply?3:0)
  assert.equal(store.p.gold,earned)
  assert.equal(r.book.guest,'nell')
 }
})
test('Each stable horse can finish with breaks, and the stallion waits when left alone',()=>{
 for(const breed of [0,1,2,3]){
  const {r,store,h,tick,arrive}=ride()
  store.change(p=>{p.owned=[0,1,2,3];p.mount=breed})
  h.breed=breed
  for(let i=0;i<4;i++){arrive(i);tick(true)}
  for(let n=0;n<640;n++){
   stepHorse(h,{},r.ground,[])
   r.tick(h,false)
  }
  assert.ok(r.friend<883)
  assert.equal(r.speed,0)
  arrive(4)
  assert.ok(r.seat(h,'rider'))
  assert.equal(r.book.partner,breed)
 }
})
test('No shortcut at the table and no calls from outside the shade',()=>{
 const {r,h,reset,tick}=ride()
 reset(4)
 for(let i=0;i<280;i++)tick(true)
 assert.equal(r.book.step,0)
 assert.equal(r.seat(h,'nell'),false)
 assert.equal(r.save.p.gold,0)
})
