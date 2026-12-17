import type {RideCommand} from '../input/actions.ts'
import {fenceRuns,trailX,clamp,ease} from '../world/surface.ts'
import type {RideState} from '../ride/horse.ts'

const end=fenceRuns[1][1]
export const post={x:trailX(end)+6.6,z:-end}
export class OakVisit{
 guided=false
 hold=0
 age=Infinity
 caption=''
 // Only the explicit ride from the rail follows the outside of the pool.
 // Steering, reversing or sprinting releases the guide immediately.
 guide(h:RideState,c:RideCommand):RideCommand{
  if(c.sprint||c.jump||(c.drive??0)<0||Math.abs(c.steer??0)>.18||h.z<post.z||Math.abs(h.yaw)>1){
   this.guided=false
   return c
  }
  const remaining=h.z-post.z-2.5
  const target=4.65*ease((-h.z-2)/30)-1.1*ease((-h.z-43)/14)
  const steer=clamp((Math.atan2(target-h.x,8)-h.yaw)*1.8-h.turn*.16,-1,1)
  const pace=remaining<.15?0:Math.min(.76,Math.sqrt(6*remaining)/12.5)
  return {...c,steer,drive:Math.min(c.drive??0,pace)}
 }
 reset(){this.guided=false;this.hold=0;this.age=Infinity;this.caption=''}
 step(h:Pick<RideState,'x'|'z'|'speed'|'grounded'>,seeking:boolean){
  this.caption=''
  this.age+=1/60
  if(!seeking){this.hold=0;return false}
  const d=Math.hypot(h.x-post.x,h.z-post.z)
  const close=d<4.7&&h.x<post.x
  this.hold=close&&Math.abs(h.speed)<.45&&h.grounded?this.hold+1:0
  if(close)this.caption=this.hold>0?'Two brass taps  ·  Wait here…':'Green ribbon  ·  Come to a stop'
  else if(d<13)this.caption='Green ribbon  ·  Stop by the last post'
  return this.hold===120
 }
}
