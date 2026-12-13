import test from 'node:test'
import assert from 'node:assert/strict'
import {circuit,point,gates,finish,locate,crossing,station,obstacles} from '../src/race/course.ts'
import {entrant,judge,compare,resetAtGate} from '../src/race/rules.ts'
test('measured line and both passing edges are connected',()=>{
 assert.ok(finish>1224&&finish<1300)
 for(let s=-14;s<finish+5;s+=.25)for(const d of [-5,0,5]){
  const {x,z}=point(s,d),u=locate(x,z)
  assert.ok(Math.abs(u.s-s)<.17&&Math.abs(u.d-d)<.045)
  assert.ok(circuit.sampleSupport(x,z).valid)
  assert.ok(station(s).w>=5.1)
 }
 for(const g of gates)assert.equal(crossing(g,point(g.s-1),point(g.s+1))>0,true)
 for(const o of obstacles)assert.ok(o.s<finish-40)
})
test('finite directed start, ordered gates, recovery and legal return',()=>{
 const e=entrant(0)
 function cross(s:number,a:number,b:number,d=0){
  Object.assign(e.prev,point(s+a,d));Object.assign(e.h,point(s+b,d));judge(e,30)
 }
 cross(0,1,-1);cross(0,-1,1,14);cross(gates[1].s,-1,1)
 assert.equal(e.next,0)
 cross(0,-1,1);cross(gates[2].s,-1,1)
 assert.equal(e.next,1)
 resetAtGate(e)
 assert.equal(e.delay,84);assert.ok(e.s<1)
 cross(gates[1].s,-1,1,4)
 assert.equal(e.next,2)
})
test('fractional finish and a true tie break by ID',()=>{
 const a=entrant(1),b=entrant(2)
 for(const e of [a,b]){
  e.next=gates.length-1
  Object.assign(e.prev,point(finish-(e.id===1?.7:.3)))
  Object.assign(e.h,point(finish+.5));judge(e,1200)
 }
 assert.ok(b.time<a.time&&compare(a,b)>0)
 a.time=b.time;assert.ok(compare(a,b)<0)
})
