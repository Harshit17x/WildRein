import test from 'node:test'
import assert from 'node:assert/strict'
import {contracts,selectCourse,point,station,circuit,crossing,gates,obstacles,finish,lap,locate,unwrap} from '../src/race/course.ts'
import {sites} from '../src/discovery/sites.ts'
import {fresh} from '../src/progress/profile.ts'
import {claim,settle} from '../src/progress/rewards.ts'
import {Save} from '../src/progress/save.ts'

test('all ten unique discoveries are reachable with either unlock order',()=>{
 const ids=[...sites,...contracts.finds].map(f=>f.id).sort((a,b)=>a-b)
 assert.deepEqual(ids,[1,2,3,4,5,6,7,8,9,10])
 for(const race of [true,false]){
  const p=fresh()
  if(race){
   for(let i=0;i<3;i++)assert.ok(settle(p,i+1,i,i+1,6012))
   assert.deepEqual(p.owned,[0,1,2])
   assert.ok(!claim(p,10))
   claim(p,3)
  }else for(const id of [1,2,4,3])assert.ok(claim(p,id))
  assert.deepEqual(p.owned,[0,1,2,3])
  for(const id of ids)claim(p,id)
  for(const id of ids)assert.ok(!claim(p,id))
  assert.equal(p.gold,race?335:200)
  assert.equal(p.xp,race?610:460)
  assert.equal(p.bonds[0].length,race?13:10)
 }
})
test('Phase 6 primary and backup load with post defaults and preserve records',()=>{
 const old={...fresh(),gold:89,best:[6212,0,0]}
 const {posts,challenge,sketch,...prior}=old
 let data=JSON.stringify({primary:prior,backup:prior})
 const db={getItem:()=>data,setItem:(_:string,s:string)=>{data=s}}
 const save=new Save(db)
 assert.deepEqual(save.p,old)
 save.change(p=>claim(p,7))
 assert.equal(new Save(db).p.gold,109)
})
for(const id of [0,1,2])test('check forward gates, seam continuity, approaches, landings and bypasses on '+contracts.events[id],()=>{
 selectCourse(id)
 assert.equal(finish,contracts.laps[id]*lap)
 for(const [i,g] of gates.entries()){
  if(i)assert.ok(g.s>gates[i-1].s)
  const a=point(g.s-1),b=point(g.s+1)
  assert.ok(crossing(g,a,b)>0)
  assert.equal(crossing(g,b,a),-1)
 }
 for(let s=-14;s<finish+1;s+=2){
  const p=point(s),q=locate(p.x,p.z)
  assert.ok(Math.abs(unwrap(q.s,s)-s)<.1)
  assert.ok(circuit.sampleSupport(p.x,p.z).valid)
 }
 for(const [i,o] of obstacles.entries()){
  assert.ok(o.s-(obstacles[i-1]?.s??0)>35&&finish-o.s>22)
  for(const side of [-1,0,1])for(let x=-35;x<=19;x++){
   const p=point(o.s+x,side*station(o.s+x).w)
   assert.ok(circuit.sampleSupport(p.x,p.z).valid)
  }
 }
 for(const f of contracts.finds.filter(f=>f.route===id)){
  assert.ok(f.s>16&&f.s<finish-16&&obstacles.every(o=>Math.abs(f.s-o.s)>23))
 }
 if(id===2){
  const w=point(577,-4.6),d=point(577)
  assert.equal(circuit.sampleSupport(w.x,w.z).material,'water')
  assert.equal(circuit.sampleSupport(d.x,d.z).material,'dirt')
 }
 selectCourse(0)
})
