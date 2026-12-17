import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {herdAnimal,macaws} from '../src/jungle/wildlife.ts'
import {Save} from '../src/progress/save.ts'
import {fresh,valid} from '../src/progress/profile.ts'
import {horse,stepHorse} from '../src/ride/horse.ts'
import {paths,gorges,start,runs,JungleLand,distance,road} from '../src/jungle/land.ts'
import {Expedition,unlocked,encounters} from '../src/jungle/expedition.ts'

test('deer watch walking riders, bound away from a gallop and remain near home',()=>{
 function approach(speed:number){
  const update=herdAnimal({x:0,z:0},false),rider={x:3,z:8,speed}
  let pose=update(rider,0)
  for(let t=1;t<=60;t++)pose=update(rider,t/60)
  assert.deepEqual(update(rider,1),pose)
  assert.ok(pose.alert>.9)
  for(let t=61;t<480;t++){
   const p=update(rider,t/60)
   assert.ok(Math.abs(p.x)<9&&Math.abs(p.z)<9)
  }
  return pose
 }
 assert.equal(approach(2).speed,0)
 assert.ok(approach(10).z< -2)
})
test('macaws keep circling a waiting rider and land again when the path clears',()=>{
 const scene=new Scene(),animate=macaws(scene),bird=scene.children[0]
 const p=gorges[0],h=horse(p.x,p.z+22)
 animate(h,0)
 const perch=bird.position.clone()
 for(let t=1;t<=780;t++)animate(h,t/60)
 const mid=bird.position.clone()
 for(let t=781;t<=840;t++)animate(h,t/60)
 assert.ok(mid.distanceTo(bird.position)>4)
 h.z+=22
 for(let t=841;t<=1080;t++)animate(h,t/60)
 assert.ok(bird.position.distanceTo(perch)<.07)
})
test('hidden places require local actions and award once across return trips and reloads',()=>{
 const {j,h,disk,save}=setup()
 assert.equal(j.book.rumours,0)
 for(const [i,s] of j.secrets.entries()){
  const marker={x:s.x,z:s.z+9}
  assert.equal(j.ground.sweep(marker,s,.48),null,s.name)
  Object.assign(h,marker,{grounded:true,speed:0,duck:0})
  j.tick(h,h)
  assert.equal(j.book.rumours,(2<<i)-1)
  assert.equal(j.close,false)
  assert.equal(new Save(disk).p.jungle.awakened,(1<<i)-1)
  h.z=s.z
  h.speed=7
  for(let n=0;n<185;n++){h.tick++;j.tick(h,h)}
  assert.ok(j.close)
  Object.assign(h,horse(s.x,s.z+3),{y:j.ground.sampleSupport(s.x,s.z+3).height,jungle:j.ground})
  for(let n=0;n<180;n++){
   const prev={...h}
   stepHorse(h,{
    drive:s.action==='walk'&&n<28?1:0,
    duck:s.action==='duck',jump:s.action==='jump'&&n===4
   },j.ground,[])
   j.tick(h,prev,s.action==='call'&&n===2)
  }
  assert.ok(j.solved,s.name)
  assert.equal(save.p.gold,(i+1)*30)
  assert.equal(save.p.xp,(i+1)*50)
 }
 const reload=new Save(disk),again=new Expedition(reload,()=>{})
 assert.equal(again.book.awakened,63)
 assert.equal(again.book.done,0)
 assert.equal(again.book.phantom,false)
 Object.assign(h,{x:j.secrets[0].x,z:j.secrets[0].z})
 again.tick(h,h,true)
 assert.equal(reload.p.gold,180)
})
test('pre-canopy records remain valid, but unvisited or out-of-range awakenings fail',()=>{
 const p=fresh()
 assert.ok(!valid({...p,jungle:{...p.jungle,awakened:1}}))
 assert.ok(!valid({...p,jungle:{...p.jungle,rumours:64}}))
 Reflect.deleteProperty(p.jungle,'rumours')
 Reflect.deleteProperty(p.jungle,'awakened')
 assert.ok(valid(p))
})

function setup(){
 let raw:string|null=null
 const disk={getItem:()=>raw,setItem:(_:string,s:string)=>{raw=s}}
 const save=new Save(disk)
 save.change(p=>{p.jungle.seed=53})
 const j=new Expedition(save,()=>{})
 const h=horse()
 return {h,j,disk,save}
}
test('jungle survey clears the full 21 km centreline, including each bridge',()=>{
 const course=new JungleLand()
 let length=0
 for(const path of paths)for(let i=1;i<path.length;i++){
  length+=distance(path[i-1],path[i])
  assert.equal(course.sweep(path[i-1],path[i],.48),null,JSON.stringify(path[i]))
 }
 assert.ok(length>21000)
 for(const p of gorges)for(let z=-16;z<=16;z++){
  assert.ok(road(p.x,p.z+z)<1)
  assert.equal(course.sampleSupport(p.x,p.z+z).material,'wood')
 }
})
test('encounters vary by seed, with reachable objectives and a northbound introduction',()=>{
 assert.notDeepEqual(encounters(13),encounters(414))
 for(let seed=1;seed<=64;seed++){
  const sites=encounters(seed)
  assert.equal(sites.length,14)
  assert.ok(sites[0].points.every(t=>t.z<sites[0].z))
  for(const s of sites){
   for(const goal of s.points)assert.ok(distance(s,goal)<215)
  }
 }
})
test('real horse can cross the span and discover the camp without steering or trail assist',()=>{
 const {h,j}=setup()
 Object.assign(h,start,{y:j.ground.sampleSupport(start.x,start.z).height})
 let boards=false
 for(let i=0;i<740;i++){
  const prev={...h}
  stepHorse(h,{drive:1},j.ground,[])
  assert.equal(j.tick(h,prev),undefined)
  boards||=h.surface==='wood'
 }
 assert.ok(boards);assert.equal(j.crossing,-1);assert.equal(j.active,0)
 assert.equal(j.book.known,1);assert.equal(j.book.done,0)
})
test('a failed bridge returns to the correct bank in either direction',()=>{
 for(const side of [-1,1]){
  const {h,j}=setup()
  Object.assign(h,gorges[0]);h.z+=side*12
  let back
  for(let n=1;n<=230&&!back;n++)back=j.tick(h,h)
  assert.equal(back?.z,gorges[0].z+side*24)
  assert.equal(j.crossing,-1)
 }
})
test('discovery is local, the herd requires stillness, and the coat and rewards survive a reload',()=>{
 const {j,h,disk,save}=setup()
 assert.equal(j.book.known,0)
 for(const index of [4,0,1,2,7,10]){
  const site=j.sites[index]
  Object.assign(h,{x:site.x,z:site.z})
  j.tick(h,h)
  assert.equal(j.active,index)
  if(index===4){
   h.speed=6
   for(let t=0;t<210;t++)j.tick(h,h)
   assert.equal(j.book.done,0);h.speed=0
   for(let t=0;t<180;t++)j.tick(h,h)
  }else for(const p of site.points){
   Object.assign(h,p);j.tick(h,h)
  }
  assert.equal(j.active,-1)
  assert.equal(unlocked(j.book.done),index===10)
 }
 const reload=new Save(disk)
 assert.deepEqual(reload.p,save.p)
 assert.ok(reload.p.jungle.phantom)
 assert.equal(reload.p.gold,150);assert.equal(reload.p.xp,240)
 j.tick(h,h);assert.equal(j.active,-1)
 assert.equal(save.p.gold,150)
})
test('both timed sprints accept real jumps and ducks and reject a missed jump',()=>{
 for(const i of [0,1])for(const jump of [false,true]){
  const {h,j,save}=setup(),s=runs[i]
  Object.assign(h,{x:s.x,z:s.z+24,y:j.ground.sampleSupport(s.x,s.z+24).height})
  for(let t=0;t<1030;t++){
   const prev={...h},d=h.z-(j.target?.z??Infinity)
   stepHorse(h,{drive:1,jump:jump&&j.step%2===0&&d<6&&d>5.5,duck:j.step%2===1&&d<8},j.ground,[])
   j.tick(h,prev)
  }
  assert.equal(j.book.times[i]>0,jump)
  assert.equal(save.p.gold,jump?25:0)
 }
})
test('older profiles load, invalid quest masks and malformed trial records fail validation',()=>{
 const p=fresh()
 assert.ok(!valid({...p,jungle:{...p.jungle,done:1}}))
 assert.ok(!valid({...p,jungle:{...p.jungle,times:[0,-2]}}))
 Reflect.deleteProperty(p,'jungle')
 assert.ok(valid(p))
})
