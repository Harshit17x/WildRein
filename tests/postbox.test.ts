import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,valid} from '../src/progress/profile.ts'
import {claimDailyPost,dailyDispatch,POSTCARDS,validPost} from '../src/progress/postbox.ts'

test('postbox preserves legacy saves and never resets across skipped days',()=>{
 const p=fresh()
 assert.equal(validPost(p),true)
 assert.equal(valid(p),true)
 const first=claimDailyPost(p,100)
 assert.equal(first.ok,true)
 assert.equal(first.gold,POSTCARDS[0].rewardGold)
 // Same day idempotent
 assert.equal(claimDailyPost(p,100).ok,false)
 // Skip 30 days: no penalty, simply advances to stamp 2
 const next=claimDailyPost(p,130)
 assert.equal(next.ok,true)
 assert.equal(dailyDispatch(p,130).totalStamps,2)
 assert.match(dailyDispatch(p,130).tomorrow,/Tomorrow at Stable Rise/)
})

test('malformed post state fails validation closed',()=>{
 const p=fresh()
 p.post={stamps:1<<19,lastClaim:10,favorDay:-1,claimedCount:1}
 assert.equal(validPost(p),false)
})
