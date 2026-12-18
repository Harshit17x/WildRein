import {matchPace,togetherTicks} from '../progress/cup.ts'
import {Trace} from './trace.ts'
import {StartingCall} from './call.ts'
import {clearance} from '../ride/rhythm.ts'
import {stepHorse,type RideEvent} from '../ride/horse.ts'
import type {RideCommand} from '../input/actions.ts'
import {clamp} from '../world/surface.ts'
import {route,circuit,crossing,finish,gates,obstacles,point,station} from './course.ts'
import {entrant,judge,compare,resetAtGate,recoveryNeeded,type Entry} from './rules.ts'
import {Brain,guide,nextEffort} from './opponent.ts'

export type Result={place:number,order:number[],times:number[],distances:number[],ticks:number,clean:number,xp:number,passes:number}
export class Sprint {
 cupRival=0
 pairedTicks=0
 paceGap?:number
 readonly trace=new Trace()
 readonly call=new StartingCall()
 tour=false
 seed:number
 pack=Array.from({length:6},(_,id)=>entrant(id))
 order=[...this.pack]
 brains:Brain[]
 tick=-180
 player=this.pack[0]
 result?:Result
 assisted=true
 events:RideEvent[][]=this.pack.map(()=>[])
 passes=[0,0]
 private positions=new Set<number>()
 constructor(seed:number,tour=false){
  this.tour=tour;if(tour)this.tick=0
  this.trace.write(0,this.player.s,this.player.d,0,false,false)
  this.seed=seed
  this.brains=this.pack.map(e=>new Brain(e,seed))
  this.order.sort(compare)
 }
 get place(){return this.order.indexOf(this.player)+1}
 get gate(){return gates[this.player.next]}
 recover(e:Entry=this.player){
  if(isFinite(e.time)||this.tick<=0||this.result||e.delay>0)return
  resetAtGate(e)
  const b=this.brains[e.id];b.target=e.d;b.held=0;b.action=-1;b.command={}
 }
 private move(e:Entry,command:RideCommand){
  const {h,id}=e,events=this.events[id]
  Object.assign(e.prev,h)
  if(e.delay){e.delay--;return}
  if(isFinite(e.time)&&h.speed<.01)return
  if(isFinite(e.time))command={drive:e.s<finish+21?.54:-1,steer:guide(e,(e.id-3)*2.32)}
  if(e.penalty){command={...command,drive:Math.min(.6,command.drive??0),sprint:false};e.penalty--}
  stepHorse(h,command,circuit,events,id?1:this.call.drive(this.tick,h,command))
  if(isFinite(e.time)){
   e.s+=h.speed/60
   return
  }
  const o=nextEffort(e)
  judge(e,this.tick)
  if(o&&crossing(o.gate,e.prev,h)>=0){
   e.lastEffort=obstacles.indexOf(o)
   if(Math.abs(e.d)>station(o.s).w-1.15||route===2&&o.s===577&&e.d< -3.4)return
   const clear=o.duck?h.grounded&&h.duck>.72:!h.grounded&&h.y-o.gate.y>.48
   if(clear){
    e.clears++
    const hit=clearance(h,o.duck)
    events.push({type:'clear',foot:o.label,surface:'dirt',speed:h.speed,tick:h.tick})
    if(hit.tier==='perfect')events.push({type:'perfect',foot:o.label,surface:'dirt',speed:h.speed,tick:h.tick})
   }
   else {h.speed*=.56;h.brushed=.48;e.misses++;e.penalty=56;events.push({type:'brush',foot:o.label,surface:'dirt',speed:h.speed,tick:h.tick})}
  }
  if(e.s>e.peak+.35){e.peak=e.s;e.stale=0}else e.stale++
  if(recoveryNeeded(e)||(id&&e.stale>170))this.recover(e)
 }
 step(command:RideCommand){
  for(const list of this.events)list.length=0
  if(this.result)return
  if(++this.tick<=0){
   this.call.prepare(this.tick,this.player.h,command,this.events[0])
   return
  }
  const e=this.player
  if(this.assisted){
   const w=station(e.s).w
   e.lane=clamp(e.lane+(command.steer??0)*(e.h.balance?.106:.086),-w+.15,w-.15)
   command={...command,steer:guide(e,e.lane)}
  }else e.lane=e.d
  if(this.tour){
   this.move(e,command)
   if(isFinite(e.time)){e.h.speed=0;e.h.turn=0}
   return
  }
  if(this.tick%6===1)for(const other of this.order){
   if(other.id)this.brains[other.id].plan(other,this.pack,this.tick,this.seed)
  }
  for(const r of this.pack){
   const cmd=r.id?this.brains[r.id].command:command
   this.move(r,cmd)
   if(r.id)cmd.jump=false
  }
  this.separate()
  if(this.cupRival&&this.pairedTicks<togetherTicks&&matchPace(this))this.pairedTicks++
  this.trace.write(this.tick,e.s,e.d,e.h.vy,!e.h.grounded,e.h.duck>.45,e.h.cycle,!!e.delay)
  this.order.sort(compare)
  for(const r of this.pack.slice(1)){
   const delta=e.s-r.s
   if(delta< -2.4)this.positions.add(r.id)
   if(delta>2.4&&this.positions.delete(r.id)&&e.s>4&&!r.delay){
    this.passes[e.d<r.d?0:1]++;e.passed++
   }
  }
  if(isFinite(e.time)){
   const place=this.place
   this.result={place,ticks:e.time,order:this.order.map(r=>r.id),times:this.pack.map(r=>r.time),distances:this.pack.map(r=>Math.max(0,finish-r.s)),clean:e.clears,xp:50,passes:e.passed}
  }
 }
 private separate(){
  // Resolve side contact on the same cross-section, never advance a horse towards a gate.
  for(let pass=0;pass<3;pass++)for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
   const a=this.pack[i],b=this.pack[j],gap=Math.abs(a.s-b.s)
   if(gap>2.9||a.delay||b.delay||isFinite(a.time)||isFinite(b.time))continue
   const need=1.2*Math.sqrt(1-(gap/2.9)**2)-Math.abs(a.d-b.d)
   if(need<=0)continue
   const push=Math.sign(b.d-a.d||1)*need
   const adjust=(r:Entry,n:number)=>{
    const w=station(r.s).w+1.25
    r.d=clamp(r.d+n,-w,w)
    const p=point(r.s,r.d)
    r.h.x=p.x;r.h.z=p.z
   }
   if(a.id)adjust(a,-.5*push)
   adjust(b,a.id?.5*push:push)
  }
 }
}
