import {B,clamp,deckW} from '../world/surface.ts'
import {survey} from '../world/land.ts'
import type {RideState} from './horse.ts'

export class Lookout {
 start=-1
 seen=false
 age=Infinity
 reset(){this.start=-1;this.seen=false;this.age=Infinity}
 update(h:RideState,yaw:number){
  const s=-h.z
  const enter=this.start<0&&h.speed>0&&Math.cos(h.yaw)>.65&&Math.abs(h.x)<deckW&&s>B-18&&s<B+9
  if(enter)this.start=h.tick
  this.age=this.start<0?Infinity:(h.tick-this.start)/60
  const aim=Math.atan2(survey.arch.x-h.x,survey.arch.s-s)
  if(this.age<5&&Math.cos(aim-h.yaw-yaw)>Math.cos(.24))this.seen=true
  h.listen=clamp(this.age*9,0,1)*clamp((.79-this.age)*5,0,1)
  return enter
 }
 caption(h:RideState){
  if(this.age>3.3||Math.abs(h.z+B)>22)return ''
  return this.seen?'Bell Arch  ·  One note is missing':'Two bell notes  ·  Look left'
 }
}
