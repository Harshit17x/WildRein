import {beach,ridge,bellX,bells} from './bay.ts'
import {clamp,type Point} from '../world/surface.ts'
import type {RideCommand} from '../input/actions.ts'
import type {RideState} from '../ride/horse.ts'
import type {Save} from '../progress/save.ts'

export type Ride='beach'|'ridge'|'bells'
export const titles={beach:'Beacon Run · Sand',ridge:'Beacon Run · Ridge',bells:'Tidewalker · The sounding road'}
export const clockText=(t:number)=>Math.floor(t/3600)+':'+(Math.floor(t/60)%60).toString().padStart(2,'0')+'.'+Math.floor(t%60*100/60).toString().padStart(2,'0')
export const echoes=[
 'One note. A name on the rim. “Sorrel.”',
 'Two low notes. The next bell says “Mare unknown.”',
 'A small hoof beside a larger one. They came together.',
 'A strand of green wool leads up to the pool.',
 'A mare answers from the far side of the cove.'
]
const marks={beach:[65,145,216,298,368,437,496],ridge:[65,114,168,224,282,340,396,450,496],bells}
export const lightTime={beach:41.5*60,ridge:66*60}
const gap=(p:Point,q:Point)=>Math.hypot(p.x-q.x,p.z-q.z)
export function course(mode:Ride){
 const axis=mode==='bells'?bellX:mode==='ridge'?ridge:beach
 const start=mode==='bells'?116:0
 let length=0
 const path=Array.from({length:marks[mode].at(-1)!-start+1},(_,i)=>{
  const s=start+i,x=axis(s)
  if(i)length+=Math.hypot(1,x-axis(s-1))
  return {x,z:-s,yaw:Math.atan((axis(s+1)-axis(s-1))/2),d:length,i}
 })
 const gates=marks[mode].map(s=>path[s-start])
 return {path,gates,length}
}
type Course=ReturnType<typeof course>
export class Watch{
 readonly mode:Ride
 readonly road:Course
 readonly save:Save
 next=0
 ticks=0
 count=0
 wait=0
 split=0
 result=''
 sound=0
 missed=false
 passed=0
 d=0
 index=0
 finishTick=0
 answeredAt=-1
 answering=false
 constructor(mode:Ride,save:Save,resume=true){
  this.save=save;this.mode=mode;this.road=course(mode)
  if(this.trail){
   const n=save.p.coast?.bells??0
   if(resume)this.next=Math.min(n,bells.length-1)
   this.index=this.start.i
  }else this.count=180
 }
 get trail(){return this.mode==='bells'}
 get start(){return this.road.gates[this.next-1]??this.road.path[0]}
 get gate(){return this.road.gates[this.next]}
 get limit(){return this.mode==='bells'?0:lightTime[this.mode]}
 get light(){return this.limit?Math.min(1,this.ticks/this.limit)*this.road.length:0}
 get lead(){return this.d-this.light}
 get spot(){
  let lo=0,hi=this.road.path.length-1
  while(lo<hi){
   const m=(lo+hi)>>1
   if(this.road.path[m].d<this.light)lo=m+1
   else hi=m
  }
  return this.road.path[lo]
 }
 get aim(){
  if(!this.gate)return
  if(this.missed)return this.road.path[this.gate.i-9]
  return this.road.path[Math.min(this.gate.i,this.index+(this.trail?7:11))]
 }
 guide(h:RideState,c:RideCommand){
  if(this.count>0){
   if(this.count===180&&(c.drive??0)<=0&&!c.sprint){c.drive=0;c.steer=0;c.jump=false;return}
   c.drive=0;c.steer=0;c.jump=c.sprint=false
   this.count--
   return
  }
  if(this.result){
   if(!c.steer&&h.tick-this.finishTick<190){c.drive=h.speed>1?-1:0;c.sprint=false}
   return
  }
  if(this.trail){
   c.sprint=false
   if(c.drive&&c.drive>0)c.drive=Math.min(.63,c.drive)
  }
  const target=this.aim
  if(!target||!this.save.p.settings.assist||c.steer||(!c.sprint&&(!c.drive||c.drive<=0)))return
  const a=Math.atan2(target.x-h.x,h.z-target.z)-h.yaw
  const turn=Math.atan2(Math.sin(a),Math.cos(a))
  const left=gap(h,this.gate)
  let pace=clamp(1.3-Math.abs(turn)*1.6,0,1)
  if(this.trail){
   if(left<5.5){
    // Slow just short of the bell. Look across the pool instead of circling the stop.
    const look=this.next===4?Math.atan2(96-h.x,h.z+420):this.gate.yaw+.16
    const angle=look-h.yaw
    c.steer=clamp(Math.atan2(Math.sin(angle),Math.cos(angle))*2-h.turn*.18,-1,1)
    c.drive=left<4.8?0:.15
    return
   }
   pace=Math.min(pace,Math.sqrt(5*(left-4))/12.5,.63)
  }
  if(this.mode==='ridge'&&(h.z< -453||h.z< -42&&h.z> -95||Math.abs(h.z+282)<46))pace=Math.min(pace,.70)
  if(this.missed)pace=Math.min(pace,.48)
  if(!this.trail&&left<8&&!this.missed&&this.next+1<this.road.gates.length){
   const ahead=this.road.path[this.gate.i+6]
   const b=Math.atan2(ahead.x-h.x,h.z-ahead.z)-h.yaw
   c.steer=clamp(Math.atan2(Math.sin(b),Math.cos(b))*2.7-h.turn*.18,-1,1)
  }else c.steer=clamp(turn*2.7-h.turn*.18,-1,1)
  if(pace<1)c.sprint=false
  c.drive=Math.min(c.drive??1,pace)
 }
 tick(h:RideState,prev:Point){
  this.sound=0
  this.answering=this.answeredAt>=0&&(h.tick-this.answeredAt===118||h.tick-this.answeredAt===222)
  if(this.result)return
  if(this.count){
   if(this.count===179||this.count===120||this.count===60)this.sound=1
   return
  }
  this.ticks++
  if(this.ticks===1&&!this.trail)this.sound=2
  const {path,gates}=this.road,g=this.gate
  const start=this.start.i
  let best=Infinity
  for(let i=start;i<=g.i;i++){
   const delta=gap(h,path[i])
   if(delta<best){best=delta;this.index=i}
  }
  this.d=path[this.index].d
  if(this.trail){
   const near=gap(h,g)<5
   this.wait=near&&h.grounded&&Math.abs(h.speed)<1.15?this.wait+1:0
   h.listen=near?Math.sin(this.ticks*.051)*.65:0
   if(this.wait<78)return
   this.wait=0;this.next++;this.sound=3;this.split=this.ticks
   if((this.save.p.coast!.bells??0)<this.next)this.save.change(p=>{p.coast!.bells=this.next})
   if(this.next===gates.length){
    this.result='The mare without a name';this.finishTick=h.tick;this.sound=4
   }
   return
  }
  // Signed crossing of each flag plane. Nobody can skip a flag or finish backwards.
  const sin=Math.sin(g.yaw),cos=Math.cos(g.yaw)
  const along=(q:Point)=>(q.x-g.x)*sin-(q.z-g.z)*cos
  const side=(q:Point)=>(q.x-g.x)*cos+(q.z-g.z)*sin
  const before=along(prev),after=along(h)
  this.missed=after>0
  if(before>0||after<=0||Math.abs(side(prev)+(side(h)-side(prev))*(-before/(after-before)))>4.65)return
  this.missed=false;this.next++;this.sound=2;this.split=this.ticks
  this.passed=Math.round((g.d/this.road.length*this.limit-this.ticks)/6)/10
  if(this.next<gates.length)return
  const mode=this.mode,old=this.save.p.coast![mode]
  const bestTime=!old||this.ticks<old
  if(bestTime)this.save.change(p=>{p.coast![mode]=this.ticks})
  this.finishTick=h.tick;this.sound=4
  this.result=(this.ticks<=this.limit?'Beat the light':'The light came first')+' · '+clockText(this.ticks)+(bestTime?' · New best':'')
 }
 reply(h:RideState){
  if(!this.trail||!this.result)return
  this.answeredAt=h.tick
  this.save.change(p=>{p.coast!.heard=true})
 }
}

