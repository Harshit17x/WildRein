import test from 'node:test'
import assert from 'node:assert/strict'
import {nearestUndiscovered,ScoutPulse} from '../src/ride/instinct.ts'

test('nearestUndiscovered finds closest unsolved target and computes bearing side',()=>{
 const targets=[
  {x:25,z:-40,label:'Eastern lantern'},
  {x:-12,z:-10,label:'Left shrine'}
 ]
 const hit=nearestUndiscovered({x:0,z:0,yaw:0},targets,60)
 assert.ok(hit)
 assert.equal(hit.label,'Left shrine')
 assert.ok(hit.side<0)
 assert.equal(nearestUndiscovered({x:0,z:0,yaw:0},targets,5),undefined)
 assert.equal(nearestUndiscovered({x:0,z:0,yaw:0},[]),undefined)
})

test('ScoutPulse respects duration, cooldown, and rewarded boost',()=>{
 const pulse=new ScoutPulse()
 assert.equal(pulse.isActive(1000),false)
 assert.equal(pulse.trigger(1000),true)
 assert.equal(pulse.isActive(5000),true)
 assert.equal(pulse.trigger(5000),false)
 assert.ok(pulse.cooldownLeftSec(5000)>0)
 assert.equal(pulse.isActive(17000),false)
 assert.equal(pulse.trigger(27000),true)
 pulse.boost(30000,45000)
 assert.equal(pulse.isActive(70000),true)
})
