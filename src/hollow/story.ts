import {Pursuit} from './pursuit.ts'
import type {Profile} from '../progress/profile.ts'
import type {Save} from '../progress/save.ts'
import type {RideState} from '../ride/horse.ts'
import type {RideCommand} from '../input/actions.ts'
import {clamp} from '../world/surface.ts'
import {abbey,lane,loopAt,pools,sideName,station,WoodLand} from './road.ts'

export type Memory={step:number,seen:number,keeps:number,partner?:number,waited?:boolean,coat?:boolean,best?:number}
export function validWood(p:Profile){
 const b=p.wood
 if(b===undefined)return true
 const bits=(n:number,max=7)=>Number.isInteger(n)&&n>=0&&n<=max
 return !!b&&bits(b.step,3)&&bits(b.seen)&&bits(b.keeps)&&
  (b.seen===2**b.step-1||b.step<3&&b.seen===2**(b.step+1)-1)&&
  (b.keeps&b.seen)===b.keeps&&
  (b.best===undefined||b.partner!==undefined&&bits(b.best,999999999)&&b.best>0)&&
  (b.partner===undefined?b.waited===undefined&&b.coat===undefined:
   b.step===3&&bits(b.partner,3)&&Array.isArray(p.owned)&&p.owned.includes(b.partner)&&
   typeof b.waited==='boolean'&&typeof b.coat==='boolean')
}
export const scraps=[
 '“I could hear my mother’s boot on the stair, long after the river took our house.”',
 '“She rode back into the flood. I thought she’d forgotten me.”',
 '“Thirteen small tracks went uphill. A single set came back down for me.”'
]
export const answers=[
 'The bellmaker remembers a rider stitching a green scarf.',
 'The ferryman heard a little girl calling from the abbey roof.',
 'A name under the hem · Ada, post rider. Nell’s mother.'
]
export class GhostRoad{
 readonly ground=new WoodLand()
 readonly save:Save
 run?:Pursuit
 hold=0
 choice=0
 fork=-1
 free=false
 chapel=0
 age=-1
 cue=''
 notice=''
 until=0
 missed=false
 constructor(save:Save){
  this.save=save
  if(!save.p.wood)save.change(p=>{p.wood={step:0,keeps:0,seen:0}})
 }
 get book(){return this.save.p.wood!}
 get done(){return this.book.partner!==undefined}
 get ready(){return this.fork>=0&&this.hold>=78}
 get canCall(){return this.chapel>=50&&this.age<0}
 private say(text:string,tick:number,duration=292){this.notice=text;this.until=tick+duration}
 reset(post=this.book.step){
  this.run=post===-2&&this.done?new Pursuit():undefined
  if(post===-2)post=-1
  this.choice=this.chapel=this.hold=this.until=0
  this.age=this.fork=-1;this.cue=this.notice='';this.missed=false
  return {x:0,z:post===-1?0:-station(post)+ (post===3?39:22),yaw:0}
 }
 choose(side:number){
  if(!this.ready||this.choice||Math.abs(side)!==1)return
  this.choice=side;this.cue='ride';this.until=0
 }
 // The guide steers only after a decision. Sprint and free riding bypass the stops.
 guide(h:RideState,c:RideCommand){
  if(this.run){
   if(this.save.p.settings.assist)this.run.guide(h,c)
   return
  }
  if(this.ready&&Math.abs(c.steer??0)>.5&&!this.choice){this.choose(Math.sign(c.steer!));c.steer=0}
  if(this.free||!this.save.p.settings.assist||c.sprint||!c.drive||c.drive<0)return
  const s=-h.z,i=loopAt(s),d=s-station(i)
  const side=d<257&&this.choice?this.choice:Math.sign(h.x)||1
  const x=side*lane(s)
  if(Math.abs(h.x-x)>7||Math.cos(h.yaw)<.28)return
  const next=d<20&&!this.choice?station(i):station(i+1)
  const left=next-s
  if(left> -4&&left<25&&next<=station(this.book.step)){
   const pace=Math.sqrt(Math.max(0,left)*8.6)
   c.drive=h.speed>pace+.3?-1:Math.min(c.drive,pace/12.5)
  }
  if(c.steer||h.speed<.3)return
  const look=5+h.speed*.42,dx=side*lane(s+look)-h.x
  const angle=Math.atan2(dx,look)-h.yaw
  c.steer=clamp(2*h.speed*Math.sin(angle)/Math.hypot(dx,look)/Math.min(1.484,8/h.speed),-1,1)
  if(d>15&&d<270)c.drive=Math.min(c.drive,.85)
 }
 tick(h:RideState,prev:RideState,call:boolean){
  const s=-h.z,still=h.grounded&&Math.abs(h.speed)<.6
  const fork=pools.findIndex(p=>Math.hypot(h.x,s-p.s)<6)
  this.cue=''
  if(this.run){
   const run=this.run
   this.cue=run.tick(h,prev)
   if(this.cue==='finish')this.save.change(p=>{p.wood!.best=Math.min(run.score,p.wood!.best??Infinity)})
   return
  }
  if(fork>=0&&fork!==this.fork){
   this.choice=this.hold=0
   this.fork=fork
  }
  if(this.fork>=0&&(s-station(this.fork)>253||s-station(this.fork)< -12)){
   this.fork=-1;this.choice=0
  }
  if(fork<0||!still)this.hold=0
  else if(fork<=this.book.step&&++this.hold===78){
   this.cue='mirror'
   this.save.change(p=>{p.wood!.seen|=1<<fork})
  }
  h.listen+=((this.ready?pools[fork].side*-.87:0)-h.listen)*.08
  for(const [i,p] of pools.entries()){
   const line=p.s+139
   if(-prev.z>=line||s<line||Math.abs(Math.abs(h.x)-p.width)>5.8)continue
   const bit=1<<i
   if(!(this.book.seen&bit))continue
   if(h.x*p.side<0){
    this.missed=this.book.step===i
    if(!(this.book.keeps&bit)){
     this.save.change(q=>{q.wood!.keeps|=bit})
     this.cue='scrap'
    }
    this.say(p.lost,h.tick);continue
   }
   if(this.book.step===i){
    this.missed=false;this.cue='gate'
    this.save.change(q=>{q.wood!.step++})
    this.say(answers[i],h.tick)
   }
  }
  this.chapel=this.book.step===3&&Math.hypot(h.x,s-abbey)<9&&still?this.chapel+1:0
  if(this.canCall&&call){
   this.age=0;this.cue='call'
   if(!this.done)this.save.change(p=>{
    Object.assign(p.wood!,{partner:p.mount,waited:this.chapel>=300,coat:false})
    p.xp+=80;p.gold+=45
   })
  }
  if(this.age>=0){
   this.age++
   if(this.age===95)this.cue='answer'
   if(this.age===370)this.cue='home'
   if(this.age>1080)this.age=-1
  }
 }
 get goal(){
  const i=this.book.step,p=pools[i]
  if(!p)return {x:0,z:-abbey}
  if(this.choice&&!this.missed&&this.fork===i)return {x:p.width*this.choice,z:-p.s-139}
  return {x:0,z:-p.s}
 }
 hint(h:RideState){
  const p=this.save.p,b=this.book,s=-h.z,i=b.step
  if(this.run)return this.run.hint(h)
  if(this.age>=0){
   if(this.age<105)return 'One set of hoofbeats. Then a smaller pair.'
   if(this.age<370)return 'Nell’s letter · “Mum came back for me. That’s her coat.”'
   if(this.age<690)return b.waited?'“You waited, too. The mare was afraid to leave the little one.”':'“See that grey mare? She carried us both. Her name was Morrow.”'
   return 'Bonewalker awakened · Nell’s map holds the last page and a moonlit coat'
  }
  if(this.chapel>177&&this.chapel<300)return 'A smaller shadow stirs · Wait with the mare or call now'
  if(this.chapel>=300)return 'The foal steps closer · Neigh to welcome them'
  if(this.chapel)return this.canCall?'A rider waits under the rose window · Neigh to answer':'Listen to the bells'
  if(this.ready&&!this.choice)return 'The rider turns '+sideName(pools[this.fork].side)+' in the water · Choose a road'
  if(this.fork>=0&&!this.choice&&this.fork<=i&&Math.abs(s-station(this.fork))<7)return 'Keep still · Let the ripples settle'
  if(h.tick<this.until)return this.notice
  if(this.fork>=0&&this.choice&&s-station(this.fork)>48&&s-station(this.fork)<108)return scraps[this.fork]
  if(this.missed||i<3&&s>station(i)+149)return 'The road circles back · Return to the last pool on Nell’s map'
  if(this.choice&&this.fork>=0&&s<station(this.fork)+139)return this.choice===pools[this.fork].side?'Follow the rider to the hanging bell':'A faint trail of letters · Find the other arch'
  if(this.done)return s>940?'Stop by the rose window to hear them again':'Hollowwood remembers '+p.names[b.partner!]+' · Search the other arches for keepsakes'
  if(i===3)return 'Ride north · Halt before the rose window at Saint Orra’s'
  if(s>station(i)+6)return 'You passed the reflection · Return to the pool'
  if(s>station(i)-32)return 'Halt between the lanterns before the water'
  if(s<20)return p.cup?.returnHorse!==undefined?'Nell · “Remember those boots? Listen for a second pair.”':'A green ribbon on the gate · “When the roads fork, trust the puddles.”'
  return 'Follow the lanterns north to '+pools[i].name
 }
}
