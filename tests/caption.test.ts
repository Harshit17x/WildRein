import test from 'node:test'
import assert from 'node:assert/strict'
import {CaptionFeed,readDurationMs} from '../src/ui/caption.ts'

test('readDurationMs scales reading time smoothly with prompt length',()=>{
 assert.equal(readDurationMs(''),0)
 assert.equal(readDurationMs('Short hint'),2200)
 const long='Ride freely · Follow the clay or explore the undergrowth'
 const ms=readDurationMs(long)
 assert.ok(ms>=3500&&ms<=4500)
 assert.equal(readDurationMs('x'.repeat(200)),5400)
})

test('CaptionFeed shows each situational trigger once for reading, pauses safely, and clears',()=>{
 const feed=new CaptionFeed()
 const text='Hold W to ride to Oak Bridge'
 const duration=readDurationMs(text)
 assert.equal(feed.step('guide:start',text,1000),text)
 // Simulated pause jump of 15s advances at most 250ms so reading time is preserved.
 assert.equal(feed.step('guide:start',text,16000),text)
 // Step at 100ms intervals up to just before expiry: still visible.
 let t=16000
 for(let elapsed=250;elapsed<duration-150;elapsed+=100){
  t+=100
  assert.equal(feed.step('guide:start',text,t),text)
 }
 // Finish remaining ms -> cleanly disappears even though situation key stayed active.
 t+=300
 assert.equal(feed.step('guide:start',text,t),'')
 assert.equal(feed.step('guide:start',text,t+100),'')

 // Entering a new situation triggers cleanly again, then clears.
 assert.equal(feed.step('exhausted','Ease sprint to recover',t+200),'Ease sprint to recover')
 t+=200
 // Leaving exhausted resets trigger so returning to exhausted later announces again.
 assert.equal(feed.step('','',t+100),'')
 assert.equal(feed.step('exhausted','Ease sprint to recover',t+200),'Ease sprint to recover')

 // Sticky cues stay active until released.
 assert.equal(feed.step('cue:jump','Jump now',t+300,true),'Jump now')
 for(let i=0;i<30;i++){t+=200;assert.equal(feed.step('cue:jump','Jump now',t,true),'Jump now')}
 assert.equal(feed.step('','',t+100),'')
})
