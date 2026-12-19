import {clearance} from './rhythm.ts'
import {efforts,pool,overhead,split,railHeight,terrain} from '../world/surface.ts'
import type {RideEvent,RideState} from './horse.ts'

type Effort=typeof efforts[number]
function result(h:RideState,o:Effort,type:'clear'|'brush'|'splash',events:RideEvent[]){
 events.push({type,tick:h.tick,foot:o.id,speed:h.speed,surface:h.surface})
 if(type==='clear'){
  const hit=clearance(h,o.id==='oak'||o.id==='canvas')
  if(hit.tier==='perfect')events.push({type:'perfect',tick:h.tick,foot:o.id,speed:h.speed,surface:h.surface})
  return
 }
 h.speed*=type==='splash'?.65:.72
 h.brushed=.48
 h.flow=0
}

// A volume for the puddle, a crossing plane for each flexible obstacle.
// A folded rider still needs the horse's feet on the ground.
export function passEfforts(h:RideState,x:number,z:number,events:RideEvent[]){
 const dz=z-h.z,dir=Math.sign(dz)
 const water=Math.abs(h.z+pool.s)<=pool.depth &&
   ((h.x-pool.x)/pool.width)**2+((h.z+pool.s)/pool.depth)**2<=1
 if(water){
  if(!h.inPool){h.wet=false;h.poolDir=0}
  if(h.grounded&&!h.wet){h.wet=true;result(h,pool,'splash',events)}
  if((z+pool.s)*dir>0&&(h.z+pool.s)*dir<=0)h.poolDir=dir
 }else if(h.inPool&&!h.wet&&h.poolDir*(h.z+pool.s)<0){
  result(h,pool,'clear',events)
 }
 h.inPool=water
 if(!dz)return
 for(const o of overhead){
  if((z+o.s)*dir<=0||(h.z+o.s)*dir>0)continue
  const crossingX=x+(h.x-x)*(z+o.s)/dz
  if(Math.abs(crossingX-o.x)>o.width)continue
  result(h,o,h.grounded&&!h.gather&&h.duck>=.75?'clear':'brush',events)
 }
 const exit=split.s+dir*.54
 if((z+exit)*dir>0&&(h.z+exit)*dir<=0&&Math.abs(h.x-split.x)<split.width&&
    !h.grounded&&h.y-terrain(h.x,h.z)>railHeight&&!h.refusal)result(h,split,'clear',events)
}

export function approach(h:RideState){
 const ahead=Math.cos(h.yaw)
 if(h.brushed>0||h.speed<.2||Math.abs(ahead)<.2||!h.grounded||h.gather)return
 for(const o of efforts){
  const distance=(h.z+o.s)/ahead
  if(distance<=0||distance>Math.min(37,Math.max(17,h.speed*2.25)))continue
  if(Math.abs(h.x+Math.sin(h.yaw)*distance-o.x)>o.width)continue
  const duck=o.id==='oak'||o.id==='canvas'
  const label={oak:'Low branch',canvas:'Mill canvas',rail:'Split rail',pool:'Rain pool'}[o.id]
  // Leave landing room on the uphill return even if the rider acts on the first tick.
  // On the uphill return a fast horse lands sooner relative to the rail.
  const jumpTime=o.id==='pool'?Math.min(.61,.765-pool.depth/h.speed):h.sprinting||h.speed>13?.63:.67
  const now=distance/h.speed<=(duck?.90:jumpTime)
  return {id:o.id,label,duck,now,distance}
 }
}
