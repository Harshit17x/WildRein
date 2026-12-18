import {B,clamp,pool,world} from '../world/surface.ts'
import {horse,stepHorse,type RideEvent,type RideState} from './horse.ts'

// Once homeward on the bridge the road runs straight to the arch. The
// companion takes their own line, shortens their stride and can wait at the pool.
export class HomePair{
 id=0
 body=horse()
 prev=horse()
 events:RideEvent[]=[]
 met=false
 jumped=false
 near=0
 get together(){return this.near>=120}
 tick(h:RideState,id:number){
  this.events.length=0
  if(!id){this.id=0;this.near=0;return false}
  if(this.id!==id){
   this.id=id;this.met=this.jumped=false;this.near=0
   const side=h.x>0?-1:1
   this.body=horse(2.15*side,Math.min(-8,Math.max(-B+8,h.z+5)),Math.PI)
   this.body.y=world.sampleSupport(this.body.x,this.body.z).height
  }
  const b=this.body,dz=b.z-h.z,gap=Math.hypot(b.x-h.x,dz)
  Object.assign(this.prev,b)
  const hello=!this.met&&gap<35
  if(hello)this.met=true
  if(gap<8&&b.speed>2&&h.speed>2)this.near++
  const lead=Math.min(4.6,1.4+.26*Math.abs(h.speed))
  const approach=Math.max(0,-h.speed*Math.cos(h.yaw))
  const desired=this.met&&Math.abs(h.x)<9?approach+(lead-dz)*.61+Math.max(0,approach-b.speed)*.46:0
  const pace=clamp(desired,0,Math.sqrt(Math.max(0,3-b.z)*11))
  const jump=!this.jumped&&b.speed>4&&-b.z>pool.s&&-b.z-pool.s<.47*b.speed
  this.jumped||=jump
  stepHorse(b,{drive:pace<b.speed-1?-1:Math.min(1,pace/12.5),jump,sprint:pace>13.2&&b.speed<pace},world,this.events)
  b.listen=Math.sign(h.x-b.x)*clamp((12-gap)/8,0,1)*(.7+.27*Math.cos(b.tick*.042))
  return hello
 }
}
