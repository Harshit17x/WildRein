import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,valid} from '../src/progress/profile.ts'
import {recordFlowBonus,spotlightFor,tierFor,validLadder} from '../src/progress/ladder.ts'

test('tier benchmarks rank race times cleanly',()=>{
 assert.equal(tierFor('valley-0',91),'Champion Silk')
 assert.equal(tierFor('valley-0',95),'Gold')
 assert.equal(tierFor('valley-0',106),'Silver')
 assert.equal(tierFor('valley-0',130),'Bronze')
 assert.equal(tierFor('valley-0',0),'None')
})

test('spotlight pool only includes unlocked modes and records bounded flow bonuses',()=>{
 const p=fresh()
 assert.equal(validLadder(p),true)
 assert.equal(valid(p),true)
 assert.ok(spotlightFor(p,5).id.startsWith('valley-'))
 const bonus=recordFlowBonus(p,'valley-0',91.4,4)
 assert.equal(bonus,20)
 assert.equal(p.gold,20)
 assert.equal(p.ladder!.maxFlow,4)
 assert.equal(p.ladder!.best['valley-0'],91.4)
 assert.equal(validLadder(p),true)
})
