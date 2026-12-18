import type {RideState} from '../ride/horse.ts'
import {B,clamp,deckW,ease,halfDeck,millX,millZ,trees} from '../world/surface.ts'
import {survey} from '../world/land.ts'
import {island,sites} from '../discovery/sites.ts'
import {panRelativeToCamera,type BankId} from './synth.ts'

export interface AmbientContext {
 cameraMode?:number
 listenerYaw?:number
}

type Trigger=(id:BankId,level:number,pan:number,delay?:number,rate?:number,cutoff?:number)=>void

// Manages continuous wind, stream, breath, landmark acoustics, and sparse nature micro-events.
export class AmbientEngine {
 private wind!:GainNode
 private windLow!:BiquadFilterNode
 private windPan!:StereoPannerNode
 private river!:GainNode
 private riverLow!:BiquadFilterNode
 private riverPan!:StereoPannerNode
 private breath!:GainNode
 private breathLow!:BiquadFilterNode
 private rumble!:GainNode
 private archHum!:GainNode

 private nextSail=0
 private nextBird=0
 private nextCricket=0
 private nextFordWave=0
 private sailStep=0
 private wasFordActive=false
 private wasFordDone=false
 private rand:()=>number

 constructor(ac:AudioContext,ambienceBus:GainNode,bellsBus:GainNode,rand:()=>number,noise:Float32Array[]){
  this.rand=rand
  const mkLoop=(freq:number,high:number,target:AudioNode,index:number)=>{
   const samples=noise[index]
   const buf=ac.createBuffer(1,samples.length,ac.sampleRate)
   buf.getChannelData(0).set(samples)
   const src=ac.createBufferSource(),low=ac.createBiquadFilter(),cut=ac.createBiquadFilter()
   const amp=ac.createGain(),pan=ac.createStereoPanner()
   src.buffer=buf;src.loop=true
   low.type='lowpass';low.frequency.value=freq
   cut.type='highpass';cut.frequency.value=high
   amp.gain.value=0
   src.connect(low).connect(cut).connect(amp).connect(pan).connect(target)
   src.start()
   return {amp,low,pan}
  }
  const w=mkLoop(600,85,ambienceBus,0)
  this.wind=w.amp;this.windLow=w.low;this.windPan=w.pan
  const r=mkLoop(3200,520,ambienceBus,1)
  this.river=r.amp;this.riverLow=r.low;this.riverPan=r.pan
  const b=mkLoop(1650,420,ambienceBus,2)
  this.breath=b.amp;this.breathLow=b.low
  const gr=mkLoop(135,34,ambienceBus,3)
  this.rumble=gr.amp

  // Faint wind-in-arch bronze resonance when near Bell Arch (no fixed musical loop).
  const hum=ac.createOscillator(),humGain=ac.createGain()
  hum.type='sine';hum.frequency.value=246.94
  humGain.gain.value=0
  hum.connect(humGain).connect(bellsBus)
  hum.start()
  this.archHum=humGain
 }

 private chirp(ac:AudioContext,bus:GainNode,pan:number){
  const notes=2+Math.floor(this.rand()*2)
  const base=2550+this.rand()*1450
  const t0=ac.currentTime
  const panner=ac.createStereoPanner();panner.pan.value=pan;panner.connect(bus)
  for(let i=0;i<notes;i++){
   const osc=ac.createOscillator(),g=ac.createGain(),t=t0+i*.078
   const f=base*(1+(i%2?.14:-.08))
   osc.frequency.setValueAtTime(f,t)
   osc.frequency.exponentialRampToValueAtTime(f*(this.rand()>.4?1.24:.84),t+.042)
   g.gain.setValueAtTime(0,t)
   g.gain.linearRampToValueAtTime(.014+this.rand()*.01,t+.009)
   g.gain.exponentialRampToValueAtTime(.00008,t+.048)
   osc.connect(g).connect(panner)
   osc.start(t);osc.stop(t+.054)
  }
 }

 private owl(ac:AudioContext,bus:GainNode,pan:number){
  const p=ac.createStereoPanner();p.pan.value=pan;p.connect(bus)
  const base=373+this.rand()*28
  for(const [delay,length,pitch] of [[0,.31,1],[.44,.14,1.07],[.68,.67,.91]]){
   const osc=ac.createOscillator(),g=ac.createGain(),start=ac.currentTime+delay
   osc.frequency.setValueAtTime(base*pitch*.92,start)
   osc.frequency.linearRampToValueAtTime(base*pitch,start+.065)
   osc.frequency.linearRampToValueAtTime(base*pitch*.87,start+length)
   g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(.032,start+.054)
   g.gain.exponentialRampToValueAtTime(.0001,start+length)
   osc.connect(g).connect(p);osc.start(start);osc.stop(start+length)
  }
 }
 private cricket(ac:AudioContext,bus:GainNode,pan:number){
  const t0=ac.currentTime,pulses=3+Math.floor(this.rand()*2)
  const panner=ac.createStereoPanner();panner.pan.value=pan;panner.connect(bus)
  const f=3950+this.rand()*520
  for(let i=0;i<pulses;i++){
   const osc=ac.createOscillator(),g=ac.createGain(),t=t0+i*.046
   osc.frequency.value=f
   g.gain.setValueAtTime(0,t)
   g.gain.linearRampToValueAtTime(.0075,t+.005)
   g.gain.exponentialRampToValueAtTime(.00008,t+.032)
   osc.connect(g).connect(panner)
   osc.start(t);osc.stop(t+.036)
  }
 }

 stable(ac:AudioContext,play:Trigger){
  const t=ac.currentTime
  this.wind.gain.setTargetAtTime(.012+.005*Math.sin(t*.63),t,.19)
  this.windLow.frequency.setTargetAtTime(420,t,.2)
  this.windPan.pan.setTargetAtTime(0,t,.2)
  this.river.gain.setTargetAtTime(0,t,.13)
  this.rumble.gain.setTargetAtTime(0,t,.12)
  this.archHum.gain.setTargetAtTime(0,t,.15)
  this.breath.gain.setTargetAtTime(.008+.044*Math.max(0,Math.sin(t*2.1))**2,t,.1)
  this.breathLow.frequency.setTargetAtTime(1450,t,.15)
  if(t>this.nextSail){
   this.nextSail=t+4.8+this.rand()*2.4
   play('leaves',.06,-.35)
   play('wood',.038,.14,.18)
   play('creak',.068,.26,.34)
  }
 }

 fordProgress(ac:AudioContext,raised:number,active:boolean,play:Trigger){
  const t=ac.currentTime
  const rising=active&&raised>0&&raised<120
  this.rumble.gain.setTargetAtTime(rising?.12+.08*Math.sin(t*6):0,t,.09)
  if(rising&&t>this.nextFordWave){
   this.nextFordWave=t+.32+this.rand()*.16
   play('water',.24+this.rand()*.1,(this.rand()-.5)*.9,0,.85+this.rand()*.2)
   if(this.rand()>.45)play('stone',.16,(this.rand()-.5)*.6,.06,.75)
  }
  if(active&&!this.wasFordActive)play('thump',.36,0,0,.78)
  if(rising&&raised>=118&&!this.wasFordDone){
   this.wasFordDone=true
   play('stone',.38,-.2,.04,.82);play('stone',.34,.2,.11,.9)
  }
  if(!active)this.wasFordDone=false
  this.wasFordActive=active
 }

 silence(ac:AudioContext){
  const t=ac.currentTime
  this.wind.gain.setTargetAtTime(0,t,.03)
  this.river.gain.setTargetAtTime(0,t,.03)
  this.breath.gain.setTargetAtTime(0,t,.03)
  this.rumble.gain.setTargetAtTime(0,t,.03)
  this.archHum.gain.setTargetAtTime(0,t,.03)
 }

 update(ac:AudioContext,ambienceBus:GainNode,h:RideState,ctx:AmbientContext,play:Trigger){
  const t=ac.currentTime,absSpeed=Math.abs(h.speed),v=clamp(absSpeed/18,0,1)
  const listener=h.yaw+(ctx.listenerYaw??0),chase=ctx.cameraMode===2
  const listenMute=1-Math.abs(h.listen)*.67
  const air=h.grounded?0:clamp(Math.abs(h.vy)/6,0,1)
  const storm=h.jungle&&'storm' in h.jungle&&typeof h.jungle.storm==='number'?h.jungle.storm:0
  const windGain=(.036+.24*storm+.31*v*v+.01*Math.sin(t)+.08*air*v)*(1-h.duck*.48)*listenMute*(chase?.9:.96)
  const windCutoff=clamp((420+710*storm+1380*v*v+420*air-h.duck*320)*(chase?.9:1),260,3200)
  this.wind.gain.setTargetAtTime(windGain,t,.13)
  this.windLow.frequency.setTargetAtTime(windCutoff,t,.14)
  this.windPan.pan.setTargetAtTime(clamp(-h.turn*.25+(ctx.listenerYaw??0)*.14,-.45,.45),t,.16)

  // River / lake / wet-cut spatial audio.
  let riverGain=0,riverPan=0,riverCut=3200
  if(h.jungle&&'sea' in h.jungle&&typeof h.jungle.sea==='number'){
   const wash=.5+.5*Math.sin(t*.89+Math.sin(t*.53))
   const shore=ease(1-Math.max(0,h.y-h.jungle.sea)/21)
   riverGain=.05+shore*(.13+.16*wash)
   riverCut=1000+wash*2100
   riverPan=.51*panRelativeToCamera(1,Math.sin(t*.22),listener)
  }else if(h.jungle&&'cistern' in h.jungle){
   riverGain=.29+.08*Math.sin(t*1.6)
   riverPan=.49*Math.sin(h.z*.026+t*.46)
   riverCut=1750+580*Math.cos(t*.73)
  }else if(h.jungle&&'storm' in h.jungle){
   riverGain=.17*ease(1-Math.min(Math.hypot(h.x-27,h.z+88),Math.hypot(h.x+141,h.z+380),Math.hypot(h.x-82,h.z+845),Math.hypot(h.x+38,h.z+1156))/55)
   if(t>this.nextBird&&storm<.3){this.nextBird=t+7+this.rand()*6;this.chirp(ac,ambienceBus,(this.rand()-.5)*1.4)}
  }else if(h.jungle&&'hollow' in h.jungle){
   if(t>this.nextBird){
    this.nextBird=t+8+this.rand()*9;this.owl(ac,ambienceBus,(this.rand()-.5)*1.6)
   }
   if(t>this.nextCricket){
    this.nextCricket=t+2+this.rand()*3.2
    play('leaves',.16,this.rand()-.5,0,.6);this.cricket(ac,ambienceBus,(this.rand()-.5)*1.5)
   }
   riverGain=.15*ease(1-Math.abs(h.z+520)/95)
   riverPan=panRelativeToCamera(-h.x,-520-h.z,listener)*.65
   riverCut=1300
  }else if(h.jungle){
   const prox=h.jungle.waterfall?.(h)
   if(prox){
    riverGain=.34*ease(1-Math.hypot(prox.x,prox.z)/76)
    riverPan=panRelativeToCamera(prox.x,prox.z,listener)*.79
   }
   if(t>this.nextBird){this.nextBird=t+1.3+this.rand()*3;this.chirp(ac,ambienceBus,(this.rand()-.5)*1.6)}
   if(t>this.nextCricket){this.nextCricket=t+.65+this.rand()*1.26;this.cricket(ac,ambienceBus,(this.rand()-.5)*1.6)}
  }else if(h.river){
   const shore=clamp(1-Math.max(0,h.z)/55,0,1),crossing=h.z<0&&h.z>island.z
   riverGain=(.22*shore+(crossing?.09:0))*(.9+.12*Math.sin(t*.65))
   riverCut=crossing?3800:2600
   riverPan=clamp(-h.x*.012,-.5,.5)
  }else if(h.racing){
   if(h.surface==='water'){riverGain=.22;riverCut=4200}
  }else{
   const prox=clamp(1-Math.abs(h.z+B)/44,0,1),onBridge=Math.abs(h.z+B)<=halfDeck+2&&Math.abs(h.x)<=deckW+1
   riverGain=.16*prox*(onBridge?1.25:1)
   riverPan=panRelativeToCamera(-h.x,-B-h.z,listener)*.6
   riverCut=onBridge?3900:2200+1400*prox
  }
  this.river.gain.setTargetAtTime(riverGain*listenMute,t,.16)
  this.riverPan.pan.setTargetAtTime(riverPan,t,.16)
  this.riverLow.frequency.setTargetAtTime(riverCut,t,.16)

  // Living breath physiology: gallop phase lock, fatigue panting, duck muffle.
  const exhale=Math.max(0,Math.sin(h.cycle*Math.PI*2-.5))**2
  const tire=(100-h.stamina)*(h.exhausted?.00062:.00038)
  const breathVol=(.011*(1+Math.sin(t*2.1))+.17*v*exhale+tire)*(chase?.74:1)*(1-h.duck*.22)
  this.breath.gain.setTargetAtTime(breathVol,t,.05)
  this.breathLow.frequency.setTargetAtTime(h.exhausted?2250:1550-h.duck*350,t,.09)

  if(!h.jungle&&!h.river&&!h.racing&&h.grounded){
   // Red Sail Mill rhythmic timber sails & axle creak nearby.
   const mx=millX-h.x,mz=millZ-h.z,md=Math.hypot(mx,mz)
   if(md<46&&t>this.nextSail){
    this.nextSail=t+1.85
    const gain=.28*ease(1-md/46),pan=panRelativeToCamera(mx,mz,listener)
    play('whoosh',gain,pan,0,.62,2200)
    if(++this.sailStep%2===0)play('creak',gain*.38,pan,.16,.72,1800)
   }
   // Daylight emerald grove birdsong at calm paces.
   if(absSpeed<7.5&&t>this.nextBird){
    this.nextBird=t+2.6+this.rand()*3.8
    const nearTree=trees.find(([tx,tz])=>Math.hypot(tx-h.x,tz-h.z)<30)
    if(nearTree)this.chirp(ac,ambienceBus,panRelativeToCamera(nearTree[0]-h.x,nearTree[1]-h.z,listener))
   }
  }
  // Bellwater twilight crickets + subtle Bell Arch bronze air resonance.
  if(h.river){
   if(t>this.nextCricket){
    this.nextCricket=t+.95+this.rand()*1.45
    this.cricket(ac,ambienceBus,(this.rand()-.5)*1.5)
   }
   const arch=sites.at(-1)!
   const ad=Math.hypot(arch.x-h.x,arch.z-h.z)
   this.archHum.gain.setTargetAtTime(ad<28?.014*ease(1-ad/28)*(.7+.3*Math.sin(t*1.6)):0,t,.18)
  }else{
   this.rumble.gain.setTargetAtTime(0,t,.08)
   const ad=Math.hypot(survey.arch.x-h.x,-survey.arch.s-h.z)
   this.archHum.gain.setTargetAtTime(ad<24&&!h.jungle&&!h.racing?.008*ease(1-ad/24):0,t,.18)
  }
 }
}
