import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Texture} from 'three'
import {horse,stepHorse} from '../src/ride/horse.ts'
import {Save} from '../src/progress/save.ts'
import {valid,fresh} from '../src/progress/profile.ts'
import {Expedition} from '../src/jungle/expedition.ts'
import {arrival,gateLimit} from '../src/jungle/voyage.ts'
import {course,outposts,quarters} from '../src/jungle/rim.ts'
import {paths,distance,extent} from '../src/jungle/land.ts'
import {landmark} from '../src/jungle/sites.ts'
import {shrines} from '../src/jungle/shrines.ts'
import {horizons} from '../src/jungle/horizons.ts'
import {moonfen} from '../src/jungle/moonfen.ts'
import {coord,xy} from '../src/jungle/chart.ts'

function setup(seed=53){
 let raw:string|null=null
 const disk={getItem:()=>raw,setItem:(_:string,value:string)=>{raw=value}}
 const save=new Save(disk)
 save.change(p=>{p.jungle.seed=seed})
 const j=new Expedition(save,()=>{}),h=horse()
 h.jungle=j.ground
 return {j,save,h,disk}
}
test('full scenery leaves roads, arrivals and hidden clue paths open across seeded camps',()=>{
 const options=new Set<string>()
 let metres=0
 for(const path of paths)for(let n=1;n<path.length;n++)metres+=distance(path[n-1],path[n])
 assert.ok(metres>35400)
 for(const seed of [53,1,2,3,4,5,6,7,8,9,11,15,25]){
  const {j}=setup(seed),scene=new Scene(),map=new Texture()
  j.sites.forEach((s,i)=>{
   landmark(scene,j,s,i,map)
   if(s.kind==='camp')options.add(s.x+','+s.z)
  })
  shrines(scene,j,map);horizons(scene,j,map);moonfen(scene,j,map)
  for(const path of paths)for(let n=1;n<path.length;n++){
   assert.equal(j.ground.sweep(path[n-1],path[n],.48),null,JSON.stringify(path[n]))
  }
  for(const s of j.secrets)assert.equal(j.ground.sweep({x:s.fromX,z:s.fromZ},s,.48),null,s.name)
  const returns=j.sites.map(s=>({x:s.x,z:s.z+(s.kind==='vault'?46:s.kind==='trial'?24:9)}))
  returns.push(...outposts.map((_,i)=>arrival(i)),...j.secrets.map(p=>({x:p.x,z:p.z+9})))
  for(const {x,z} of returns){
   const blocks=j.ground.solids.concat(j.ground.nearby(x,z))
   assert.ok(!blocks.some(o=>o.x1-.48<x&&o.x2+.48>x&&o.z1-.48<z&&o.z2+.48>z),[x,z].join(','))
  }
 }
 assert.equal(options.size,7)
})
test('a map pin round trips, and both axes of every new corner are enclosed',()=>{
 const {j}=setup()
 for(const s of [-1,1])for(const t of [-1,1]){
  const x=s*(extent-2),z=t*(extent-2)
  assert.ok(Math.abs(coord(xy(x)/720)-x)<.01)
  assert.equal(j.ground.sweep({x,z},{x:x+s*4,z},.48)?.kind,'edge')
  assert.equal(j.ground.sweep({x,z},{x,z:z+t*4},.48)?.kind,'edge')
 }
})
test('all horses can finish Amber Run under their own power and a straight run misses',()=>{
 for(const breed of [0,1,2,3,-1]){
  const {j,h}=setup()
  horizons(new Scene(),j,new Texture())
  Object.assign(h,arrival(1),{breed:Math.max(0,breed),y:j.ground.sampleSupport(1300,80).height})
  for(let n=0;n<1100&&h.z> -67;n++){
   const prev={...h},target=j.voyage.target
   const aim=target?Math.atan2(target.x-h.x,Math.max(2,h.z-target.z)):0
   const steer=breed<0?0:Math.max(-1,Math.min(1,(aim-h.yaw-h.turn*.1)*6))
   stepHorse(h,{drive:1,steer},j.ground,[])
   j.tick(h,prev)
  }
  assert.equal(j.book.stars,breed<0?0:2)
  assert.ok(j.voyage.timer<gateLimit)
 }
})
test('each rite respects timing, order and one-time credit, with a persistent final reward',()=>{
 const {j,h,save,disk}=setup()
 function move(x:number,z:number,call=false){
  const prev={...h}
  h.x=x;h.z=z;h.tick++;j.tick(h,prev,call)
 }
 for(const p of course[0]){move(p.x,p.z);assert.equal(j.ground.sampleSupport(p.x,p.z).material,'water')}
 h.speed=7;for(let k=0;k<130;k++)move(0,1289)
 assert.equal(j.book.stars,0);h.speed=0
 for(let k=0;k<120;k++)move(0,1289)
 assert.equal(j.book.stars,1)
 move(1300,80);move(1300,59)
 for(let k=0;k<=gateLimit;k++)move(1300,59)
 assert.equal(j.voyage.step,0)
 for(const p of course[1]){move(p.x,p.z+1);move(p.x,p.z-1)}
 assert.equal(j.book.stars,3)
 for(const k of [0,1,2,0,1]){const p=course[2][k];move(p.x,p.z)}
 assert.equal(j.book.stars,7)
 move(0,-1299,true)
 assert.equal(j.voyage.step,0)
 for(let k=0;k<141;k++)move(0,-1299)
 for(let k=0;k<25;k++)move(0,-1299,true)
 assert.equal(j.voyage.step,1)
 for(let k=0;k<270;k++)move(0,-1299,true)
 for(const p of quarters)move(p.x,p.z,true)
 assert.equal(save.p.gold,160);assert.equal(save.p.xp,280)
 assert.equal(j.book.stars,15);assert.ok(j.book.starwake)
 assert.equal(j.book.done,0);assert.equal(j.book.awakened,0)
 assert.deepEqual(new Save(disk).p,save.p)
})
test('canopy profiles remain valid, unearned stars and invalid outer discoveries are rejected',()=>{
 const p=fresh()
 for(const k of ['stars','explored','starwake'])Reflect.deleteProperty(p.jungle,k)
 assert.ok(valid(p))
 assert.ok(!valid({...p,jungle:{...p.jungle,stars:2}}))
 assert.ok(!valid({...p,jungle:{...p.jungle,explored:4096}}))
 assert.ok(!valid({...p,jungle:{...p.jungle,starwake:true}}))
})
