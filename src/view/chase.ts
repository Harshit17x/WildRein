import type {PerspectiveCamera} from 'three'
import {clamp,ease,overhead,world,terrain,obstacles as valley} from '../world/surface.ts'
import {courseHeight,obstacles,wrap} from '../race/course.ts'
import type {RideState} from '../ride/horse.ts'

import {buildings,ground} from '../discovery/ford.ts'

const tall=valley.filter(o=>o.kind==='trunk')
const river=buildings.map(([x,z,w,d])=>({x1:x-w,x2:x+w,z1:z-d,z2:z+d,kind:'trunk' as const}))

// Measure from the plane itself so either direction of travel and repeated laps work.
function clearance(h:RideState,racing:boolean,reach:number){
 let distance=Infinity
 if(racing){
  for(const o of obstacles){
   if(!o.duck)continue
   const g=o.gate,x=h.x-g.x,z=h.z-g.z
   if(Math.abs(x*g.dz-z*g.dx)<g.w+3)distance=Math.min(distance,Math.abs(x*g.dx+z*g.dz))
  }
 }else if(!h.river&&!h.jungle){
  for(const o of overhead)if(Math.abs(h.x-o.x)<o.width+3)distance=Math.min(distance,Math.abs(h.z+o.s))
 }
 return ease((distance-reach-1)/8)
}

export class Chase {
 private angle=NaN
 private height=0
 private bank=0
 private arm=1
 reset(){this.angle=NaN}
 follow(cam:PerspectiveCamera,h:RideState,dt:number,yaw:number,pitch:number,fov:number,speed:number,comfort:boolean,zoom:boolean,racing:boolean){
  const fresh=!Number.isFinite(this.angle)
  const blend=(rate:number)=>fresh?1:1-Math.exp(-dt*rate)
  if(fresh){this.angle=h.yaw;this.height=h.y;this.arm=1}
  this.angle+=wrap(h.yaw-this.angle)*(comfort?1:blend(8))
  this.height+=(h.y-this.height)*blend(h.grounded?12:4)
  this.bank+=(clamp(h.turn,-1,1)-this.bank)*blend(6)
  const heading=this.angle+yaw,s=Math.sin(heading),c=Math.cos(heading)
  const pace=comfort?0:ease(speed/15),phase=h.cycle*Math.PI*2
  const rush=zoom&&!comfort?ease((speed-7)/12):0
  const lens=fov+5*rush
  if(Math.abs(cam.fov-lens)>.01){cam.fov=lens;cam.updateProjectionMatrix()}
  const scale=clamp(.601/Math.tan(fov*Math.PI/360),.79,1.32)
  const reach=(5.13+.32*rush)*scale*Math.max(1,.88/cam.aspect)
  const room=clearance(h,racing,reach)
  const impact=comfort?0:h.landing*.33*Math.sin((.36-h.landing)*19)
  const shiver=comfort?0:Math.max(h.brushed,h.refusal)*.037*Math.sin(h.tick*.87)
  const bounce=pace&&h.grounded?pace*(.031*Math.sin(phase-.72)+.009*Math.sin(2*phase)):0
  const side=(.92+.24*(1-room)+.22*this.bank*pace+.025*pace*Math.sin(phase)+shiver)*Math.min(1,cam.aspect)
  const dx=c*side-s*reach,dz=s*side+c*reach
  // Compress against solid scenery, then let the arm extend smoothly on exit.
  const hit=racing?null:h.jungle?h.jungle.sweep(h,{x:h.x+dx,z:h.z+dz},.24,true):world.sweep(h,{x:h.x+dx,z:h.z+dz},.24,true,h.river?river:tall)
  const limit=hit?.time??1
  this.arm=Math.min(limit,this.arm+(limit-this.arm)*blend(4))
  const lift=(1-this.arm)*3.1
  const rise=clamp(1.47*scale-pitch*3,-.8,3.25)
  const cx=h.x+dx*this.arm,cz=h.z+dz*this.arm
  const groundY=racing?courseHeight(cx,cz):h.river?ground(cx,cz):h.jungle?.sampleSupport(cx,cz).height??terrain(cx,cz)
  const baseY=this.height+1.63+.14*room+rise*room+lift+bounce-impact
  const y=Math.max(baseY,groundY+.45)
  cam.position.set(cx,y,cz)
  const aim=this.height+1.65+.35*(h.y-this.height)+.045*pace
  const tilt=Math.atan2(aim-y+bounce*.68-impact*.5,reach*this.arm)
  cam.rotation.set(tilt,-heading+side*.044,-.019*this.bank*pace+shiver*.32,'YXZ')
  return bounce
 }
}
