import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Scene,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {horse} from '../src/ride/horse.ts'
import {world} from '../src/world/surface.ts'
import {mount} from '../src/view/horse.ts'

test('accelerating around the mill seats either leading forefoot within two frames of the gallop beat',async()=>{
 const raw=gunzipSync(readFileSync('public/packs/mustang/sienna.glb.gz'))
 const asset=await new GLTFLoader().parseAsync(Uint8Array.from(raw).buffer,'')
 const point=new Vector3()
 for(const lead of [-1,1]){
  const mare=mount(new Scene(),asset,false)
  const h=horse(48.49,-291.76,Math.PI)
  h.turn=lead*.31;h.lead=lead
  for(let frame=-2;frame<=2;frame++){
   h.gait=frame<0?'canter':'gallop'
   h.speed=10.17+frame*.055
   h.cycle=.545+frame*.035
   h.z+=h.speed/60
   h.y=world.sampleSupport(h.x,h.z).height
   mare.draw(h,1+frame/60)
  }
  mare.motion.b[lead<0?'LFSole':'RFSole'].getWorldPosition(point)
  const gap=point.y-world.sampleSupport(point.x,point.z).height
  assert.ok(Math.abs(gap)<.0015,'Sole clearance at 33 ms was '+gap+' m')
 }
})
