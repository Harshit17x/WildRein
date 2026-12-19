import test from 'node:test'
import assert from 'node:assert/strict'
import {canShowInterstitial,COOLDOWN_MS,HONEYMOON_MS} from '../src/platform/ads.ts'

test('interstitial gate enforces honeymoon shield, cooldown, and never breaks racing or stories',()=>{
 const start=1000
 assert.equal(canShowInterstitial({nowMs:start+10000,sessionStartMs:start,lastBreakMs:0,racing:false,inStoryPause:false}),false)
 assert.equal(canShowInterstitial({nowMs:start+HONEYMOON_MS+1,sessionStartMs:start,lastBreakMs:0,racing:true,inStoryPause:false}),false)
 assert.equal(canShowInterstitial({nowMs:start+HONEYMOON_MS+1,sessionStartMs:start,lastBreakMs:0,racing:false,inStoryPause:true}),false)
 assert.equal(canShowInterstitial({nowMs:start+HONEYMOON_MS+1,sessionStartMs:start,lastBreakMs:0,racing:false,inStoryPause:false}),true)
 const last=start+HONEYMOON_MS+1
 assert.equal(canShowInterstitial({nowMs:last+COOLDOWN_MS-500,sessionStartMs:start,lastBreakMs:last,racing:false,inStoryPause:false}),false)
 assert.equal(canShowInterstitial({nowMs:last+COOLDOWN_MS+1,sessionStartMs:start,lastBreakMs:last,racing:false,inStoryPause:false}),true)
})
