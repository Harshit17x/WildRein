import {Chase} from './chase.ts'
import * as T from 'three'
import {clamp} from '../world/surface.ts'
import type {RideState} from '../ride/horse.ts'
export class RiderCamera {
 camera=new T.PerspectiveCamera(62,1,.045,960)
 mode=0
 comfort=false
 fov=62
 zoom=true
 yaw=0
 pitch=0
 low=0
 bob=0
 private chase=new Chase()
 private height=NaN
 private speed=0
 private lookX=0
 private lookY=0
 look(dx:number,dy:number){
  this.lookX=clamp(this.lookX+dx,-1.64,1.64)
  this.lookY=clamp(this.lookY-dy,-.59,.78)
 }
 center(){this.lookX=this.lookY=0}
 reset(){
  this.chase.reset();this.center();this.yaw=this.pitch=this.speed=0;this.height=NaN
 }
 update(h:RideState,elapsed:number,racing=h.racing){
  const a=1-Math.exp(-14*elapsed),cam=this.camera
  this.yaw+=(this.lookX-this.yaw)*a
  this.pitch+=(this.lookY-this.pitch)*a
  this.low+=((this.mode===1?1:0)-this.low)*(1-Math.exp(-8*elapsed))
  if(!isFinite(this.height))this.height=h.y
  this.height+=(h.y-this.height)*(1-Math.exp(-(h.grounded?19:36)*elapsed))
  this.speed+=(Math.abs(h.speed)-this.speed)*(1-Math.exp(-4*elapsed))
  if(this.mode===2&&!h.rear){
   this.bob=this.chase.follow(cam,h,elapsed,this.yaw,this.pitch,this.fov,this.speed,this.comfort,this.zoom,racing)
   return
  }
  this.chase.reset()
  const phase=h.cycle*Math.PI*2
  const motion=this.comfort?0:Math.min(1,this.speed/7)
  this.bob=motion===0?0:motion*(.017*Math.sin(phase-.63)+.006*Math.sin(phase*2+.2))
  const landing=(this.comfort?0:1)*h.landing*Math.sin((.36-h.landing)*14)*.065
  const tuck=h.duck*h.duck*(3-2*h.duck)
  const reach=tuck*(this.comfort?0:.16)
  // On an uphill duck the smoothed eye height can lag behind the saddle.
  // Keep the grips visible over the mane, including in the lower seat.
  const eye=this.height+2.35-this.low*.23+this.bob-landing-tuck*(.47-.16*this.low)
  cam.position.set(h.x+reach*Math.sin(h.yaw),Math.max(eye,h.y+1.89-.012*this.low),h.z-reach*Math.cos(h.yaw))
  const arch=!this.comfort&&h.river?clamp((-h.z-81)/19,0,1)*Math.max(0,Math.cos(h.yaw+this.yaw))*.41:0
  cam.rotation.set(-.128+arch+this.pitch+motion*.0055*Math.sin(phase-.9),-h.yaw-this.yaw,0,'YXZ')
  if(h.rear){
   // One stationary trackside view keeps the entire silhouette and planted feet in frame.
   const s=Math.sin(h.yaw),c=Math.cos(h.yaw)
   cam.position.set(h.x+3.72*c+2.38*s,h.y+1.00,h.z+3.72*s-2.38*c)
   cam.lookAt(h.x,h.y+1.30,h.z)
   const fov=Math.min(84,48/Math.min(1,cam.aspect))
   if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
   return
  }
  const fov=this.fov+(this.zoom&&!this.comfort?3*Math.max(0,this.speed-8)/10:0)
  if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}
 }
}
