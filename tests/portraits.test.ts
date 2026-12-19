import test from 'node:test'
import assert from 'node:assert/strict'
import {portrait,SPEAKER_NAMES} from '../src/ui/portraits.ts'
import type {SenderId} from '../src/progress/postbox.ts'

test('all 8 character portraits render clean bounded SVG without script tags',()=>{
 const ids=Object.keys(SPEAKER_NAMES) as SenderId[]
 assert.equal(ids.length,8)
 for(const id of ids){
  for(const mood of ['warm','focused','tired'] as const){
   const svg=portrait(id,mood,64)
   assert.ok(svg.startsWith('<svg '))
   assert.ok(svg.endsWith('</svg>'))
   assert.ok(!/<script/i.test(svg))
   assert.ok(Buffer.byteLength(svg)<4096,id+' exceeded 4 KB')
  }
 }
})
