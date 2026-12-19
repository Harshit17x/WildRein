import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,valid} from '../src/progress/profile.ts'
import {buyAtelier,ownsItem,totalAtelierCost,unequipAtelier,validAtelier} from '../src/progress/atelier.ts'

test('atelier provides substantial gold sink and keeps legacy saves valid',()=>{
 const p=fresh()
 assert.equal(validAtelier(p),true)
 assert.equal(valid(p),true)
 assert.ok(totalAtelierCost>=2000)
})

test('buying and equipping never double charges and malformed bitmasks fail closed',()=>{
 const p=fresh()
 p.gold=500
 assert.equal(buyAtelier(p,99).ok,false)
 const first=buyAtelier(p,0)
 assert.equal(first.ok,true)
 assert.equal(first.purchased,true)
 assert.equal(p.gold,380)
 assert.equal(ownsItem(p,0),true)
 const repeat=buyAtelier(p,0)
 assert.equal(repeat.ok,true)
 assert.equal(repeat.purchased,false)
 assert.equal(p.gold,380)
 unequipAtelier(p,'bridle')
 assert.equal(p.atelier!.bridle,0)
 p.atelier!.mask=1<<20
 assert.equal(validAtelier(p),false)
})
