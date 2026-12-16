import type {BankId} from './synth.ts'

type PlayBank=(id:BankId,level:number,pan:number,delay?:number,rate?:number,cutoff?:number)=>void

// Synthesizes crisp tactile Foley for UI, Stable Rise, Valley Map, Third Bell, and Race milestones.
export class FoleyCues {
 private noise:AudioBuffer
 private ac:AudioContext
 private hoovesBus:GainNode
 private bellsBus:GainNode
 private play:PlayBank
 private rand:()=>number

 constructor(ac:AudioContext,hoovesBus:GainNode,bellsBus:GainNode,play:PlayBank,rand:()=>number){
  this.ac=ac;this.hoovesBus=hoovesBus;this.bellsBus=bellsBus;this.play=play;this.rand=rand
  const len=Math.floor(ac.sampleRate*1.2)
  this.noise=ac.createBuffer(1,len,ac.sampleRate)
  const data=this.noise.getChannelData(0)
  for(let i=0;i<len;i++)data[i]=this.rand()*2-1
 }

 private noiseBurst(bus:AudioNode,freq:number,endFreq:number,q:number,dur:number,gain:number,delay=0,pan=0){
  const t=this.ac.currentTime+delay
  const src=this.ac.createBufferSource(),flt=this.ac.createBiquadFilter()
  const amp=this.ac.createGain(),st=this.ac.createStereoPanner()
  src.buffer=this.noise;src.loop=true
  flt.type='bandpass';flt.Q.value=q
  flt.frequency.setValueAtTime(freq,t)
  if(endFreq!==freq)flt.frequency.exponentialRampToValueAtTime(Math.max(60,endFreq),t+dur)
  amp.gain.setValueAtTime(.0001,t)
  amp.gain.linearRampToValueAtTime(gain,t+Math.min(.018,dur*.25))
  amp.gain.exponentialRampToValueAtTime(.00008,t+dur)
  st.pan.value=pan
  src.connect(flt).connect(amp).connect(st).connect(bus)
  src.start(t,this.rand()*.6);src.stop(t+dur+.02)
 }

 private tone(bus:AudioNode,freq:number,endFreq:number,dur:number,gain:number,type:OscillatorType='sine',delay=0,pan=0){
  const t=this.ac.currentTime+delay
  const osc=this.ac.createOscillator(),amp=this.ac.createGain(),st=this.ac.createStereoPanner()
  osc.type=type
  osc.frequency.setValueAtTime(freq,t)
  if(endFreq!==freq)osc.frequency.exponentialRampToValueAtTime(Math.max(40,endFreq),t+dur)
  amp.gain.setValueAtTime(.0001,t)
  amp.gain.linearRampToValueAtTime(gain,t+Math.min(.012,dur*.25))
  amp.gain.exponentialRampToValueAtTime(.00008,t+dur)
  st.pan.value=pan
  osc.connect(amp).connect(st).connect(bus)
  osc.start(t);osc.stop(t+dur+.015)
 }

 private bellStroke(hz:number,dur:number,gain:number,delay=0,pan=0){
  for(const [ratio,weight] of [[1,.6],[2.01,.26],[2.74,.14],[3.88,.06]]){
   this.tone(this.bellsBus,hz*ratio,hz*ratio,dur/Math.sqrt(ratio),gain*weight,'sine',delay,pan)
  }
 }

 uiClick(soft=false){
  this.tone(this.bellsBus,soft?640:820,soft?310:360,.028,soft?.026:.040,'triangle')
  this.noiseBurst(this.bellsBus,1600,900,1.6,.022,.018)
 }

 toggle(on:boolean){
  this.tone(this.bellsBus,on?540:680,on?810:450,.045,.045,'triangle')
  this.noiseBurst(this.bellsBus,2100,1500,2.2,.025,.016)
 }

 cameraToggle(){
  this.tone(this.bellsBus,1450,760,.022,.048,'triangle',0)
  this.noiseBurst(this.bellsBus,2800,1400,2.0,.026,.038,.018)
  this.tone(this.bellsBus,520,280,.026,.040,'sine',.028)
 }

 locked(){
  this.tone(this.hoovesBus,170,105,.07,.06,'triangle')
  this.play('wood',.12,0,0,.78)
 }

 mapFlip(open:boolean){
  this.noiseBurst(this.bellsBus,open?1250:1950,open?2150:1050,1.2,.14,.10,0,-.15)
  this.noiseBurst(this.bellsBus,open?1650:1300,open?2450:850,1.5,.11,.078,.07,.15)
 }

 travelDepart(){
  this.play('thump',.28,0,0,.95)
  this.play('tack',.22,.14,.03,1.05)
 }

 barnDoor(open:boolean){
  if(open){
   this.play('tack',.24,-.2,0,1.12)
   this.play('creak',.22,-.1,.05,.86)
  }else{
   this.play('creak',.18,.1,0,.94)
   this.play('wood',.24,0,.07,.82)
   this.play('tack',.18,.08,.09,.96)
  }
 }

 horseSelect(){
  this.play('tack',.18,-.15,0,1.08)
  this.play('leaves',.08,.12,.04,.85)
 }

 saddleUp(){
  this.play('creak',.30,-.12,0,1.04)
  this.play('tack',.32,.14,.05,1.1)
  this.play('thump',.25,0,.09,.95)
 }

 renameQuill(){
  this.noiseBurst(this.hoovesBus,2400,3200,3.2,.055,.065,0,.1)
  this.noiseBurst(this.hoovesBus,2900,1900,3.4,.05,.055,.075,.1)
  this.noiseBurst(this.hoovesBus,2600,3400,3.0,.045,.05,.14,.1)
 }

 clothBrush(){
  this.noiseBurst(this.hoovesBus,1400,2200,1.1,.11,.075)
 }

 purchaseCoin(){
  this.tone(this.bellsBus,3180,3150,.18,.045,'sine',0,.12)
  this.tone(this.bellsBus,4920,4890,.16,.028,'sine',0,.12)
  this.tone(this.bellsBus,3560,3520,.21,.048,'sine',.055,-.08)
  this.tone(this.bellsBus,5480,5420,.19,.028,'sine',.055,-.08)
  this.play('tack',.14,0,.04,1.22)
 }

 petHorse(){
  this.play('snort',.34,0,0,.92)
  this.play('thump',.16,-.18,.04,1.18)
  this.play('thump',.14,.18,.15,1.22)
  this.play('tack',.16,0,.18,.98)
 }

 turntable(){
  this.play('wood',.09,(this.rand()-.5)*.3,0,1.18)
 }

 sketch(){
  this.noiseBurst(this.hoovesBus,1850,2850,2.8,.065,.08,0,.12)
  this.noiseBurst(this.hoovesBus,2500,1700,2.6,.07,.07,.09,.06)
 }

 waxSeal(){
  this.play('thump',.34,0,.04,.84)
  this.bellStroke(587.33,.8,.09,.07)
 }

 postOpen(){
  this.play('tack',.26,0,0,1.18)
  this.bellStroke(523.25,.65,.085,.04)
  this.bellStroke(783.99,.75,.07,.13)
 }

 tidewalkerShell(){
  for(let i=0;i<5;i++){
   const f=3100+this.rand()*2400
   this.tone(this.bellsBus,f,f*.98,.08+this.rand()*.06,.028,'sine',i*.045,(this.rand()-.5)*.6)
  }
  this.play('snort',.26,0,.06,1.02)
  this.bellStroke(440,1.1,.10,.1)
 }

 bondMark(){
  this.bellStroke(659.25,.55,.065)
  this.bellStroke(880,.7,.055,.1)
 }

 perfectCadence(){
  this.play('tack',.32,.12,0,1.22)
  this.play('whoosh',.34,0,.02,1.18)
  this.bellStroke(783.99,.45,.075,.01)
 }

 obstacleClear(duck:boolean){
  this.play('whoosh',.28,0,0,duck?.92:1.12)
  this.play('tack',.18,.14,.02,1.08)
  this.bellStroke(duck?523.25:659.25,.4,.055,.03)
 }

 overtake(pan:number){
  this.play('whoosh',.26,pan,0,1.06+this.rand()*.12)
  this.play('snort',.14,pan,.04,.95)
 }

 startTone(go:boolean){
  if(!go){
   this.play('wood',.24,0,0,.9)
   this.tone(this.bellsBus,392,390,.28,.055,'triangle')
   this.tone(this.bellsBus,588,586,.24,.024,'sine',.005)
   return
  }
  // Compound bronze paddock starting bell + metal gate bar latch.
  this.play('tack',.35,-.2,0,1.15)
  this.play('timber',.28,.2,0,1.06)
  this.bellStroke(523.25,1.2,.14)
  this.bellStroke(783.99,1.0,.095,.02)
 }

 flyingStart(){
  this.play('dirt',.55,-.2,0,1.08)
  this.play('dirt',.52,.2,.05,1.14)
  this.play('whoosh',.45,0,.02,1.22)
 }

 splitTick(finalLap:boolean){
  this.tone(this.bellsBus,1950,1500,.025,.038,'triangle')
  if(finalLap){
   this.bellStroke(587.33,1.35,.15)
   this.bellStroke(587.33,1.1,.11,.21)
  }else{
   this.bellStroke(783.99,.45,.06,.02)
  }
 }

 finishBell(place:number,tour:boolean){
  this.bellStroke(659.25,1.5,.16)
  if(tour){
   this.bellStroke(783.99,1.3,.11,.14)
   return
  }
  // Short celebratory paddock bell cadence + distant crowd roar for top finishes (no BGM).
  if(place<=3){
   this.noiseBurst(this.ambienceOrBells,950,1350,.7,.95,.055,.08,-.3)
   this.noiseBurst(this.ambienceOrBells,1250,900,.7,.85,.045,.15,.3)
   this.bellStroke(783.99,1.2,.11,.16)
   if(place===1)this.bellStroke(1046.5,1.4,.12,.32)
  }
 }

 private get ambienceOrBells(){return this.bellsBus}
}
