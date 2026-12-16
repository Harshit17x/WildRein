import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Batch} from '../src/view/geometry.ts'
import {impactSamples} from '../src/audio/synth.ts'
import {makeAir} from '../src/audio/air.ts'

test('shared box and tapered beam templates preserve authored winding, normal and position',()=>{
 const batch=new Batch(),scene=new T.Scene()
 batch.box(4,-1,8,2,3,.5,0xfee6bb,.23,.51,.32)
 const start=new T.Vector3(-3,2,7),end=new T.Vector3(.2,5,6)
 batch.beam(start.toArray(),end.toArray(),.21,0xff7733,.04)
 const gold=[
  new T.BoxGeometry(2,3,.5).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(.23,.51,.32,'YXZ'))).translate(4,-1,8),
  new T.CylinderGeometry(.04,.21,start.distanceTo(end),7)
   .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),end.clone().sub(start).normalize()))
   .translate(...start.clone().lerp(end,.5).toArray())
 ].map(g=>g.toNonIndexed())
 const indexed=batch.finish(scene).geometry
 assert.ok(indexed.index&&indexed.index.count>indexed.attributes.position.count)
 const merged=indexed.toNonIndexed()
 for(const k of ['position','normal']){
  const expected=gold.flatMap(g=>Array.from(g.attributes[k].array))
  const actual=merged.attributes[k].array
  assert.equal(actual.length,expected.length)
  expected.forEach((n,i)=>assert.ok(Math.abs(n-actual[i])<.00001))
 }
})
test('first 14 audio jobs cover every bank and noise beds stay independent',()=>{
 const first=Array.from(impactSamples(16000)).slice(0,14)
 assert.equal(new Set(first.map(x=>x.name)).size,14)
 assert.ok(first.every(x=>x.take===0))
 const air=makeAir(16000)
 assert.equal(air.length,4)
 assert.ok(air.every(a=>a.length===48000&&a.every(Number.isFinite)))
 assert.notEqual(air[0][120],air[2][120])
})
