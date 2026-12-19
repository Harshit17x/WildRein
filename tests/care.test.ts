import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,valid} from '../src/progress/profile.ts'
import {addMud,brushHorse,feedApple,grantApple,horseMood,patLine,validCare} from '../src/progress/care.ts'

test('legacy saves without care stay valid and malformed care fails closed',()=>{
 const p=fresh()
 assert.equal(validCare(p),true)
 assert.equal(valid(p),true)
 p.care={apples:99,mud:0,brushDay:-1,feedDay:-1,pats:0}
 assert.equal(validCare(p),false)
 p.care={apples:2,mud:-5,brushDay:-1,feedDay:-1,pats:0}
 assert.equal(validCare(p),false)
})

test('apple rewards cap cleanly and mud brushing restores bond warmth',()=>{
 const p=fresh()
 assert.equal(grantApple(p,5),5)
 assert.equal(grantApple(p,50),13)
 assert.equal(p.care!.apples,20)
 addMud(p,65)
 assert.match(horseMood(p,10),/Mud-splashed/)
 const bMsg=brushHorse(p,10)
 assert.equal(p.care!.mud,0)
 assert.match(bMsg,/shines/)
 assert.ok(p.bonds[0].length>=1)
 const fRes=feedApple(p,10)
 assert.equal(fRes.ok,true)
 assert.equal(p.care!.apples,19)
 assert.match(horseMood(p,10),/Glowing/)
})

test('feeding fails gracefully at zero apples and pat lines match horse personality',()=>{
 const p=fresh()
 p.care={apples:0,mud:0,brushDay:-1,feedDay:-1,pats:0}
 assert.equal(feedApple(p,1).ok,false)
 assert.match(patLine(0,'Sienna',true),/Sienna.*\+3% calm/)
 assert.match(patLine(2,'Flint',false),/Flint.*snorts/)
})
