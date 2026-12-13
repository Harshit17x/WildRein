import test from 'node:test'
import assert from 'node:assert/strict'
import {world,B,F,M,trailX,halfDeck,terrain} from '../src/world/surface.ts'
test('survey transform preserves the surveyed distances',()=>{
 assert.ok(Math.abs(B-82.735)<.01)
 assert.ok(Math.abs(Math.hypot(trailX(F),F-B)-Math.hypot(48,86))<.01)
 assert.ok(Math.abs(Math.hypot(trailX(M)-trailX(F),M-F)-Math.hypot(98,86))<.01)
})
test('deck is continuous and above the river',()=>{
 for(let s=B-halfDeck;s<=B+halfDeck;s+=.2){
  const a=world.sampleSupport(0,-s)
  assert.equal(a.material,'wood')
  assert.ok(a.height>=terrain(0,-s)-.001)
 }
 assert.equal(world.sampleSupport(12,-B).valid,false)
 for(const s of [B-halfDeck,B+halfDeck]){
  assert.ok(Math.abs(terrain(0,-s)-world.sampleSupport(0,-B).height)<.01)
 }
})
test('20 fast sweeps against the sides and across the hurdle',()=>{
 for(let i=0;i<20;i++){
  const z=-B-8+i*.8
  assert.ok(world.sweep({x:0,z},{x:i%2?7:-7,z},.4)?.kind==='wall')
  const x=trailX(F)-4+i*.4
  assert.ok(world.sweep({x,z:1-F},{x,z:-1-F},.4)?.kind==='jump')
 }
})
