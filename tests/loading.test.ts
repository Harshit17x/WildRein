import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Batch} from '../src/view/geometry.ts'
import {terrain,terrainRow,B,F,M,halfDeck} from '../src/world/surface.ts'

test('terrain rows match individual physics samples on slopes, deck edges and outlying terrain',()=>{
 for(const s of [-360,-64,0,B-halfDeck,B,B+halfDeck,F,M,335,698,...Array.from({length:514},(_,i)=>i-64.3)]){
  const row=terrainRow(s)
  for(let x=-131;x<123;x+=1.37)assert.equal(row(x),terrain(x,-s))
 }
})

test('mixed batches preserve authored colors, triangle order, rotated children and reset between uses',()=>{
 const batch=new Batch(),child=new Batch(),scene=new T.Scene()
 batch.box(0,0,0,1,1,1,0xff0000)
 const cap=new T.PlaneGeometry(.5,.25)
 child.add(cap,0x00ff00,1,0,0)
 batch.append(child,Math.PI/2)
 batch.beam([0,0,0],[0,2,0],.06,0x0000ff)
 const merged=batch.finish(scene).geometry
 assert.ok(merged.index!.array instanceof Uint16Array)
 const flat=merged.toNonIndexed(),{position:p,color:c}=flat.attributes
 assert.equal(c.count,36+6+84)
 for(let i=0;i<c.count;i++)assert.deepEqual([c.getX(i),c.getY(i),c.getZ(i)],i<36?[1,0,0]:i<42?[0,1,0]:[0,0,1])
 assert.ok(Math.abs(p.getY(36)-.75)<1e-6)
 batch.box(1,2,3,4,5,6,0xffffff)
 assert.equal(batch.finish(scene).geometry.index?.count,36)
})
test('large batches can address vertices above the 16-bit restart index',()=>{
 const b=new Batch()
 for(let i=0;i<2800;i++)b.box(i,0,0,1,1,1,0xffffff)
 const g=b.finish(new T.Scene()).geometry
 assert.ok(g.index!.array instanceof Uint32Array)
 assert.equal(g.index!.count,2800*36)
 assert.equal(g.attributes.position.count,2800*24)
 assert.ok(g.index!.array.at(-1)!>65535)
})
