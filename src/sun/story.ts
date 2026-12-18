import {RainRide,validRain,type RainMemory} from './rain.ts'
import type {Profile} from '../progress/profile.ts'
import type {Save} from '../progress/save.ts'
import type {RideCommand} from '../input/actions.ts'
import type {RideState} from '../ride/horse.ts'
import {gaitFor,strideLength} from '../ride/stride.ts'
import {clamp,ease} from '../world/surface.ts'
import {Desert,posts,stops,sideRoad,trail} from './road.ts'

export type SunBook={rain?:RainMemory,step:number,letters:number,duet?:number,partner?:number,guest?:'nell'|'rider',together?:boolean,vault?:boolean,wear?:boolean}
export function validSun(p:Profile){
 const b=p.sun
 if(b===undefined)return true
 if(!b||!validRain(p)||!Number.isInteger(b.step)||b.step<0||b.step>5||!Number.isInteger(b.letters)||b.letters<0||b.letters>7)return false
 if(b.duet!==undefined&&(!Number.isInteger(b.duet)||b.duet<0||b.duet>3))return false
 if(b.step<5)return [b.duet,b.partner,b.guest,b.together,b.vault,b.wear].every(x=>x===undefined)
 return Number.isInteger(b.partner)&&Array.isArray(p.owned)&&p.owned.includes(b.partner!)&&
  (b.guest==='nell'||b.guest==='rider')&&typeof b.together==='boolean'&&
  typeof b.vault==='boolean'&&typeof b.wear==='boolean'&&(!b.wear||b.vault)
}
export const calls=[901,986,1090]
export const entries=[
 '“I left our lunch tin at the abbey. Someone kept filling it. Every Thursday.”',
 'A scratch under the lid. “Kit used to cut apples like that. One long curl.”',
 'In Kit’s hand. “Nell, I left the second spoon in case you came back.”',
 '“I went on Thursdays too. We kept missing each other by an hour.”',
 'The stallion carries a note. “Supper at sundown. I’ll stay this time. — Kit”'
]
export class SunRoad{
 readonly ground=new Desert()
 below?:RainRide
 herd=0
 branch=-1
 private forkStart=0
 private position=0
 atWell=false
 get track(){return this.below?.ground??this.ground}
 takeBranch(){
  if(this.branch<0)return
  this.detour=this.branch;this.forkStart=this.position;this.free=false;this.branch=-1
 }
 readonly save:Save
 free=false
 detour=-1
 hold=0
 signal=''
 note=''
 until=0
 friend=856
 speed=0
 stride=0
 shared=0
 lights=0
 get invitation(){return this.done&&!!this.book.rain?.gift&&!this.replay&&!this.below&&this.hold>48&&!this.lights}
 get lanternCount(){return 4+3*stops.filter((_,j)=>this.book.letters&1<<j).length}
 supper=0
 replay=false
 next=0
 replies=0
 asking=false
 get escort(){return this.book.step===4||this.replay}
 get askingNow(){return this.asking&&this.escort}
 age=0
 constructor(save:Save){
  this.save=save
  if(!save.p.sun)save.change(p=>{p.sun={step:0,letters:0}})
 }
 get book(){return this.save.p.sun!}
 get done(){return this.book.step===5}
 get goal(){return posts[Math.min(this.book.step,4)]}
 get sunHand(){
  // Pause on the correct mark on the second pass. No reaction deadline.
  const aim=this.goal.side
  const t=Math.max(0,this.hold-55)
  if(t<240)return -1.5+t/80
  if(t<300)return 1.5
  return Math.max(aim,1.5-(t-300)/65)
 }
 get aligned(){return this.hold>55&&Math.abs(this.sunHand-this.goal.side)<.39}
 get ready(){return !this.done&&this.hold>=55&&(this.book.step>=3||this.aligned)}
 get meeting(){return this.book.step===4&&this.ready&&this.friend>=1164.88}
 route(s:number){
  if(this.detour<0)return trail(s)
  return trail(s)+(sideRoad(s,this.detour)-trail(s))*ease((s-this.forkStart)/38)
 }
 reset(i:number){
  this.replay=this.done&&i===-2;this.replies=this.next=0;this.asking=false
  this.lights=this.supper=0;this.hold=this.until=this.speed=this.age=this.stride=this.shared=0
  this.signal='';this.detour=this.branch=-1;this.forkStart=0;this.atWell=false;this.herd=0
  this.below=undefined
  if((i===-3||i===-4)&&this.book.rain){
   this.below=new RainRide(this.save,i===-4)
   return {x:0,z:-this.below.last,yaw:0}
  }
  // A recovery during the paired ride must not skip the entire escort.
  const s=i===-5?(this.escort?posts[3].s:203):i===-6?128:this.replay||i===4&&this.escort?posts[3].s:i<0?0:posts[Math.min(i,4)].s-29
  this.friend=this.escort?Math.max(856,s+9):this.done?1165:856
  const x=trail(s)
  this.ground.storm=0
  return {x,z:-s,yaw:Math.atan2(trail(s+1)-x,1)}
 }
 guide(h:RideState,c:RideCommand){
  if(this.below){this.below.guide(h,c);return}
  if(this.free||!this.save.p.settings.assist||!c.drive||c.drive<0||c.sprint||c.steer)return
  const s=-h.z,d=this.goal.s-s
  if(Math.abs(h.x-this.route(s))>9||Math.cos(h.yaw)<.2)return
  if((!this.done||this.replay||this.supper>0)&&d> -5&&d<26){
   const pace=Math.sqrt(Math.max(0,d)*8.6)
   c.drive=h.speed>pace+.3?-1:Math.min(c.drive,pace/12.5)
  }else if(this.escort){
   c.drive=Math.min(c.drive,clamp(.63+(this.friend-s-9)*.04,.36,.96))
  }else c.drive=Math.min(c.drive,.86)
  if(h.speed<.2)return
  const look=4.8+h.speed*.38,dx=this.route(s+look)-h.x
  const a=Math.atan2(dx,look)-h.yaw
  c.steer=clamp(2*h.speed*Math.sin(a)/Math.hypot(dx,look)/Math.min(1.484,8/h.speed),-1,1)
 }
 private remember(h:RideState,text:string){
  this.note=text;this.until=h.tick+310
 }
 tick(h:RideState,call:boolean){
  this.signal=''
  if(this.below){this.below.tick(h);return}
  const s=-h.z,p=this.goal,i=this.book.step
  const still=h.grounded&&Math.abs(h.speed)<.55&&Math.hypot(p.x-h.x,p.s-s)<5
  this.hold=still?this.hold+1:0
  this.ground.storm=ease((s-310)/108)*ease((880-s)/100)*(1-.57*ease(this.hold/90))
  this.position=s
  this.branch=this.detour!==-1||this.escort?-1:posts.findIndex((q,j)=>j<3&&j<i&&!(this.book.letters&1<<j)&&s>q.s+2&&s<stops[j].s-64&&Math.abs(h.x-trail(s))<8)
  this.atWell=!this.escort&&s>150&&s<268&&Math.abs(h.x-trail(s))<34
  if(this.atWell){
   if(!this.book.rain){
    this.save.change(q=>{q.sun!.rain={opened:false}})
    this.signal='herd'
   }
   this.herd++
  }else if(s<125||s>305)this.herd=0
  const turn=this.atWell?.83:i<3?p.side:i===3?.85:-.44
  h.listen+=((this.hold||this.atWell?turn:0)-h.listen)*.08
  if(this.done&&!this.replay&&s>1120)this.supper++
  if(this.lights){
   this.lights++
   if(this.lights===233||this.lights===480)this.signal='reply'
   if(this.lights>=1010)this.lights=0
  }else if(this.invitation&&call){
   this.lights=1;this.signal='open'
   if(this.book.rain!.lamp===undefined)this.save.change(p=>{p.sun!.rain!.lamp=p.mount})
  }
  if(this.escort){
   this.age++
   const gap=this.friend-s
   const together=Math.abs(h.x-trail(s))<10&&gap<20
   const pace=this.age<94?0:gap<0?13:together?7.1:0
   this.speed+=clamp(Math.min(pace,Math.sqrt(Math.max(0,1165-this.friend)*6))-this.speed,-.095,.072)
   const slope=(trail(this.friend+1)-trail(this.friend-1))*.5
   this.friend=Math.min(1165,this.friend+this.speed/(60*Math.hypot(1,slope)))
   this.stride+=this.speed/60/strideLength(this.speed,gaitFor(this.speed,'rest'))
   if(gap>=2&&gap<=16&&together&&h.speed>2)this.shared++
   if(this.age===62)this.signal='answer'
   // One response per pennant, even when the rider holds the key or turns back.
   const flag=calls[this.next]
   if(s>flag+19){
    this.next++;this.asking=false
   }else if(s>=flag-14&&together&&gap>=-9){
    if(!this.asking){this.signal='answer';this.asking=true}
    else if(call){
     this.replies++;this.next++;this.asking=false;this.signal='reply'
     this.remember(h,'A note in harmony · '+this.replies+' / 3')
    }
   }else this.asking=false
   if(this.replay&&this.hold>=55&&this.friend>=1164.88){
    this.replay=false;this.signal='reply'
    this.save.change(d=>{d.sun!.duet=Math.max(this.replies,this.book.duet??0)})
    this.remember(h,'Evening duet · '+this.replies+' / 3   ·   Best '+this.book.duet+' / 3')
   }
  }
  if(this.detour>=0&&s>stops[this.detour].s+90)this.detour=-1
  stops.forEach((q,j)=>{
   if(!(this.book.letters&1<<j)&&Math.hypot(q.s-s,sideRoad(q.s,j)-h.x)<6){
    this.save.change(d=>{d.sun!.letters|=1<<j})
    this.remember(h,q.text);this.signal='letter'
   }
  })
  if(i>=4||!still)return
  if(this.hold===55)this.signal='shade'
  if(i<3&&this.hold===55+(p.side+1.5)*80-30)this.signal='mark'
  if(!call)return
  if(!this.ready){
   this.signal='early';this.remember(h,'The note falls away · Wait for the bright mark')
   return
  }
  this.save.change(d=>{d.sun!.step++})
  this.signal=i===3?'friend':'open'
  this.remember(h,entries[i+1]);this.hold=0
 }
 seat(h:RideState,guest:'nell'|'rider'){
  if(!this.meeting||Math.hypot(h.x,h.z+1160)>5)return false
  this.save.change(p=>{
   Object.assign(p.sun!,{step:5,duet:this.replies,partner:p.mount,guest,together:this.shared>=880,vault:false,wear:false})
   p.gold+=55;p.xp+=95
  })
  this.speed=0
  this.remember(h,guest==='nell'?'Nell · “Kit saved me the big spoon. All those years.”':'Nell · “Leave the lamp up. There’s always one more coming.”')
  return true
 }
 hint(h:RideState){
  const s=-h.z,i=this.book.step,p=this.goal
  if(this.below)return this.below.hint(h)
  if(this.askingNow)return 'He calls across the sand · Neigh back now'
  if(this.meeting)return 'Kit has set two bowls · Who gets the second spoon?'
  if(i<4&&this.ready)return i===3?'His ears turn · Neigh to call the stallion':p.mark+' aligned · Neigh to hold the light'
  if(this.hold&&!this.done){
   if(i===4)return 'Wait for the stallion at the table'
   if(this.hold<55||i===3)return 'Stay still in the shade · Listen'
   return (this.signal==='early'||h.tick<this.until?'Wait · ':'')+'Neigh when the shadow reaches the '+p.mark.toLowerCase()
  }
  if(this.lights&&s>1120){
   if(this.lights<233)return 'Nell · “Our first winter after the flood, I was late to the well.”'
   if(this.lights<480)return '“My pail had a hole. Mum stood in line all over again.”'
   if(this.lights<712)return '“I thought that extra hour was for the animals. It was for me.”'
   const name=this.save.p.names[this.book.rain!.partner!]
   return this.book.letters===7?'Thirteen lights for thirteen foals · A winter star answers in the north':name+' brought the water home · Each blue letter carries three more lights'
  }
  if(h.tick<this.until)return this.note
  if(this.replay)return this.hold?'Wait for the stallion at the table':'Evening duet · Answer each call with a neigh · '+this.replies+' / 3'
  if(this.done&&this.book.rain?.gift&&this.supper>90&&this.supper<545&&s>1130){
   return this.book.rain.gift==='spring'?'Nell · “I know those little hoofprints. Look who followed you.”':'Kit · “Smell that? The first mint in the garden since the flood.”'
  }
  if(this.invitation)return this.book.rain?.lamp===undefined?'Kit offers a paper lantern · Neigh to hear Nell’s last memory':'Neigh to send the paper lanterns up again'
  if(this.done&&this.supper<620&&s>1130)return this.book.together?'Nell · “You kept him company. Stay for one more story?”':'Kit lifts the lamp · “I saved a place for you, too.”'
  if(this.atWell&&this.detour===-1)return this.book.rain?.gift?'The spring still runs · Follow the herd to race the water':'The calf found a dry well · Explore the hidden waterway'
  if(this.branch>=0)return 'A blue ribbon leads off the road · Take the letter trail'
  if(this.detour!==-1)return 'Ride through the blue arch · Look for a folded letter'
  if(this.done)return this.book.vault?'The evening post · Explore the blue arches for letters':'A key under the bowl · Visit the fort on the sea chart'
  if(s>p.s+6)return 'You passed the shade · Return from the sun chart'
  if(p.s-s<36)return i===4?'Halt by the bowls under the lanterns':'Halt beneath the blue awning'
  if(i===4)return this.friend<s-9?'The stallion is behind · Slow to let him catch up':'Keep his pace · Neigh back when he calls'
  if(s<41)return this.save.p.wood?.partner!==undefined?'Nell · “Remember the tin at Saint Orra’s? Look under the lid.”':'Nell · “Someone’s been leaving supper on the old post road.”'
  if(s>370&&s<825)return 'Follow the lit stones through the sand · Rest in the next shade'
  return i?entries[i]: 'Follow the brass posts to the first shadow clock'
 }
}
