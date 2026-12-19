import type {WrenVoice} from '../jungle/wren.ts'
import whinny from './Wiehern.ogg?inline'
import type {RideEvent,RideState} from '../ride/horse.ts'
import {clamp} from '../world/surface.ts'
import {randomSource} from '../view/geometry.ts'
import {
 impactSamples,type Impact,type BankId,brushBankFor,distanceCutoff,
 panRelativeToCamera,refuseBankFor,surfaceForZone
} from './synth.ts'
import {makeAir} from './air.ts'
import ImpactWorker from './impact.worker.ts?worker&inline'
import {AmbientEngine} from './world.ts'
import {FoleyCues} from './foley.ts'
import {MusicEngine,type TrackId} from './music.ts'

// Complete Web Audio synthesizer & spatial Foley mixer (zero BGM, zero network fetches).
export class RideSound {
 private context?:AudioContext
 private callBuffer?:Promise<AudioBuffer|undefined>
 private voice?:AudioBufferSourceNode
 private voiceId=0

 prepareCall(){
  const ac=this.context
  if(!ac||this.callBuffer)return
  const bytes=Uint8Array.from(atob(whinny.split(',')[1]),c=>c.charCodeAt(0))
  this.callBuffer=ac.decodeAudioData(bytes.buffer).catch(()=>undefined)
 }

 stopCall(){
  this.voiceId++
  this.voice?.stop()
  this.voice=undefined
 }

 async neigh(breed:number){
  this.stopCall()
  const ac=this.context,id=this.voiceId
  if(!ac||this.paused||this.muted||this.portalMuted)return
  this.music?.duck(-7,1600)
  this.play('creak',.26,-.08,0,.95)
  this.play('tack',.22,.12,.03,1.06)
  this.prepareCall()
  const buffer=await this.callBuffer
  if(!buffer||this.voiceId!==id)return
  const source=ac.createBufferSource(),level=ac.createGain(),t=ac.currentTime
  source.buffer=buffer
  source.playbackRate.value=[1,1.04,.945,.975][breed]??1
  level.gain.setValueAtTime(0,t)
  level.gain.linearRampToValueAtTime(1.55,t+.055)
  level.gain.setValueAtTime(1.55,t+1.48)
  level.gain.linearRampToValueAtTime(0,t+1.79)
  source.connect(level).connect(this.layers.hooves)
  this.voice=source
  source.onended=()=>{if(this.voice===source)this.voice=undefined}
  source.start(t);source.stop(t+1.8)
  this.played++
 }

 courier(kind:WrenVoice,h:RideState,b:Pick<RideState,'x'|'z'>,listenerYaw:number){
  if(!this.ready())return
  const dx=b.x-h.x,dz=b.z-h.z
  const pan=panRelativeToCamera(dx,dz,h.yaw+listenerYaw)
  const amp=1/(1+.032*Math.hypot(dx,dz))
  if(kind==='boots'){
   this.play('thump',.64*amp,pan,0,1.36)
   this.play('creak',.32*amp,pan,.045,1.32)
   return
  }
  if(kind==='rustle'){
   this.play('canvas',.45*amp,pan,0,.74)
   this.play('snort',.62*amp,pan,.15,.88)
   return
  }
  if(kind==='answer'){
   this.prepareCall()
   const id=this.voiceId,ac=this.context!
   void this.callBuffer?.then(buffer=>{
    if(id!==this.voiceId||!this.ready())return
    if(!buffer){this.play('snort',.48*amp,pan);return}
    const src=ac.createBufferSource(),level=ac.createGain(),stereo=ac.createStereoPanner(),now=ac.currentTime
    stereo.pan.value=pan;src.buffer=buffer;src.playbackRate.value=1.13
    level.gain.setValueAtTime(0,now)
    level.gain.linearRampToValueAtTime(.84*amp,now+.045)
    level.gain.setValueAtTime(.84*amp,now+.7)
    level.gain.linearRampToValueAtTime(0,now+1.28)
    src.connect(level).connect(stereo).connect(this.layers.hooves)
    this.voice?.stop();this.voice=src
    src.onended=()=>{if(this.voice===src)this.voice=undefined}
    src.start(now);src.stop(now+1.3)
   })
   return
  }
  if(kind==='home')this.chime(pan,true,.86)
  if(kind!=='brass')this.play('snort',.42*amp,pan,0,.72)
  this.play('tack',.57*amp,pan,.04,1.15)
  this.play('tack',.37*amp,pan,.238,.95)
 }

 private master!:GainNode
 private limiter!:DynamicsCompressorNode
 private worldGate!:GainNode
 private bellGate!:GainNode
 private layers={} as Record<'ambience'|'hooves'|'bells',GainNode>
 private volumes={ambience:100,hooves:100,bells:100,music:75}
 private music?:MusicEngine
 private wantTrack:TrackId='valley'
 private wantBarn=false

 mix({ambience,hooves,bells,music}:{ambience:number,hooves:number,bells:number,music?:number}){
  this.volumes={ambience,hooves,bells,music:music??this.volumes.music}
  if(this.context)for(const name of ['ambience','hooves','bells'] as const)
   this.layers[name].gain.setTargetAtTime(this.volumes[name]/100,this.context.currentTime,.012)
  this.music?.setVolume(this.volumes.music)
 }

 setTrack(id:TrackId){
  this.wantTrack=id
  this.music?.setTrack(id,false)
 }

 setBarn(inBarn:boolean){
  this.wantBarn=inBarn
  this.music?.setBarn(inBarn)
 }

 duckMusic(db=-8,holdMs=1400){
  this.music?.duck(db,holdMs)
 }

 playReunion(){
  this.music?.playReunion()
 }

 private world?:AmbientEngine
 private foley?:FoleyCues
 private banks=new Map<BankId,AudioBuffer[]>()
 private random=randomSource(372)
 private portalMuted=false
 muted=false
 paused=false
 played=0
 private firstHoof?:AudioBuffer

 private wasDuck=false
 private wasSprint=false
 private wasExhausted=false
 private wasBalance=false
 private wasPush=false
 private nextSkid=0

 platformMute(value:boolean){
  this.portalMuted=value
  this.setMute(this.muted)
 }

 resetEdges(){
  this.wasDuck=this.wasSprint=this.wasExhausted=this.wasBalance=this.wasPush=false
  this.nextSkid=0
 }

 unlock(){
  if(this.muted||this.paused||!window.AudioContext)return
  if(this.context){if(this.context.state!=='running'&&this.context.state!=='closed')void this.context.resume().catch(()=>{});return}
  try{
   const ac=this.context=new AudioContext()
   this.master=ac.createGain()
   this.master.gain.value=this.portalMuted?0:.72
   this.limiter=ac.createDynamicsCompressor()
   this.limiter.threshold.value=-3
   this.limiter.knee.value=6
   this.limiter.ratio.value=12
   this.limiter.attack.value=.003
   this.limiter.release.value=.12
   this.master.connect(this.limiter).connect(ac.destination)

   this.worldGate=ac.createGain();this.worldGate.gain.value=1;this.worldGate.connect(this.master)
   this.bellGate=ac.createGain();this.bellGate.gain.value=1;this.bellGate.connect(this.master)
   for(const name of ['ambience','hooves','bells'] as const){
    const bus=this.layers[name]=ac.createGain()
    bus.gain.value=this.volumes[name]/100
    bus.connect(name==='bells'?this.bellGate:this.worldGate)
   }

   this.foley=new FoleyCues(ac,this.layers.hooves,this.layers.bells,this.play,this.random)
   this.music=new MusicEngine(ac,this.master,typeof import.meta!=='undefined'&&import.meta.env?.MODE==='basic')
   this.music.setVolume(this.volumes.music)
   this.music.setBarn(this.wantBarn)
   this.music.setState(this.muted||this.portalMuted,this.paused)
   this.music.setTrack(this.wantTrack,false)
   this.seedHoof(ac)
   requestAnimationFrame(()=>setTimeout(()=>this.impacts(ac),0))
  }catch{this.context=undefined;this.muted=true}
 }

 private seedHoof(ac:AudioContext){
  // Keep a soft attack ready from the first gesture even with a cold worker.
  const first=this.firstHoof=ac.createBuffer(1,1600,16000)
  const wave=first.getChannelData(0)
  for(let i=0;i<wave.length;i++){
   const t=i/16000
   wave[i]=.32*Math.sin(t*(1020-4200*t))*Math.exp(-65*t)*Math.min(1,i/18)
  }
 }
 private impacts(ac:AudioContext){
  const ambience=(air:Float32Array[])=>{
   this.world??=new AmbientEngine(ac,this.layers.ambience,this.layers.bells,this.random,air)
  }
  const add=({name,take,pcm}:Impact)=>{
   const variants=this.banks.get(name)??[]
   if(variants.length!==take)return
   const buffer=ac.createBuffer(1,pcm.length,ac.sampleRate)
   buffer.getChannelData(0).set(pcm)
   variants.push(buffer)
   this.banks.set(name,variants)
  }
  const fallback=()=>{
   if(!this.world)ambience(makeAir(ac.sampleRate))
   const samples=impactSamples(ac.sampleRate)
   function slice(){
    if(ac.state==='closed')return
    const next=samples.next()
    if(next.done)return
    add(next.value)
    setTimeout(slice,8)
   }
   setTimeout(slice,0)
  }
  try{
   const worker=new ImpactWorker()
   worker.onmessage=({data}:MessageEvent<Impact|Float32Array[]|null>)=>{
    if(data===null||ac.state==='closed')worker.terminate()
    else if(Array.isArray(data))ambience(data)
    else add(data)
   }
   worker.onerror=e=>{e.preventDefault();worker.terminate();fallback()}
   worker.postMessage(ac.sampleRate)
  }catch{fallback()}
 }

 setMute(mute:boolean,paused=this.paused,lingerBells=false){
  if(paused||mute||this.portalMuted)this.stopCall()
  this.muted=mute;this.paused=paused
  if(paused)this.resetEdges()
  const ac=this.context
  if(!ac)return
  const t=ac.currentTime,quiet=mute||this.portalMuted
  if(paused&&lingerBells&&!quiet){
   this.world?.silence(ac)
   this.worldGate.gain.setTargetAtTime(0,t,.025)
   this.music?.setState(false,true)
   this.bellGate.gain.setTargetAtTime(1,t,.01)
   this.master.gain.setTargetAtTime(.72,t,.012)
   return
  }
  const off=paused||quiet
  if(off)this.world?.silence(ac)
  this.music?.setState(quiet,paused)
  this.worldGate.gain.setTargetAtTime(off?0:1,t,.012)
  this.bellGate.gain.setTargetAtTime(off?0:1,t,.012)
  this.master.gain.setTargetAtTime(off?0:.72,t,.012)
 }

 private ready(allowLinger=false){
  const ac=this.context
  return !!ac&&!this.muted&&!this.portalMuted&&(!this.paused||allowLinger)&&ac.state==='running'
 }

 private play=(id:BankId,level:number,pan:number,delay=0,rateScale=1,cutoff=0)=>{
  const ac=this.context
  if(!ac||this.paused||this.muted||this.portalMuted||ac.state!=='running')return
  const bank=this.banks.get(id)??this.banks.get('dirt')
  const src=ac.createBufferSource(),amp=ac.createGain(),stereo=ac.createStereoPanner()
  src.buffer=bank?bank[Math.floor(this.random()*bank.length)]:this.firstHoof!
  src.playbackRate.value=(.96+.09*this.random())*rateScale
  amp.gain.value=level;stereo.pan.value=clamp(pan,-.98,.98)
  if(cutoff>0&&cutoff<13500){
   const lpf=ac.createBiquadFilter()
   lpf.type='lowpass';lpf.frequency.value=cutoff
   src.connect(lpf).connect(stereo).connect(amp).connect(this.layers.hooves)
  }else{
   src.connect(stereo).connect(amp).connect(this.layers.hooves)
  }
  src.start(ac.currentTime+delay)
  this.played++
 }

 chime(pan=-.73,answer=false,scale=1,motif=0){
  const ac=this.context
  if(!this.ready())return
  const stereo=ac!.createStereoPanner()
  stereo.pan.value=clamp(pan,-.95,.95);stereo.connect(this.layers.bells)
  const notes=motif===1?[[739.99,0],[659.26,.24],[493.88,.76]]:
   motif===2?[[392,0],[493.88,.42],[587.33,.65],[392,1.15]]:
   answer?[[493.88,0],[659.26,.59],[329.63,1.36]]:[[493.88,0],[659.26,.59]]
  for(const [pitch,delay] of notes){
   const t=ac!.currentTime+delay
   for(const [ratio,weight] of [[.5,.037],[1,.113],[1.503,.04],[2.01,.031],[2.73,.024],[4.21,.009]]){
    const tone=ac!.createOscillator(),a=ac!.createGain()
    tone.frequency.value=pitch*ratio*scale
    a.gain.setValueAtTime(0,t)
    a.gain.linearRampToValueAtTime(weight,t+.011)
    a.gain.exponentialRampToValueAtTime(.00008,t+3.1/Math.sqrt(ratio))
    tone.connect(a).connect(stereo);tone.start(t);tone.stop(t+4.6)
   }
   this.played++
  }
 }

 signal(duck:boolean){
  const ac=this.context
  if(!this.ready())return
  // Soft two-note bell/wood cue. Up for takeoff, down to tuck.
  for(const [index,hz] of (duck?[587,392]:[392,587]).entries()){
   const tone=ac!.createOscillator(),level=ac!.createGain(),t=ac!.currentTime+index*.082
   tone.type='sine';tone.frequency.value=hz
   level.gain.setValueAtTime(0,t);level.gain.linearRampToValueAtTime(.062,t+.009)
   level.gain.exponentialRampToValueAtTime(.0001,t+.27)
   tone.connect(level).connect(this.layers.bells)
   tone.start(t);tone.stop(t+.28)
  }
  this.played++
 }

 event(e:RideEvent,h?:RideState,listenerYaw=0){
  if(!this.ready())return
  const surf=h?surfaceForZone(e.surface,h.x,h.z,h.river):e.surface
  const damp=!!h?.wet&&surf!=='water'
  const speed=Math.abs(e.speed),paceRate=clamp(.94+speed*.006,.92,1.12)
  // Rotate lateral body stereo slightly into listener camera orientation.
  const camTurn=Math.cos(listenerYaw)

  if(e.type==='brush'){
   const bank=brushBankFor(e.foot)
   this.play(bank,.88,-.45*camTurn,0,1.02)
   this.play(bank,.78,.45*camTurn,.044,.95)
   if(bank==='canvas')this.play('creak',.28,.16,.02,1.15)
   else if(bank==='stone')this.play('thump',.48,0,.02,.92)
   else if(bank==='leaves')this.play('leaves',.42,.2,.12,.88)
   this.play('snort',.22,0,.06,1.08)
   return
  }
  if(e.type==='splash'){
   this.play('splashDeep',.92,-.42*camTurn,0,1.02)
   this.play('water',.78,.42*camTurn,.048,.96)
   this.play('water',.46,.16*camTurn,.13,1.14)
   this.play('snort',.26,0,.18,1.15)
   return
  }
  if(e.type==='gather'){
   this.play(surf,.52,-.14*camTurn,0,.92)
   this.play('creak',.32,.14*camTurn,.015,1.06)
   this.play('tack',.22,0,.02,1.08)
   this.play('snort',.26,0,.01,1.12)
   return
  }
  if(e.type==='takeoff'){
   this.play('thump',.72,0,0,.95)
   this.play('whoosh',.44,0,.01,1.14)
   this.play('tack',.28,-.12*camTurn,.02,1.12)
   this.play('creak',.34,.15*camTurn,.025,1.04)
   this.play(surf,.38,.1*camTurn,.022,.96)
   return
  }
  if(e.type==='land'){
   const leadSide=h?h.lead:-1
   this.play('thump',.88,0,0,.92)
   this.play(surf,.74,-leadSide*.16*camTurn,0,.98)
   this.play(surf,.54,leadSide*.16*camTurn,.055,1.03)
   this.play(surf,.46,-leadSide*.1*camTurn,.125,.90)
   this.play('snort',.38,0,.025,.88)
   this.play('creak',.36,.12*camTurn,.04,.94)
   this.play('tack',.28,-.1*camTurn,.06,1.02)
   return
  }
  if(e.type==='refuse'){
   const bank=refuseBankFor(e.foot)
   this.play('thump',.86,0,0,.86)
   this.play(bank,.74,-.16*camTurn,0,.96)
   this.play('tack',.44,.2*camTurn,.03,1.18)
   this.play('snort',.42,0,.045,1.2)
   return
  }
  if(e.type==='clear'){
   this.foley?.obstacleClear(e.foot==='oak'||e.foot==='canvas'||/line|awning|sash|canopy|wash|colour/i.test(e.foot))
   this.played++
   return
  }
  if(e.type==='perfect'){
   this.foley?.perfectCadence()
   this.played++
   return
  }
  if(e.type==='hoof'){
   const side=(e.foot.startsWith('L')?-1:1)*camTurn
   const vol=.36+speed*.016
   const fore=e.foot.slice(0,2).endsWith('F')
   const hind=e.foot.includes('LH')||e.foot.includes('RH')
   this.play(surf,vol*(fore?1:.92),side*.22,0,paceRate*(fore?1.03:.95))
   if(speed>3)this.play('thump',vol*(surf==='grass'?.12:fore?.32:.22),side*.12,.011,fore?1:.92)
   if(damp)this.play('water',vol*.28,side*.24,.012,1.15)
   if(e.foot.includes('+')){
    this.play(surf,vol*.66,-side*.25,.012,paceRate*(fore?.95:1.03))
    if(damp)this.play('water',vol*.22,-side*.24,.02,1.2)
   }
   // Trot/canter tack jingle & propulsion leather creak.
   if(hind&&speed>2.5)this.play('creak',.18+clamp(speed/24,0,.2),-side*.11,.02,.98)
   if(fore&&speed>=3.2&&speed<11)this.play('tack',.12+clamp(speed/40,0,.14),side*.08,.015,1.02)
  }
 }

 startTone(go:boolean){
  if(!this.ready())return
  this.foley?.startTone(go)
  this.played++
 }

 rival(h:RideState,b:RideState,e:RideEvent,listenerYaw=0){
  if(!this.ready())return
  const dx=b.x-h.x,dz=b.z-h.z,d=Math.hypot(dx,dz)
  if(d>26)return
  const pan=panRelativeToCamera(dx,dz,h.yaw+listenerYaw)
  const level=.36/(1+.068*d*d),cut=distanceCutoff(d,26)
  if(e.type==='land')this.play('thump',level*1.15,pan,0,.95,cut)
  else if(e.type==='takeoff')this.play('whoosh',level*.85,pan,0,1.05,cut)
  else if(e.type==='splash')this.play('splashDeep',level*1.1,pan,0,1,cut)
  else if(e.type==='brush')this.play(brushBankFor(e.foot),level,pan,0,1,cut)
  else if(e.type==='hoof')this.play(e.surface,level,pan,0,1,cut)
 }

 stable(){
  if(!this.ready())return
  this.world?.stable(this.context!,this.play)
 }

 ford(raised:number,active:boolean){
  if(!this.ready())return
  this.world?.fordProgress(this.context!,raised,active,this.play)
 }

 update(h:RideState,cameraMode=0,listenerYaw=0){
  if(!this.ready())return
  const ac=this.context!,t=ac.currentTime
  const duck=h.duck>.15,balance=h.balance>0,push=h.pushTicks>0
  if(duck&&!this.wasDuck)this.play('whoosh',.20,0,0,.86)
  if(h.sprinting&&!this.wasSprint){this.play('tack',.20,.1,0,1.1);this.play('whoosh',.26,0,.01,1.15)}
  if(h.exhausted&&!this.wasExhausted){this.play('snort',.42,0,0,.72);this.play('snort',.26,0,.21,.68)}
  if(balance&&!this.wasBalance){this.play('tack',.26,-.1,0,1.14);this.play('snort',.15,0,.03,.92)}
  if(push&&!this.wasPush){this.play('whoosh',.32,0,0,1.18);this.play('tack',.18,.1,.02,1.18)}
  if(h.braking>.45&&h.grounded&&Math.abs(h.speed)>4.5&&t>this.nextSkid){
   this.nextSkid=t+.115
   const surf=surfaceForZone(h.surface,h.x,h.z,h.river)
   this.play(surf,.26,-.14,0,.84);this.play('tack',.13,.12,.01,1.06)
  }
  this.wasDuck=duck;this.wasSprint=h.sprinting;this.wasExhausted=h.exhausted;this.wasBalance=balance;this.wasPush=push
  this.world?.update(ac,this.layers.ambience,h,{cameraMode,listenerYaw},this.play)
 }

 cue(name:'ui'|'uiSoft'|'toggleOn'|'toggleOff'|'camera'|'locked'|'mapOpen'|'mapClose'|'travel'|'barnOpen'|'barnClose'|'horse'|'saddle'|'quill'|'cloth'|'coin'|'pet'|'turn'|'sketch'|'waxSeal'|'post'|'tidewalker'|'bond'|'split'|'finalLap'|'fly'){
  if(!this.ready())return
  const f=this.foley
  if(!f)return
  if(name==='ui')f.uiClick(false)
  else if(name==='uiSoft')f.uiClick(true)
  else if(name==='toggleOn')f.toggle(true)
  else if(name==='toggleOff')f.toggle(false)
  else if(name==='camera')f.cameraToggle()
  else if(name==='locked')f.locked()
  else if(name==='mapOpen')f.mapFlip(true)
  else if(name==='mapClose')f.mapFlip(false)
  else if(name==='travel')f.travelDepart()
  else if(name==='barnOpen')f.barnDoor(true)
  else if(name==='barnClose')f.barnDoor(false)
  else if(name==='horse')f.horseSelect()
  else if(name==='saddle')f.saddleUp()
  else if(name==='quill')f.renameQuill()
  else if(name==='cloth')f.clothBrush()
  else if(name==='coin')f.purchaseCoin()
  else if(name==='pet')f.petHorse()
  else if(name==='turn')f.turntable()
  else if(name==='sketch')f.sketch()
  else if(name==='waxSeal')f.waxSeal()
  else if(name==='post')f.postOpen()
  else if(name==='tidewalker')f.tidewalkerShell()
  else if(name==='bond')f.bondMark()
  else if(name==='split')f.splitTick(false)
  else if(name==='finalLap')f.splitTick(true)
  else if(name==='fly')f.flyingStart()
  this.played++
 }

 overtake(pan:number){
  if(!this.ready())return
  this.foley?.overtake(clamp(pan,-.95,.95))
  this.played++
 }

 finish(place:number,tour=false){
  if(!this.ready(true))return
  this.foley?.finishBell(place,tour)
  this.played++
 }
}
