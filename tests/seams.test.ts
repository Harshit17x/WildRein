import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {chunk,cellIds,columns,sight,allowed,survey,archHeight,millHeight,verge} from '../src/world/land.ts'
import {trees,stoneFence,B,F,M,millX,millZ,world,terrain,trailX,halfDeck,deckW} from '../src/world/surface.ts'
import {rocks,woodland,herbs,margin} from '../src/world/planting.ts'
import {Regions,unpack} from '../src/world/regions.ts'
const bytes=(id:number)=>readFileSync('public/packs/valley/meadow'+id+'.bin')
test('border samples and support agree to a centimetre across the opening',()=>{
 for(const id of cellIds.slice(1)){
  const s=id*chunk,a=columns((id-1)*chunk+chunk),b=columns(s)
  assert.equal(a.length,b.length)
  for(let j=0;j<a.length;j++){
   assert.ok(Math.hypot(...a[j].map((v,i)=>v-b[j][i]))<.01)
   assert.ok(Math.abs(world.sampleSupport(a[j][0],a[j][2]).height-a[j][1])<.01)
  }
 }
 for(const sign of [-1,1])for(let x=-deckW;x<deckW;x+=.05)
  assert.ok(Math.abs(terrain(x,-B+sign*halfDeck))<.01)
 for(let s=0;s<M;s+=.1)assert.ok(world.sampleSupport(trailX(s),-s).valid)
})
test('resident plants, rocks and quantized meadow footprints leave the track and bypass open',()=>{
 for(const id of cellIds)for(const [x,s,,w] of [...herbs(id,false),...unpack(bytes(id))])assert.ok(verge(x,s)>w*.47)
 for(const [x,s,r] of rocks())assert.ok(allowed(x,s,r))
 for(const [x,s,t,w] of [...margin(),...woodland()])assert.ok(t===10?Math.abs(x)>deckW+.45:verge(x,s)>Math.min(3.6,w*.46))
 for(const [x,z,r] of trees)assert.ok(verge(x,-z)>r*.59)
 for(const [x,s] of stoneFence)assert.ok(verge(x,s)>1)
})
test('survey sightlines from ride height keep the sail and bridge lookout clear',()=>{
 for(const s of [0,B,F])assert.ok(sight(s,millX,-millZ,millHeight).min>1)
 for(const s of [0,B])assert.ok(sight(s,survey.arch.x,survey.arch.s,archHeight).min>1)
})
test('twenty sprints and reversals with out-of-order and rejected requests',async()=>{
 const installed=new Set<number>(),pending:Array<()=>void>=[]
 let requests=0
 const tiles=new Regions(id=>new Promise((resolve,reject)=>{
  const fail=++requests%4===0
  pending.push(()=>fail?reject(Error('offline')):resolve(bytes(id)))
 }),id=>{
  assert.ok(!installed.has(id));installed.add(id)
  return ()=>{installed.delete(id)}
 })
 for(let j=0;j<20;j++){
  const dir=j%2?-1:1
  for(let i=0;i<=340;i+=9){
   const s=dir>0?i:340-i
   tiles.seek(s,48)
   if(i%36===0)pending.pop()?.()
   await Promise.resolve();await Promise.resolve()
   for(const id of installed)assert.ok(tiles.active.has(id))
   assert.ok(world.sampleSupport(trailX(s),-s).valid)
  }
 }
 while(pending.length)pending.pop()?.()
 await new Promise(r=>setImmediate(r))
 assert.ok(requests>=100&&installed.size>0)
 for(const id of installed)assert.ok(tiles.active.has(id))
 tiles.seek(0,0);assert.equal(installed.size,0);assert.equal(tiles.active.size,0)
})

import {Lookout} from '../src/ride/lookout.ts'
import {horse} from '../src/ride/horse.ts'
test('the bridge clue is directional, never takes the reins and does not retrigger on the return',()=>{
 const cue=new Lookout(),h=horse(0,-B+17)
 h.speed=12
 assert.ok(cue.update(h,0))
 h.tick+=9
 assert.equal(cue.update(h,0),false)
 assert.ok(h.listen>.9&&cue.caption(h).includes('left'))
 cue.update(h,Math.atan2(survey.arch.x,survey.arch.s+h.z))
 assert.ok(cue.caption(h).includes('missing'))
 assert.equal(h.yaw,0);assert.equal(h.speed,12)
 h.tick+=240;h.yaw=Math.PI
 assert.equal(cue.update(h,0),false);assert.equal(h.listen,0);assert.equal(cue.caption(h),'')
 cue.reset();assert.equal(cue.update(h,0),false)
 h.yaw=0;assert.ok(cue.update(h,0))
})
test('corrupt detail cannot install a partial scene',()=>{
 assert.throws(()=>unpack(Uint8Array.of(1,2,3)))
 assert.throws(()=>unpack(Uint8Array.of(0,0,0,0,44,1,1,1)))
})
