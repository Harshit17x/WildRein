import type {RideState} from '../ride/horse.ts'
import type {RideCommand} from '../input/actions.ts'
import {clamp} from '../world/surface.ts'
import {abbey,lane,loopAt,pools} from './road.ts'

export function line(s:number){return lane(s)*pools[loopAt(s)].side}
export const rails=pools.map(p=>p.s+139)
const along=[0]
for(let i=1;i<=abbey;i++)along.push(along[i-1]+Math.hypot(1,line(i)-line(i-1)))
export const time=(ticks:number)=>(ticks/60).toFixed(1)+' s'
export class Pursuit{
 ticks=0
 gates=0
 faults=0
 result=''
 get score(){return this.ticks+this.faults*180}
 get target(){return Math.round(along[abbey]/11.93*60)}
 get ghost(){
  const d=this.ticks/this.target*along[abbey]
  let lo=0,hi=abbey
  while(hi-lo>1){
   const mid=(lo+hi)>>1
   if(along[mid]<d)lo=mid
   else hi=mid
  }
  return Math.min(abbey,lo+(d-along[lo])/(along[hi]-along[lo]))
 }
 guide(h:RideState,c:RideCommand){
  if(this.result||!c.drive||c.drive<0||c.steer||h.speed<.2)return
  const look=5+.43*h.speed,dx=line(-h.z+look)-h.x
  const angle=Math.atan2(dx,look)-h.yaw
  c.steer=clamp(2*h.speed*Math.sin(angle)/Math.hypot(dx,look)/Math.min(1.484,8/h.speed),-1,1)
 }
 tick(h:RideState,prev:RideState){
  if(this.result||!this.ticks&&h.speed<=0)return ''
  const s=-h.z
  this.ticks++
  if(Math.abs(h.x-line(s))>6.8||s< -4){
   this.result='The trail faded · Retry from Nell’s map'
   return 'lost'
  }
  const rail=rails[this.gates]
  if(s>=rail&&-prev.z<rail){
   if(Math.abs(h.x-line(rail))>5.5){
    this.result='Missed the arch · Retry from Nell’s map'
    return 'lost'
   }
   this.gates++
   if(h.grounded){this.faults++;return 'fault'}
   return 'gate'
  }
  if(s>=abbey&&this.gates===3){
   this.result=(this.score<=this.target?'Beat the rider':'The rider arrived first')+' · '+time(this.score)+' · '+this.faults+' missed'
   return 'finish'
  }
  return ''
 }
 hint(h:RideState){
  if(this.result)return this.result
  if(!this.ticks)return 'Ride to start · Stay on the ghost road and jump the three silver rails'
  const gap=rails[this.gates]+h.z
  if(gap>0&&gap<32)return gap/Math.max(1,h.speed)<.56?'Jump now':'Silver rail · Jump in '+Math.ceil(gap)+' m'
  return this.gates+'/3 arches · '+time(this.score)+' / '+time(this.target)+' · '+(this.ghost+h.z>0?'Rider ahead':'You lead')
 }
}
