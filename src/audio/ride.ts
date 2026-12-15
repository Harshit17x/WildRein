import whinny from './Wiehern.ogg?inline'
import type { RideEvent,RideState } from '../ride/horse.ts'
import { B,clamp,type Surface } from '../world/surface.ts'
import { randomSource } from '../view/geometry.ts'

// Short procedurally synthesized impacts, prepared once at unlock.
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
  this.play('creak',.25,0)
  this.prepareCall()
  const buffer=await this.callBuffer
  if(!buffer||this.voiceId!==id)return
  const source=ac.createBufferSource(),level=ac.createGain(),t=ac.currentTime
  source.buffer=buffer
  source.playbackRate.value=[1,1.04,.945,.975][breed]??1
  level.gain.setValueAtTime(0,t)
  level.gain.linearRampToValueAtTime(1.62,t+.055)
  level.gain.setValueAtTime(1.62,t+1.48)
  level.gain.linearRampToValueAtTime(0,t+1.79)
  source.connect(level).connect(this.layers.hooves)
  this.voice=source
  source.onended=()=>{if(this.voice===source)this.voice=undefined}
  source.start(t);source.stop(t+1.8)
  this.played++
 }
 private master!:GainNode
 private layers={} as Record<'ambience'|'hooves'|'bells',GainNode>
 private volumes={ambience:100,hooves:100,bells:100}
 mix({ambience,hooves,bells}:typeof this.volumes){
  this.volumes={ambience,hooves,bells}
  if(this.context)for(const name of ['ambience','hooves','bells'] as const)
   this.layers[name].gain.setTargetAtTime(this.volumes[name]/100,this.context.currentTime,.012)
 }
 private wind!:GainNode
 private river!:GainNode
 private breath!:GainNode
 private banks=new Map<string,AudioBuffer[]>()
 private random=randomSource(372)
 private portalMuted=false
 platformMute(value:boolean){
  this.portalMuted=value
  this.setMute(this.muted)
 }
 muted=false
 paused=false
 played=0
 private pending?:Generator<void>
 unlock(inStable=false){
  if(this.muted||this.paused||!window.AudioContext)return
  if(this.context){if(this.context.state!=='running'&&this.context.state!=='closed')void this.context.resume().catch(()=>{});return}
  try{
   const ac=this.context=new AudioContext()
   this.master=ac.createGain()
   this.master.gain.value=this.portalMuted?0:.68
   this.master.connect(ac.destination)
   for(const name of ['ambience','hooves','bells'] as const){
    const bus=this.layers[name]=ac.createGain()
    bus.gain.value=this.volumes[name]/100
    bus.connect(this.master)
   }
   const loop=(freq:number,high:number)=>{
    const buffer=ac.createBuffer(1,3*ac.sampleRate,ac.sampleRate),a=buffer.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=this.random()*2-1
    const src=ac.createBufferSource(),low=ac.createBiquadFilter(),cut=ac.createBiquadFilter(),amp=ac.createGain()
    src.buffer=buffer;src.loop=true
    low.frequency.value=freq;cut.type='highpass';cut.frequency.value=high
    src.connect(low).connect(cut).connect(amp).connect(this.layers.ambience)
    amp.gain.value=0;src.start()
    return amp
   }
   this.wind=loop(580,90);this.river=loop(3600,600);this.breath=loop(1750,470)
   this.pending=this.impacts(ac)
   if(inStable){
    // Render the room first, then synthesize one impact variant per slice.
    const slice=()=>{
     if(!this.pending)return
     try{
      if(this.pending.next().done)this.pending=undefined
      else setTimeout(slice,4)
     }catch{this.pending=undefined}
    }
    requestAnimationFrame(()=>setTimeout(slice,0))
   }else{
    while(!this.pending.next().done){ /* Ready before the first footfall. */ }
    this.pending=undefined
   }
  }catch{this.context=undefined;this.muted=true}
 }
 private *impacts(ac:AudioContext):Generator<void>{
   const tones:Record<Surface| 'creak'|'thump'|'leaves',number[]>={wood:[191,328,467],grass:[82,130,176],dirt:[97,160,255],water:[157,494,321],leaves:[393,862,1406],creak:[460,698],thump:[67,104,184]}
   for(const [name,freq] of Object.entries(tones)){
    const variants=[]
    for(let k=0;k<4;k++){
     const buffer=ac.createBuffer(1,Math.floor(.34*ac.sampleRate),ac.sampleRate)
     const data=buffer.getChannelData(0),wood=name==='wood'
     const rate=.93+this.random()*.14
     let dull=0
     for(let i=0;i<data.length;i++){
      const t=i/ac.sampleRate,q=t*rate
      const n=this.random()*2-1
      dull+=(n-dull)*.17
      let sample=0
      for(let j=0;j<freq.length;j++){
       const ph=6.283*freq[j]*(q+.003*(1-Math.exp(-t*130)))
       sample+=Math.sin(ph)*Math.exp(-t*(wood?19:32)*(1+j*.55))*.33
      }
      sample+=dull*Math.exp(-t*35)*.86+n*Math.exp(-t*220)*.34
      if(name==='grass')sample=.45*sample+dull*Math.exp(-t*23)
      if(name==='creak')sample=(Math.sin(2800*q+Math.sin(45*q)*15)*.12+dull*.24)*Math.sin(t*12)**2*Math.exp(-t*16)
      if(name==='water'||name==='leaves'){
       const splash=name==='water'
       sample=(splash?dull*2.9+n*.38+Math.sin(2400*t+7500*t*t)*.07:n*.45+dull*.52)*Math.exp(-t*8)*(1+.36*Math.sin(t*82))
      }
      data[i]=sample*Math.min(1,t*1200)*Math.min(1,(data.length-i)/120)
     }
     variants.push(buffer)
     yield
    }
    this.banks.set(name,variants)
   }
 }
 setMute(mute:boolean,paused=this.paused){
  if(paused||mute||this.portalMuted)this.stopCall()
  this.muted=mute;this.paused=paused
  if(this.context)this.master.gain.setTargetAtTime(paused||mute||this.portalMuted?0:.68,this.context.currentTime,.012)
 }
 private play(id:string,level:number,pan:number,delay=0){
  const ac=this.context
  if(!ac||this.paused||this.muted||ac.state!=='running')return
  // The player can leave before the background slices finish.
  while(this.pending&&!this.banks.has(id)){
   if(this.pending.next().done)this.pending=undefined
  }
  const bank=this.banks.get(id)
  if(!bank)return
  const src=ac.createBufferSource(),amp=ac.createGain(),stereo=ac.createStereoPanner()
  src.buffer=bank[Math.floor(this.random()*4)]
  src.playbackRate.value=.96+.09*this.random()
  amp.gain.value=level;stereo.pan.value=pan
  src.connect(stereo).connect(amp).connect(this.layers.hooves)
  src.start(ac.currentTime+delay)
  this.played++
 }
 chime(pan=-.73,answer=false,scale=1){
  const ac=this.context
  if(!ac||this.muted||this.paused||ac.state!=='running')return
  const stereo=ac.createStereoPanner()
  stereo.pan.value=pan;stereo.connect(this.layers.bells)
  for(const [pitch,delay] of (answer?[[493.88,0],[659.26,.59],[329.63,1.36]]:[[493.88,0],[659.26,.59]])){
   const t=ac.currentTime+delay
   for(const [ratio,weight] of [[.5,.037],[1,.113],[1.503,.04],[2.01,.031],[2.73,.024],[4.21,.009]]){
    const tone=ac.createOscillator(),a=ac.createGain()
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
  if(!ac||this.paused||this.muted||ac.state!=='running')return
  // Two soft notes. Up for takeoff, down to tuck.
  for(const [index,hz] of (duck?[587,392]:[392,587]).entries()){
   const tone=ac.createOscillator(),level=ac.createGain(),t=ac.currentTime+index*.082
   tone.frequency.value=hz
   level.gain.setValueAtTime(0,t);level.gain.linearRampToValueAtTime(.062,t+.009)
   level.gain.exponentialRampToValueAtTime(.0001,t+.27)
   tone.connect(level).connect(this.layers.bells)
   tone.start(t);tone.stop(t+.28)
  }
 }
 event(e:RideEvent){
  if(e.type==='brush'||e.type==='splash'){
   const key=e.type==='brush'?'leaves':'water'
   this.play(key,.9,-.48);this.play(key,.84,.48,.042);this.play(key,.49,.2,.126)
  }
  if(e.type==='hoof'){
   const side=e.foot.startsWith('L')?-1:1
   const vol=.38+Math.abs(e.speed)*.016
   this.play(e.surface,vol,side*.21)
   const fore=e.foot.slice(0,2).endsWith('F')
   // Toe strike, then a softer weight transfer. Grass absorbs more of the second layer.
   if(Math.abs(e.speed)>3)this.play('thump',vol*(e.surface==='grass'?.12:fore?.31:.22),side*.12,.011)
   if(e.foot.includes('+'))this.play(e.surface,vol*.63,-side*.24,.013)
   if(e.foot.includes('LH')||e.foot.includes('RH'))this.play('creak',.32,-side*.1,.02)
  }else if(e.type==='land'||e.type==='takeoff'||e.type==='refuse'){
   this.play('thump',.85,0)
   this.play(e.surface,.55,.12,.045)
   if(e.type==='land')this.play(e.surface,.4,-.17,.116)
  }
 }
 startTone(go:boolean){
  const c=this.context
  if(!c||this.paused||this.muted)return
  const t=c.currentTime
  for(const f of go?[523,784,1046]:[392]){
   const o=c.createOscillator(),v=c.createGain()
   o.frequency.value=f
   v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(.055,t+.024)
   v.gain.exponentialRampToValueAtTime(.0001,t+(go?.86:.29))
   o.connect(v).connect(this.layers.bells);o.start(t);o.stop(t+1)
  }
 }
 rival(h:RideState,b:RideState,e:RideEvent){
  const x=b.x-h.x,z=b.z-h.z,d=Math.hypot(x,z)
  if(d>23)return
  const side=(Math.cos(h.yaw)*x+Math.sin(h.yaw)*z)/Math.max(2,d)
  const level=.36/(1+.069*d*d)
  this.play(e.type==='land'?'thump':e.surface,level,side)
 }
 private lastRustle=0
 stable(){
  if(!this.context||this.paused||this.muted)return
  const t=this.context.currentTime
  this.wind.gain.setTargetAtTime(.013+.006*Math.sin(t*.63),t,.19)
  this.river.gain.setTargetAtTime(0,t,.13)
  this.breath.gain.setTargetAtTime(.007+.044*Math.max(0,Math.sin(t*2.1))**2,t,.1)
  if(t>this.lastRustle+5.2){
   this.lastRustle=t
   this.play('leaves',.068,-.33)
   this.play('wood',.042,.12,.17)
   this.play('creak',.075,.24,.32)
  }
 }
 update(h:RideState){
  if(!this.context||this.paused||this.muted)return
  const t=this.context.currentTime,v=Math.abs(h.speed)/18
  this.wind.gain.setTargetAtTime((.038+.33*v*v+.01*Math.sin(t))*(1-h.duck*.54)*(1-Math.abs(h.listen)*.67),t,.14)
  this.river.gain.setTargetAtTime(h.river?.24*clamp(1-Math.max(0,h.z)/55,0,1):h.racing?0:.14*clamp(1-Math.abs(h.z+B)/39,0,1),t,.17)
  const exhale=Math.max(0,Math.sin(h.cycle*Math.PI*2-.5))**2
  this.breath.gain.setTargetAtTime(.012*(1+Math.sin(t*2.1))+.18*v*exhale+(100-h.stamina)*.00038,t,.053)
 }
}
