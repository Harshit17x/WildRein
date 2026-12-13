import {B,F,M,trailX,efforts} from '../world/surface.ts'
import {horse,type RideState,type RideEvent} from './horse.ts'
export const stages=[B,F,M,F,B,0]
export class Trail {
 next=0
 private clears=new Set<string>()
 get clean(){return this.clears.size}
 reset(){this.next=0;this.complete=false;this.clears.clear()}
 credit(e:RideEvent,h:RideState){
  if(this.complete||e.type!=='clear'||h.speed<=0)return
  const leg=this.next>=3?1:0
  if(Math.cos(h.yaw)*(leg?-1:1)<=0)return
  const stage=efforts.findIndex(o=>o.id===e.foot)
  // Rail clearance is credited after the waypoint changes, on the far face.
  const expected=leg?[5,4,4,3]:[0,1,2,2]
  if(this.next!==expected[stage])return
  this.clears.add(leg+'-'+e.foot)
 }
 complete=false
 advance(h:RideState){
  if(this.complete)return ''
  const target=stages[this.next],dx=Math.abs(trailX(target)-h.x)
  if(dx>(target===B?4.5:18))return ''
  if((this.next<3?-1:1)*(h.z+target)<0)return ''
  if(this.next===5){this.complete=true;return 'Home   ·   '+this.clean+' / 8 clean passes'}
  this.next++
  return this.next===3?'At the mill   ·   Slow down and turn left for home':''
 }
 recover(){
  const s=[0,F-43,F+24,F+45,B+41,B-22][this.next]
  const dir=this.next<3?1:-1
  const yaw=Math.atan2(trailX(s+dir*14)-trailX(s),dir*14)
  return horse(trailX(s),-s,yaw)
 }
}
