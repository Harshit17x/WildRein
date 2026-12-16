import test from 'node:test'
import assert from 'node:assert/strict'
import {
 BANK_IDS,brushBankFor,distanceCutoff,panRelativeToCamera,
 refuseBankFor,renderImpactSamples,surfaceForZone
} from '../src/audio/synth.ts'
import {randomSource} from '../src/view/geometry.ts'

test('all fourteen procedural SFX banks synthesize bounded click-free non-silent waveforms',()=>{
 const rand=randomSource(1337)
 for(const bank of BANK_IDS){
  for(const rate of [.93,1.0,1.07]){
   const pcm=renderImpactSamples(bank,rate,48000,rand)
   assert.ok(pcm.length>=256,bank+' too short')
   let peak=0,energy=0
   for(let i=0;i<pcm.length;i++){
    const v=pcm[i]
    assert.ok(Number.isFinite(v),bank+' emitted non-finite sample')
    const a=Math.abs(v)
    if(a>peak)peak=a
    energy+=v*v
   }
   assert.ok(peak<=0.93,bank+' exceeded peak headroom: '+peak)
   assert.ok(energy>0.01,bank+' nearly silent')
   assert.ok(Math.abs(pcm[0])<0.02,bank+' start click: '+pcm[0])
   assert.ok(Math.abs(pcm[pcm.length-1])<0.02,bank+' end click: '+pcm[pcm.length-1])
  }
 }
})

test('brush and refusal obstacle labels map to accurate Foley materials',()=>{
 for(const cloth of ['canvas','Linen line','Abbey colours','Dyed linen','Chalk awning','Mill sash','Willow line','Kiln canopy','Wash line','Mill colours']){
  assert.equal(brushBankFor(cloth),'canvas',cloth)
 }
 for(const rail of ['Harvest rail','Last rail','High rail','Flood rail','Village fence','Split rail']){
  assert.equal(brushBankFor(rail),'timber',rail)
 }
 for(const rocky of ['Stone bank','Gorse bank']){
  assert.equal(brushBankFor(rocky),'stone',rocky)
 }
 for(const foliage of ['oak','Chalk hedge','Coppice','Orchard bough','Apple bough','Straw stack']){
  assert.equal(brushBankFor(foliage),'leaves',foliage)
 }
 assert.equal(refuseBankFor('wall'),'timber')
 assert.equal(refuseBankFor('jump'),'timber')
 assert.equal(refuseBankFor('trunk'),'wood')
 assert.equal(refuseBankFor('bank'),'stone')
 assert.equal(refuseBankFor('other'),'thump')
})

test('zone surface upgrades Bellwater stone plazas while keeping bridges wooden and valley earthen',()=>{
 assert.equal(surfaceForZone('dirt',0,-101,true),'stone')
 assert.equal(surfaceForZone('dirt',0,5,true),'stone')
 assert.equal(surfaceForZone('wood',0,-40,true),'wood')
 assert.equal(surfaceForZone('dirt',0,5,false),'dirt')
 assert.equal(surfaceForZone('grass',20,-30,false),'grass')
})

test('camera-relative spatial pan and distance absorption behave smoothly',()=>{
 assert.ok(panRelativeToCamera(10,0,0)>0.9)
 assert.ok(panRelativeToCamera(-10,0,0)< -0.9)
 assert.ok(Math.abs(panRelativeToCamera(10,0,Math.PI/2))<1e-6)
 assert.ok(panRelativeToCamera(0,10,Math.PI/2)>0.9)
 const nearCut=distanceCutoff(1,26),midCut=distanceCutoff(12,26),farCut=distanceCutoff(26,26)
 assert.ok(nearCut>midCut&&midCut>farCut&&farCut>=950)
})
