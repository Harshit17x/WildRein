import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh,cleanName} from '../src/progress/profile.ts'
import {Save,pack,openAccount} from '../src/progress/save.ts'
import {claim,settle,shop,bond} from '../src/progress/rewards.ts'
function memory(){
 const data=new Map<string,string>()
 return {data,denied:false,getItem(k:string){return data.get(k)??null},setItem(k:string,v:string){if(this.denied)throw Error('Quota');data.set(k,v)}}
}
test('empty, v1 migration and exact bounded current / backup records',()=>{
 const db=memory(),s=new Save(db)
 assert.equal(s.p.gold,0)
 db.data.set(s.key,JSON.stringify({version:1,xp:80,gold:19}))
 const m=new Save(db)
 assert.equal(m.p.gold,19)
 m.change(p=>claim(p,1))
 assert.equal(new Save(db).p.gold,39)
 assert.equal(JSON.parse(db.data.get(s.key)!).backup.gold,19)
 assert.throws(()=>pack({...fresh(),names:['a'.repeat(66500)]},fresh()))
})
test('corrupt, partial, unknown and unreadable valid data are protected',()=>{
 for(const raw of ['{','{"version":2}','{"version":3,"xp":2}',JSON.stringify({primary:{...fresh(),revision:8,version:99},backup:fresh()})]){
  const db=memory()
  db.data.set(new Save(db).key,raw)
  const s=new Save(db)
  s.change(p=>claim(p,1))
  assert.ok(s.warning)
  assert.equal(db.data.get(s.key),raw)
 }
})
test('invalid primary can use a valid backup without overwriting the slot',()=>{
 const db=memory(),p=fresh();p.gold=42
 db.data.set(new Save(db).key,JSON.stringify({primary:{},backup:p}))
 const s=new Save(db)
 assert.equal(s.p.gold,42);assert.ok(s.warning)
})
test('quota and competing writers preserve last good save and in-memory reward',()=>{
 const db=memory(),s=new Save(db)
 s.change(p=>claim(p,1));db.denied=true
 s.change(p=>claim(p,2));assert.equal(s.p.gold,40);assert.ok(s.warning)
 assert.equal(new Save(db).p.gold,20)
 db.denied=false;s.retry();assert.equal(new Save(db).p.gold,40)
 const other=new Save(db);s.change(p=>claim(p,3));other.change(p=>claim(p,4))
 assert.ok(other.warning);assert.deepEqual(new Save(db).p.seals,[1,2,3])
})
test('unique claims, crossing, cosmetic purchases, name and bond',()=>{
 const p=fresh()
 assert.ok(!claim(p,10))
 for(const id of [1,2,4,3,10,10,1])claim(p,id)
 assert.equal(p.gold,100);assert.equal(p.xp,260)
 assert.deepEqual(p.owned,[0,1,2,3]);assert.ok(shop(p,1));shop(p,1);assert.ok(!shop(p,2));assert.equal(p.gold,40)
 assert.equal(cleanName('     ',0),'Sienna');assert.equal([...cleanName('😀'.repeat(50),2)].length,18)
 for(let m=0;m<4;m++){
  p.mount=m;const old=p.bonds[m].length
  for(let i=0;i<14;i++){assert.ok(bond(p,i));assert.ok(!bond(p,i))}
  assert.equal(p.bonds[m].length,old+14)
 }
})
test('a replayed settlement cannot pay after history eviction, event gates need distinct wins or finishes',()=>{
 const p=fresh()
 for(let i=1;i<=100;i++)settle(p,i,0,6,6000)
 assert.equal(p.gold,2500);assert.ok(p.recent.length<=16);assert.deepEqual(p.owned,[0,1])
 assert.ok(!settle(p,1,0,1,5000));assert.ok(!settle(p,100,0,1,5000));assert.equal(p.gold,2500)
 settle(p,101,1,1,5500);settle(p,102,2,2,5980);assert.deepEqual(p.owned,[0,1,2])
 claim(p,3);assert.ok(p.owned.includes(3));assert.equal(p.medals[1],1)
})
test('account change ignores stale asynchronous reads and keeps slots isolated',async()=>{
 const db=memory(),switchTo=openAccount()
 let end!:(d:typeof db)=>void
 const older=switchTo('ann',new Promise<typeof db>(r=>end=r))
 const active=await switchTo('ben',Promise.resolve(db));active!.change(p=>claim(p,1))
 end(db);assert.equal(await older,undefined)
 assert.equal(new Save(db,'ann').p.gold,0);assert.equal(new Save(db,'ben').p.gold,20)
})
