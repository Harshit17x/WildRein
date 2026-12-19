import test from 'node:test'
import assert from 'node:assert/strict'
import {dbToGain,musicGain,TRACK_FILES,trackForContext,trackUrl} from '../src/audio/music.ts'

test('musicGain applies quadratic perceptual taper clamped safely',()=>{
 assert.equal(musicGain(0),0)
 assert.equal(musicGain(100),1)
 assert.equal(musicGain(50),0.25)
 assert.equal(musicGain(-20),0)
 assert.equal(musicGain(200),1)
 assert.equal(musicGain(NaN),0)
})

test('dbToGain converts decibels accurately and clamps extremes',()=>{
 assert.equal(Math.round(dbToGain(0)*1000)/1000,1)
 assert.ok(Math.abs(dbToGain(-6)-0.5012)<0.005)
 assert.ok(Math.abs(dbToGain(-8)-0.3981)<0.005)
 assert.ok(dbToGain(-200)>0&&dbToGain(-200)<=0.002)
})

test('trackForContext selects active region or race track cleanly',()=>{
 assert.equal(trackForContext({}),'valley')
 assert.equal(trackForContext({racing:true,touring:false}),'race')
 assert.equal(trackForContext({racing:true,touring:true}),'valley')
 assert.equal(trackForContext({jungle:true}),'jungle')
 assert.equal(trackForContext({jungle:true,coast:true}),'coast')
 assert.equal(trackForContext({jungle:true,hollow:true}),'hollow')
 assert.equal(trackForContext({jungle:true,sun:true}),'sun')
 assert.equal(trackForContext({jungle:true,racing:true}),'race')
})

test('all seven music tracks resolve to relative mp3 paths',()=>{
 const ids=Object.keys(TRACK_FILES) as (keyof typeof TRACK_FILES)[]
 assert.equal(ids.length,7)
 for(const id of ids){
  assert.match(trackUrl(id),/^\.\/music\/[a-z-]+\.mp3$/)
 }
})
