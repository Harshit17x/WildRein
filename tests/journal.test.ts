import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,valid} from '../src/progress/profile.ts'
import {Save,pack} from '../src/progress/save.ts'
import {stamp,featured,recordRace} from '../src/progress/journal.ts'
import {Trace,readTrace} from '../src/race/trace.ts'

test('seven nonconsecutive riding days keep their ribbons and midnight cannot double-pay',()=>{
 const p=fresh()
 for(let i=0;i<9;i++){
  const d=20300+i*3
  assert.ok(stamp(p,d))
  assert.equal(stamp(p,d),false)
  assert.equal(stamp(p,d-1),false)
  assert.notEqual(featured(d).course,featured(d+1).course)
 }
 assert.equal(p.book.days,9)
 assert.equal(p.book.ribbon,6)
 assert.equal(p.bonds[0].length,5)
 assert.equal(valid(p),true)
})
test('old saves, permanent victories, distinct daily rivals and a new horse',()=>{
 const prior={...fresh(),book:undefined,gold:149}
 const save=new Save({getItem:()=>JSON.stringify({primary:prior,backup:prior}),setItem:()=>{}})
 assert.equal(save.warning,'')
 const p=save.p,d=21400,{course,rival}=featured(d)
 assert.equal(p.gold,149)
 p.owned.push(1);p.mount=1
 const win={order:[0,1,2,3,4,5],clean:7}
 recordRace(p,course,win,d)
 recordRace(p,course,{order:[1,2,3,4,5,0],clean:1},d)
 assert.equal(p.book.clean[course],7)
 assert.ok(p.book.rivals[course]&(1<<rival))
 assert.equal(p.book.duels,1)
 assert.equal(p.bonds[1].length,1)
 assert.ok(valid(p))
 assert.equal(valid(JSON.parse(JSON.stringify({...p,book:{...p.book,last:null}}))),false)
 p.book.ribbon=6
 assert.equal(valid(p),false)
})
test('duels award once, on the correct route, only after beating the selected rival',()=>{
 const p=fresh(),d=20000,{course,rival}=featured(d)
 const win={order:[0,1,2,3,4,5],clean:7}
 recordRace(p,(course+1)%3,win,d)
 recordRace(p,course,{order:[rival,0,...win.order.filter(i=>i&&i!==rival)],clean:0},d)
 assert.equal(p.book.duels,0)
 recordRace(p,course,win,d)
 recordRace(p,course,win,d)
 assert.equal(p.book.duels,1)
 recordRace(p,featured(d+1).course,win,d+1)
 assert.equal(p.book.duels,2)
 assert.equal(p.book.days,2)
 assert.ok(valid(p))
})

test('recovery frames, damaged bytes and missing runs never create a visible rider',()=>{
 const trace=new Trace()
 trace.write(0,10,0,0,false,false)
 trace.write(12,12,0,0,false,false,0,true)
 trace.write(24,0,0,0,false,false)
 trace.write(36,2,0,0,false,true)
 const play=readTrace(trace.encode())!
 for(const t of [-1,0,11,12,21,36,900])assert.equal(play(t),undefined)
 assert.equal(play(30)?.duck,.5)
 assert.equal(readTrace(''),undefined)
 assert.equal(readTrace('A'.repeat(8005)),undefined)
})

test('pace trace interpolates the recorded line and fits three long races twice',()=>{
 const t=new Trace()
 for(let tick=0;tick<=50000;tick++)t.write(tick,tick*.04,-1.2,0,false,false)
 const raw=t.encode(),sample=readTrace(raw)!
 assert.ok(Math.abs(sample(1234)!.s-49.36)<.11)
 assert.equal(sample(400)!.d,-1.2)
 assert.equal(readTrace('broken!'),undefined)
 const p=fresh()
 const full=new Trace()
 for(let tick=0;tick<14400;tick+=12)full.write(tick,tick*.04,-1.2,0,false,false)
 assert.equal(full.encode().length,8004)
 p.book.traces.fill(full.encode())
 assert.ok(new TextEncoder().encode(pack(p,p)).length<64000)
})
