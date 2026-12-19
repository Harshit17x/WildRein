export type TrackId='valley'|'race'|'jungle'|'coast'|'hollow'|'sun'|'reunion'

export const TRACK_FILES:Record<TrackId,string>={
 valley:'valley-hearth.mp3',
 race:'silks-gallop.mp3',
 jungle:'jungle-canopy.mp3',
 coast:'coast-tides.mp3',
 hollow:'hollow-lanterns.mp3',
 sun:'sun-caravan.mp3',
 reunion:'heartwood-bond.mp3'
}

export const trackUrl=(id:TrackId)=>'./music/'+TRACK_FILES[id]

// Quadratic perceptual taper matching audio-design bus conventions.
export function musicGain(slider0to100:number){
 const n=Math.max(0,Math.min(1,Number.isFinite(slider0to100)?slider0to100/100:0))
 return n*n
}

export function dbToGain(db:number){
 if(!Number.isFinite(db))return 1
 return Math.pow(10,Math.max(-60,Math.min(12,db))/20)
}

export interface MusicContextState {
 racing?:boolean
 touring?:boolean
 barn?:boolean
 jungle?:boolean
 coast?:boolean
 hollow?:boolean
 sun?:boolean
}

export function trackForContext(ctx:MusicContextState):TrackId{
 if(ctx.racing&&!ctx.touring)return 'race'
 if(ctx.coast)return 'coast'
 if(ctx.hollow)return 'hollow'
 if(ctx.sun)return 'sun'
 if(ctx.jungle)return 'jungle'
 return 'valley'
}

interface Deck {
 el:HTMLAudioElement
 gain:GainNode
 src?:MediaElementAudioSourceNode
 id?:TrackId
}

export class MusicEngine {
 private ac:AudioContext
 private bus:GainNode
 private filter:BiquadFilterNode
 private duckNode:GainNode
 private decks:Deck[]=[]
 private active=0
 private current?:TrackId
 private resumeTrack?:TrackId
 private volume=.75*.75
 private muted=false
 private paused=false
 private barn=false
 private token=0
 private duckTimer=0
 private fadeTimer=0
 private disabled=false
 private failed=new Set<TrackId>()

 constructor(ac:AudioContext,destination:AudioNode,disabled=false){
  this.ac=ac
  const isFile=typeof location!=='undefined'&&location.protocol==='file:'
  this.disabled=disabled||isFile
  this.bus=ac.createGain()
  this.bus.gain.value=0
  this.filter=ac.createBiquadFilter()
  this.filter.type='lowpass'
  this.filter.frequency.value=22000
  this.filter.Q.value=.55
  this.duckNode=ac.createGain()
  this.duckNode.gain.value=1
  this.bus.connect(this.filter).connect(this.duckNode).connect(destination)
  this.applyBus()
 }

 private ensureDecks(){
  if(this.decks.length||typeof Audio==='undefined'||this.disabled)return
  for(let i=0;i<2;i++){
   const el=new Audio()
   el.preload='none'
   el.loop=true
   const gain=this.ac.createGain()
   gain.gain.value=0
   gain.connect(this.bus)
   let src:MediaElementAudioSourceNode|undefined
   try{
    src=this.ac.createMediaElementSource(el)
    src.connect(gain)
   }catch{
    // If media element routing fails (e.g. file:// restrictions), keep silent cleanly.
    this.disabled=true
    return
   }
   this.decks.push({el,gain,src})
  }
 }

 private applyBus(){
  const t=this.ac.currentTime
  const on=!this.disabled&&!this.muted&&!this.paused&&this.volume>0
  // Warm base trim so music sits gracefully underneath hooves, bells, and neighs.
  const target=on?this.volume*.68:0
  this.bus.gain.setTargetAtTime(target,t,on?.18:.035)
 }

 setVolume(slider0to100:number){
  this.volume=musicGain(slider0to100)
  this.applyBus()
  if(this.volume===0)this.pauseElements()
  else if(!this.paused&&!this.muted&&this.current)this.resumeActiveElement()
 }

 setState(muted:boolean,paused:boolean){
  this.muted=muted
  this.paused=paused
  this.applyBus()
  if(muted||paused)this.pauseElements()
  else if(this.current)this.resumeActiveElement()
 }

 setBarn(inBarn:boolean){
  if(this.barn===inBarn)return
  this.barn=inBarn
  const t=this.ac.currentTime
  this.filter.frequency.setTargetAtTime(inBarn?1450:22000,t,.28)
 }

 duck(db=-8,holdMs=1400){
  if(this.disabled)return
  const t=this.ac.currentTime
  this.duckNode.gain.setTargetAtTime(dbToGain(db),t,.04)
  if(this.duckTimer)window.clearTimeout(this.duckTimer)
  this.duckTimer=window.setTimeout(()=>{
   this.duckTimer=0
   if(this.ac.state!=='closed')this.duckNode.gain.setTargetAtTime(1,this.ac.currentTime,.26)
  },Math.max(120,holdMs))
 }

 private pauseElements(){
  for(const d of this.decks)try{d.el.pause()}catch{/* safe */}
 }

 private resumeActiveElement(){
  const deck=this.decks[this.active]
  if(!deck||!deck.id||this.failed.has(deck.id))return
  try{void deck.el.play().catch(()=>{})}catch{/* autoplay guard */}
 }

 setTrack(id:TrackId,oneShot=false){
  if(this.disabled)return
  if(!oneShot&&this.current===id){
   if(!this.paused&&!this.muted&&this.volume>0)this.resumeActiveElement()
   return
  }
  this.ensureDecks()
  if(this.disabled||!this.decks.length)return
  if(!oneShot)this.resumeTrack=id
  this.current=id
  if(this.failed.has(id))return

  const myToken=++this.token
  const nextIdx=1-this.active
  const prev=this.decks[this.active]
  const next=this.decks[nextIdx]
  this.active=nextIdx

  next.id=id
  next.el.loop=!oneShot
  next.el.onerror=()=>{
   this.failed.add(id)
   next.gain.gain.setTargetAtTime(0,this.ac.currentTime,.08)
  }
  next.el.onended=()=>{
   if(!oneShot||myToken!==this.token)return
   const back=this.resumeTrack??'valley'
   this.setTrack(back,false)
  }
  const url=trackUrl(id)
  if(next.el.getAttribute('src')!==url){
   next.el.src=url
   try{next.el.currentTime=0}catch{/* before metadata */}
  }else{
   try{next.el.currentTime=0}catch{/* safe */}
  }

  const now=this.ac.currentTime
  const fadeSec=oneShot?1.0:1.6
  prev.gain.gain.cancelScheduledValues(now)
  prev.gain.gain.setTargetAtTime(0,now,fadeSec/4)
  next.gain.gain.cancelScheduledValues(now)
  next.gain.gain.setValueAtTime(0,now)
  next.gain.gain.setTargetAtTime(1,now,fadeSec/3.5)

  if(this.fadeTimer)window.clearTimeout(this.fadeTimer)
  this.fadeTimer=window.setTimeout(()=>{
   if(myToken!==this.token)return
   try{prev.el.pause()}catch{/* safe */}
  },Math.ceil(fadeSec*1100))

  if(!this.paused&&!this.muted&&this.volume>0){
   try{
    void next.el.play().catch(()=>{
     // Silently wait for next user gesture or offline fallback.
    })
   }catch{/* safe */}
  }
 }

 playReunion(){
  if(this.current==='reunion')return
  this.setTrack('reunion',true)
 }

 get track(){return this.current}

 dispose(){
  ++this.token
  if(this.duckTimer)window.clearTimeout(this.duckTimer)
  if(this.fadeTimer)window.clearTimeout(this.fadeTimer)
  this.pauseElements()
  for(const d of this.decks){
   try{d.el.removeAttribute('src');d.el.load()}catch{/* safe */}
   d.src?.disconnect()
   d.gain.disconnect()
  }
  this.decks.length=0
  this.bus.disconnect()
  this.filter.disconnect()
  this.duckNode.disconnect()
 }
}
