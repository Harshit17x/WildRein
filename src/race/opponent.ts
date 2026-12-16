import {clamp} from '../world/surface.ts'
import {finish,lap,laps,station,wrap,obstacles} from './course.ts'
import type {Entry} from './rules.ts'
import type {RideCommand} from '../input/actions.ts'

export const riders=[
 {name:'You',mount:'Sienna',silk:0xfbc677,trim:0x423026,style:'Free rein',pace:12.5,kick:0},
 {name:'Nia',mount:'Sorrel',silk:0xd73729,trim:0xffe9be,style:'Fast starter',pace:12.31,kick:20},
 {name:'Tomas',mount:'Coal',silk:0x11738a,trim:0xd3eeea,style:'Corner specialist',pace:12.34,kick:417},
 {name:'Liv',mount:'Fable',silk:0xf0ae22,trim:0x313044,style:'Gap hunter',pace:12.33,kick:638},
 {name:'Idris',mount:'Juniper',silk:0x286041,trim:0xfde4af,style:'Late charge',pace:12.39,kick:1119},
 {name:'Mara',mount:'Tempest',silk:0x573699,trim:0xffcc72,style:'All-rounder',pace:12.46,kick:890}
]
export const noise=(seed:number)=>{const x=Math.sin(seed*12.9898+78.233)*43758.5453;return (x-Math.floor(x))*2-1}
export function guide(e:Entry,lane:number){
 const {h,s,d}=e,v=Math.max(3,Math.abs(h.speed))
 const line=station(s),ahead=station(s+v*.22)
 const yaw=line.yaw+Math.atan2(clamp((lane-d)*1.48,-3.4,3.4),v)
 const curve=ahead.bend*v/Math.max(.75,1-d*ahead.bend)
 return clamp((wrap(yaw-h.yaw)*3.9+curve)/Math.min(1.484,8/v),-1,1)
}
export function nextEffort(e:Entry){
 return obstacles.find((o,i)=>i>e.lastEffort&&o.s>=e.s-.55)
}
const secondLap=[0,45,353,555,1020,884]
export class Brain {
 target=0
 held=0
 decision=0
 action=-1
 command:RideCommand={}
 reaction:number
 pace:number
 kick:number
 nerve:number
 constructor(e:Entry,seed:number){
  const n=seed*103+e.id*997,bio=riders[e.id]
  this.target=e.d
  this.reaction=Math.round(6+6*noise(n+1))
  this.pace=bio.pace+.135*noise(n+2)
  this.kick=bio.kick+27*noise(n+3)
  this.nerve=noise(n+4)
 }
 plan(e:Entry,pack:Entry[],tick:number,seed:number){
  const {id,h,s,d}=e,v=h.speed
  const cmd=this.command
  cmd.jump=false;cmd.duck=false
  if(tick<this.reaction||e.delay)return
  const aim=station(s+v*1.25+8)
  const risk=noise(seed+id*47+Math.floor((s+3*id)/76))
  let pace=Math.min(12.5,this.pace+.14*risk+.08*Math.sin(s*.031+id))
  let bend=0
  for(let ahead=0;ahead<=36;ahead+=4){
   const f=station(Math.max(4,s+ahead))
   bend+=f.bend
   const safe=Math.sqrt(f.limit*f.limit+Math.max(0,ahead-4)*8)
   pace=Math.min(pace,safe*(.92+.034*this.nerve))
  }
  // A wide set-up for Tomas, late inside challenge for Liv. Mara waits for a clean exit.
  const cut=clamp(bend*24,-1,1)
  let want=(id===2?clamp((station(s+6).bend*2-aim.bend)*180,-1,1):cut)*3.1
  want+=risk*(id===3?1.2:.55)+Math.sin(id*5)*.95
  const attack=id===5?(s>30&&s<105||s>this.kick&&s<this.kick+98):s>this.kick&&s<this.kick+163
  // Millwheel's second circuit used to be a long coast. Each rider has a
  // preferred passing stretch. No access to player position, result or rubber band.
  const drive=lap+secondLap[id]+this.nerve*13
  const secondWind=laps===2&&s>drive&&s<drive+(id===5?149:id===4?126:112)
  const kick=(attack||secondWind)&&h.stamina>.1
  if(kick&&pace>11&&Math.abs(bend)<.18)pace=18.06
  if(this.held>0)this.held--
  let best=Infinity,chosen=this.target
  const limit=aim.w-1
  for(let offset=-4;offset<=4;offset++){
   const lane=offset*limit/4
   let cost=Math.abs(lane-want)*.42+Math.abs(lane-this.target)*(this.held?2.3:.53)+Math.abs(lane-d)*.14
   for(const b of pack){
    if(b===e||b.delay||isFinite(b.time))continue
    const ahead=b.s-s
    if(ahead< -6||ahead>20)continue
    const closing=pace-b.h.speed
    const near=Math.min(Math.abs(ahead),Math.abs(ahead-closing*1.35))
    const gap=Math.min(Math.abs(b.d-lane),Math.abs(b.lane-lane))
    const across=(b.d-d)*(b.d-lane)<=0
    if(Math.abs(ahead)<3.8&&(gap<1.55||across))cost+=36+18*(1.6-gap)
    if(ahead>0&&near<8&&gap<1.85)cost+=(9-near)*(2-gap)*(id===3?2.1:1.3)
    if(ahead>0&&ahead<9&&across)cost+=4
   }
   if(cost<best){best=cost;chosen=lane}
  }
  if(s>17&&s<finish-32&&Math.abs(chosen-this.target)>.48){
   this.target=chosen;this.held=id===3?6:13
  }
  e.lane=this.target
  for(const b of pack){
   if(b===e||b.delay||isFinite(b.time))continue
   const gap=b.s-s
   if(gap<=0||gap>10)continue
   if(Math.abs(b.d-d)<1.36&&gap<3.7+Math.max(0,v-b.h.speed)*.85){
    pace=Math.min(pace,Math.max(0,b.h.speed+(gap-3.6)*1.1))
   }
  }
  if(isFinite(e.time))pace=0
  cmd.sprint=pace>12.5
  cmd.drive=pace===0||v>pace+1.3?-1:Math.min(1,pace/12.5)
  cmd.steer=guide(e,e.lane)
  const o=nextEffort(e)
  if(o&&o.s!==this.action){
   const eta=(o.s-s)/Math.max(1,v)
   // A crowded approach can provoke a genuinely late response.
   const boxed=pack.some(b=>b!==e&&b.s>s&&b.s-s<6&&Math.abs(b.d-d)<2.7)
   const late=boxed&&noise(seed*773+o.s+id*11)>.54
   if(eta<(late?.15:.476+this.nerve*.042+risk*.029)&&v>4){
    cmd.jump=!o.duck;cmd.duck=o.duck;this.action=o.s
   }
  }
  this.decision++
 }
}
