import spec from '../../content/horses/mustang.json' with {type:'json'}
import {contacts,horse,type RideState,type RideEvent} from '../ride/horse.ts'
import {homecoming} from '../progress/cup.ts'
import type {Save} from '../progress/save.ts'
import {clamp,ease} from '../world/surface.ts'
import {distance,land,type JungleLand} from './land.ts'
import {clearing,scarf,home,onRoad,postRoad} from './postRoad.ts'

export type WrenVoice='boots'|'brass'|'answer'|'greet'|'rustle'|'home'
type Stage='stray'|'following'|'listening'|'together'|'home'
const smoothAngle=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle))
const approach=(a:number,b:number,n:number)=>a+clamp(b-a,-n,n)
const shoulder=-1.95

// This controller runs on the same 60 Hz clock as the rider. Only milestones
// persist. Never write a world transform that could strand her in the next build.
export class Wren {
 readonly body=horse()
 readonly events:RideEvent[]=[]
 voice?:WrenVoice
 stage:Stage='stray'
 s=clearing
 gap=Infinity
 waiting=false
 canCall=false
 goal?:ReturnType<typeof postRoad>
 hint=''
 alert=0
 glance=0
 drink=0
 speaking=0
 flinch=0
 remaining?:number
 pace=1
 private lane=shoulder
 private railAge=0
 private hold=0
 private answerIn=0
 private voiceAge=999
 private cooldown=0
 private greeted=false
 private settled=false
 rest=0
 private met=false
 private leading=false
 private climbing=false
 private startle=0
 private listenTicks=0
 private postTick=0
 reunion=0
 get returned(){return this.store.p.cup?.returnHorse!==undefined}
 get listening(){return this.reunion>0&&this.reunion<900}
 private atLatch(h:RideState,call:boolean,still:boolean){
  if(this.stage!=='home'||!homecoming(this.store.p)||this.reunion===900)return
  if(!this.reunion){
   this.canCall=false
   if(this.returned||this.gap>11||this.left||this.cooldown)return
   this.canCall=still
   this.hint=still?'Something stirs beyond the gate · Neigh to Wren':'Come to a halt beside Wren'
   if(!still||!call)return
   this.canCall=false
  }
  const t=++this.reunion
  this.canCall=false
  this.hold=0
  if(t===1)this.say('Wren stops chewing. One ear turns towards the gate.',148)
  if(t===87||t===117||t>=177&&t<=357&&(t-177)%30===0)this.voice='boots'
  if(t===150)this.say('Two bootsteps. A pause. Then the quick ones.',208)
  if(t===160){this.voice='answer';this.voiceAge=0;this.listenTicks=88}
  if(t===360){this.voice='brass';this.say('“Hello, my girl.” Nell holds out her empty hand.',218)}
  if(t===580){
   this.voice='greet';this.voiceAge=0
   this.store.change(p=>{p.cup!.returnHorse??=p.mount})
   this.say('“You brought her home with '+this.partner+'. I knew she’d pick a good one.”',320)
  }
  if(t===900){
   this.voice='home'
   this.say('Nell slips you a map. “Hollowwood. When the roads fork, trust the puddles.”',345)
  }
 }
 private message=''
 private left=0
 private store:Save

 constructor(store:Save,ground:JungleLand){
  this.store=store
  this.body.jungle=ground
  this.reset()
 }
 get memory(){return this.store.p.saddle}
 get partner(){return this.store.p.names[this.memory?.partner??this.store.p.mount]}
 get nearby(){return this.gap<42&&(!!this.memory||this.met)}
 get active(){return this.stage==='following'||this.stage==='together'}
 // Quietly check a direct approach before the two bodies overlap. Turning
 // and backing away remain available even when their noses almost touch.
 checkApproach(h:RideState){
  if(this.reunion>155){
   const p=this.courierPosition()
   this.makeRoom(h,p,1.4,.72)
  }
  this.makeRoom(h,this.body,1.3+.9*Math.abs(Math.cos(h.yaw-this.body.yaw)),1.14)
 }
 courierPosition(){
  const left=1-clamp((this.reunion-155)/210,0,1)
  return postRoad(home+1.04+left*1.45,-.87+left*4.28)
 }
 private makeRoom(h:RideState,b:{x:number,z:number},radius:number,width:number){
  if(Math.abs(b.x-h.x)>7||Math.abs(b.z-h.z)>7||!h.speed)return
  const dx=b.x-h.x,dz=b.z-h.z
  const forward=(Math.sin(h.yaw)*dx-Math.cos(h.yaw)*dz)*Math.sign(h.speed)
  const lateral=Math.abs(Math.cos(h.yaw)*dx+Math.sin(h.yaw)*dz)
  if(forward<=0||lateral>width)return
  const safe=radius-.64*lateral
  const allowed=Math.sqrt(14*Math.max(0,forward-safe))
  if(Math.abs(h.speed)>allowed)h.speed=Math.sign(h.speed)*allowed
 }
 get arrival(){
  const p=postRoad(this.s-7,1)
  return {...p,yaw:Math.atan2(this.body.x-p.x,p.z-this.body.z)}
 }
 get journal(){
  if(this.returned&&this.store.p.wood?.partner!==undefined)return 'Nell has gone over the name on the bell twice. “Morrow. I’d forgotten how it looked in Mum’s writing.”'
  if(this.returned)return this.partner+' led Wren home. Nell is back. There’s mud on her map, but you can read one word. Hollowwood.'
  if(homecoming(this.store.p))return 'The gate is on the latch. Come to a stop by Wren and call to her.'
  if(this.stage==='home')return this.partner+' brought Wren home. Visit her at Saltwind. Nell’s stirrup is on the rail at Stable Rise.'
  if(this.waiting)return 'Wren is waiting on the post road. Ride back to her side.'
  if(this.stage==='listening')return 'A torn scarf stopped her in her tracks. Stay close and let her hear a familiar voice.'
  if(this.active)return 'We ride for Saltwind. She watches for me at every bend.'
  return 'A mail mare with an empty saddle. Come close quietly and call to her.'
 }
 reset(){
  const post=this.memory?.post??0
  this.reunion=this.returned?900:0
  this.stage=(['stray','listening','together','home'] as const)[post]
  this.s=[clearing,scarf,scarf,home][post]
  this.lane=shoulder
  this.settled=false;this.rest=0
  this.waiting=this.canCall=this.greeted=this.met=this.leading=this.climbing=false
  this.hold=this.answerIn=this.cooldown=this.startle=this.listenTicks=this.postTick=this.left=this.railAge=0
  this.hint=this.message='';this.remaining=this.goal=this.voice=undefined
  this.events.length=0;this.gap=Infinity;this.pace=1;this.voiceAge=999
  this.alert=this.glance=this.drink=this.speaking=this.flinch=0
  const p=postRoad(this.s,this.lane)
  Object.assign(this.body,horse(),{jungle:this.body.jungle},p,{y:land(p.x,p.z)})
 }
 private say(text:string,ticks=245){
  this.left=ticks;this.message=text
 }
 private save(post:number){
  this.store.change(p=>{
   if(p.saddle&&p.saddle.post>=post)return false
   p.saddle={post,partner:p.mount}
   if(post===3){p.gold+=35;p.xp+=60}
  })
 }
 private reply(call:boolean){
  this.answerIn=call?102:16
  this.cooldown=245
  this.hold=0;this.canCall=false
 }
 private cues(h:RideState){
  const b=this.body,dx=h.x-b.x,dz=h.z-b.z
  const side=Math.cos(b.yaw)*dx+Math.sin(b.yaw)*dz
  const riderSide=-Math.cos(h.yaw)*dx-Math.sin(h.yaw)*dz
  const near=ease((19-this.gap)/12)
  const voice=ease((42-this.voiceAge)/22)*ease(this.voiceAge/9)
  const wary=this.stage==='listening'||this.startle>0
  // On the ridge she checks over her shoulder. At the broken rail her
  // attention moves from the fluttering cloth back to her companion.
  const check=ease((Math.sin(b.tick*.039)-.34)/.55)
  const look=near*(b.speed<.3?1:.2+.52*check)
  const rail=this.stage==='listening'?1-ease((this.railAge++-65)/65):0
  const drop=this.stage==='home'&&this.voiceAge>135&&this.cooldown===0&&this.gap>3&&this.hold===0?
   ease((Math.sin(b.tick*.009)+.4)*1.8):0
  this.drink+=(drop-this.drink)*.033
  const quiet=this.stage==='home'&&this.greeted&&this.hold>65&&this.voiceAge>58
  this.rest+=((quiet?1:0)-this.rest)*.038
  this.speaking=voice
  this.alert+=((wary?1:Math.max(.65*look,voice))-this.alert)*.079
  this.glance+=((clamp(side/3,-1,1)*look*(1-rail)-rail*.92)*(1-this.drink)-this.glance)*.058
  this.flinch+=((this.startle>0?1:0)-this.flinch)*.14
  b.listen=-this.glance*.76
  const focus=this.listenTicks>0?clamp(-riderSide/Math.max(.7,this.gap*.28),-1,1):0
  h.listen+=(focus-h.listen)*.14
  if(this.listenTicks>0)this.listenTicks--
 }
 // Feed true hoof displacement to the player's stride solver. Accelerate and
 // collect before each halt. The outside verge leaves the centre clear to pass.
 private move(want:number,limit:number,h:RideState){
  const b=this.body
  const oldX=b.x,oldZ=b.z
  const remaining=limit-this.s
  const speed=Math.min(want,Math.sqrt(Math.max(0,remaining)*5.5))
  b.braking+=((speed<b.speed-1?1:0)-b.braking)*.1
  const v=approach(b.speed,speed,(speed<b.speed?3.45:2.7)/60)
  const dx=h.x-b.x,dz=h.z-b.z
  const inFront=Math.sin(b.yaw)*dx-Math.cos(b.yaw)*dz
  const across=Math.abs(Math.cos(b.yaw)*dx+Math.sin(b.yaw)*dz)
  const room=inFront>0&&across<1.08?Math.max(0,inFront-2.1):Infinity
  const ds=Math.min(v/60,Math.max(0,remaining),room)
  this.s+=ds
  const p=postRoad(this.s)
  const side=(h.x-p.x)*Math.cos(p.yaw)+(h.z-p.z)*Math.sin(p.yaw)
  const yieldSpace=this.gap<7&&side<-.6&&this.s<home-10&&Math.abs(this.s-scarf)>8
  this.lane=approach(this.lane,yieldSpace?-2.97:shoulder,ds*.34)
  const next=postRoad(this.s,this.lane)
  const angle=smoothAngle(next.yaw-b.yaw)
  b.turn+=(clamp(angle*8,-1,1)-b.turn)*.09
  b.yaw+=angle*.24
  b.x=next.x;b.z=next.z;b.y=land(b.x,b.z)
  const meters=Math.hypot(b.x-oldX,b.z-oldZ)
  b.speed=ds*60
  b.distance+=meters
  contacts(b,meters,this.events)
 }
 tick(h:RideState,call:boolean){
  const b=this.body
  this.events.length=0;this.voice=undefined;this.remaining=this.goal=undefined;this.canCall=false
  this.hint='';this.pace=1;this.gap=distance(h,b)
  if(this.listening&&this.gap>15){
   this.reunion=this.returned?900:0
   this.left=0
  }
  if(this.gap>80&&b.speed===0&&(!this.active||this.waiting)){
   this.greeted=false;this.met=false;this.settled=false;this.postTick=0;this.hold=0;this.left=this.cooldown=this.answerIn=this.listenTicks=0
   h.listen=0
   return
  }
  b.tick++;this.voiceAge++
  if(this.cooldown>0)this.cooldown--
  if(this.startle>0)this.startle--
  if(this.left>0)this.left--
  if(this.answerIn>0&&--this.answerIn===0){
   this.voice=this.stage==='home'?'greet':'answer'
   this.voiceAge=0;this.listenTicks=65
  }
  const d=this.gap,close=d<12,still=h.grounded&&Math.abs(h.speed)<.6
  const slow=h.grounded&&Math.abs(h.speed)<3
  let want=0,limit=this.s
  if(this.stage==='home'){
   if(d>28){this.greeted=this.settled=false}
   // No reward for this. Simply linger on a return visit with the horse
   // that brought her back. Wren rests her head and breathes with them.
   this.hold=d<3.6&&still&&!this.postTick&&this.store.p.mount===this.memory?.partner?this.hold+1:0
   if(this.hold>=255&&!this.settled&&!this.cooldown){
    this.settled=true;this.voice='greet';this.listenTicks=68
    this.say('Wren rests her nose beside '+this.partner+'. Neither seems ready to leave.',320)
   }
   this.canCall=close&&!this.cooldown
   if(d<13&&!this.greeted){
    this.greeted=true;this.reply(false);this.listenTicks=65
    const p=this.store.p
    if(p.homeRail?.lantern===p.mount){
     this.voice='brass'
     this.say('The little brass sun taps twice. Wren turns an ear toward '+p.names[p.mount]+'.')
    }else if(this.returned&&p.wood?.partner!==undefined)this.say('Nell · “I’m teaching Wren the road to the abbey. Will '+p.names[p.mount]+' come too?”')
    else if(this.returned)this.say('Nell lifts her hand. “I thought I recognised '+p.names[p.mount]+'.”')
    else this.say(p.mount===this.memory!.partner?
      'Two taps of brass. Wren remembers '+this.partner+'.':'Wren lifts her head at the sound of your approach.')
   }else if(this.canCall&&call&&(!homecoming(this.store.p)||this.returned&&!this.listening)){
    this.reply(true);this.say('Wren answers. For a moment the whole yard goes quiet.')
   }
   if(this.postTick&&++this.postTick===315){
    this.say('A letter in her bag · Read it in the Field map',310)
    this.postTick=0
   }
  }else if(this.stage==='stray'||this.stage==='listening'){
   const stray=this.stage==='stray'
   if(d<38&&!this.met){
    this.met=true;this.listenTicks=96;this.voice='brass'
    if(!this.memory)this.save(0)
    const side=(b.x-h.x)*Math.cos(h.yaw)+(b.z-h.z)*Math.sin(h.yaw)
    const direction=Math.abs(side)<.45?'ahead':side<0?'left':'right'
    this.say(stray?'Loose tack · '+direction+' · A mare without a rider':'Wren has stopped by a torn green scarf.',150)
   }
   if(this.met&&d<66)this.goal=b
   if(!stray&&d<14)this.pace=.15
   if(d<9&&Math.abs(h.speed)>5&&!this.startle){
    this.startle=80;this.voice='rustle';this.listenTicks=55
    this.say('She shies away · Come back at a walk',148)
   }
   if(stray&&this.startle&&this.s<clearing+3){want=1.7;limit=clearing+3}
   else if(stray&&b.speed>.01)limit=Math.min(clearing+3,this.s+1)
   this.canCall=close&&slow&&!this.startle&&!this.cooldown
   this.hold=this.canCall&&still?this.hold+1:0
   if(this.canCall&&(call||this.hold>=(this.store.p.settings.dwell?120:210))){
    this.stage=stray?'following':'together'
    this.pace=.35
    if(!stray)this.save(2)
    this.reply(call)
    this.say(stray?'Her tag reads “Wren”. Lead her along the green ribbons.':'A long breath. This time Wren stays beside you.',285)
   }else if(close){
    this.hint=this.canCall?(stray?'Neigh or wait quietly beside her':'Neigh or stay with Wren until she settles'):'Slow down beside her'
   }else if(this.met&&d<46)this.hint='Approach the mare gently'
  }else{
   const road=onRoad(h)
   const first=this.stage==='following'
   const ahead=road.s-this.s
   limit=first?scarf:home
   if(!this.waiting&&(d>29||road.off>14)){
    this.waiting=true;this.voice='brass';this.listenTicks=70
    this.say('Wren has stopped · Ride back to her',220)
   }
   if(this.waiting&&d<13&&road.off<9){
    this.waiting=false;this.reply(false)
    this.say('She waited for you.',175)
   }
   if(this.waiting){
    this.goal=d<100?b:undefined
    if(d<100)this.hint='Return to Wren · Or find her in the Field map'
   }else{
    const lead=!first&&this.s>=620
    if(lead&&!this.leading){
     this.leading=true;this.voice='brass';this.listenTicks=75
     this.say('Her ears prick up. She knows the way home.',247)
    }
    const nearStop=limit-this.s<32
    // Holding forward escorts at a trot. Sprint always overrides this soft pace.
    this.pace=(nearStop?clamp((limit-road.s)*.48,1.7,3.6):lead?7.5:first?5.1:5.7)/spec.gallop
    const crest=ease((this.s-252)/50)*(1-ease((this.s-336)/48))
    if(crest>.75&&!this.climbing){
     this.climbing=true;this.listenTicks=57;this.voice='brass'
     this.say('Two taps of brass. Wren has caught up.',180)
    }
    const offset=lead?7:first?-5+9*crest:2.6
    const target=Math.min(limit,road.s+offset)
    const delta=target-this.s
    if(delta>.09){
     const feed=clamp(h.speed*Math.cos(h.yaw-postRoad(road.s).yaw),0,8)
     want=clamp(feed+delta*.83,0,lead?10:8)
     if(delta<1&&feed<.2)want=Math.min(want,1)
    }
    if(nearStop&&ahead> -5&&limit-road.s<12)want=Math.max(want,2.2)
    this.goal=postRoad(Math.min(limit,road.s+28))
    this.remaining=Math.max(0,limit-road.s)
    if(first&&this.s>scarf-30)this.hint='A green scarf on the rail · Slow down here'
    if(this.s>=limit-.03&&b.speed<.4){
     if(first){
      this.stage='listening';this.save(1);this.met=true;this.startle=60
      this.voice='rustle';this.listenTicks=80;this.goal=b;this.remaining=undefined
      this.say('Wren freezes. That scarf carries the same seal as her bag.',202)
     }else if(d<12&&h.grounded){
      this.stage='home';this.save(3);this.postTick=1;this.greeted=true
      this.voice='home';this.voiceAge=0;this.cooldown=205;this.goal=undefined
      this.say('Saltwind · '+this.partner+' brought Wren home. A lamp is lit for you both.',310)
     }else {this.goal=b;this.remaining=undefined;this.hint='Come beside Wren at the lamp'}
    }
   }
  }
  this.atLatch(h,call,still)
  if(this.left&&d<60)this.hint=this.message
  this.move(want,limit,h)
  this.cues(h)
  if(this.listening||this.returned){
   const t=this.reunion,k=ease((t-60)/65)*(1-ease((t-830)/70))
   this.glance+=(.9-this.glance)*k
   this.drink*=1-k
   this.alert+=(1-this.alert)*k*(1-ease((t-325)/100))
   this.rest+=(1-this.rest)*k*ease((t-370)/95)
   b.listen=-this.glance*.76
  }
 }
}
