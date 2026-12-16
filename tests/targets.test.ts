import test from 'node:test'
import assert from 'node:assert/strict'
import {comparison,medal,nextCourses} from '../src/progress/performance.ts'
import {fresh} from '../src/progress/profile.ts'
import {ribbonNews,stamp} from '../src/progress/journal.ts'

test('offer the short first circuit, keep the other race and skip completed courses',()=>{
 assert.deepEqual(nextCourses([5900,0,0]),[2,1])
 assert.deepEqual(nextCourses([5900,0,7120]),[1])
 assert.deepEqual(nextCourses([5900,11030,7120]),[])
})
test('give the rider accurate fractional gaps on the same thresholds used for medals',()=>{
 for(const [i,[gold,silver]] of [[101,104],[186,191],[117,121]].entries()){
  assert.equal(medal(i,gold*60),'Gold')
  assert.equal(medal(i,silver*60),'Silver')
  assert.equal(comparison(i,gold*60+30,0),'0.50 s to gold')
  assert.equal(comparison(i,silver*60+1,0),'0.02 s to silver')
  assert.equal(comparison(i,gold*60-30,gold*60),'0.50 s faster')
  assert.equal(comparison(i,gold*60-30,gold*60-31),'0.02 s off your best')
 }
})
test('ribbon stays permanent without telling a Heartwood rider their rank increased',()=>{
 const p=fresh()
 p.bonds[0]=Array.from({length:14},(_,i)=>i)
 const old=structuredClone(p)
 stamp(p,20000)
 assert.equal(ribbonNews(old,p),'Poppy ribbon')
})
