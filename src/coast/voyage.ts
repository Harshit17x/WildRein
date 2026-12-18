import {Watch,type Ride} from './watch.ts'
import {Bay,beach,ridge,spur,shutters,skiff} from './bay.ts'
import {clamp,type Point} from '../world/surface.ts'
import type {Save} from '../progress/save.ts'
import type {RideCommand} from '../input/actions.ts'
import type {RideState} from '../ride/horse.ts'

type Stop=[number,number]
const point=(x:number,s:number):Stop=>[x,s]
const range=(h:Point,[x,s]:Stop)=>Math.hypot(h.x-x,h.z+s)
export const lookout:Stop=[0,65]
export const wreck:Stop=[28,300]
export const quay:Stop=[0,0]
export const yard:Stop=[0,493]
const roads=(start:number,end:number,f:(s:number)=>number)=>Array.from({length:Math.floor((end-start)/4)+1},(_,i)=>point(f(start+i*4),start+i*4))
const sand=[...roads(65,286,beach),wreck]
const cliff=[...roads(65,270,spur),point(-65,283),point(-65,292),point(-61,298),point(-53,300),point(-42,300),point(-25,300),point(-6,300),point(12,300),wreck]
const upper=[...roads(65,496,ridge),...shutters]
export const routes={sand,cliff,upper}
export class Voyage{
 ground:Bay
 watch?:Watch
 get mount(){return this.watch?.trail?3:this.save.p.mount}
 select(mode?:Ride,resume=true){
  this.watch=mode?new Watch(mode,this.save,resume):undefined
  this.ground=new Bay(mode?mode!=='beach':this.book.high,mode==='bells')
  this.step=0;this.finish=-1;this.until=this.signal=0
  this.settled=false
 }
 step=0
 finish=-1
 hint=''
 until=0
 signal=0
 free=false
 settled=false
 readonly save:Save
 constructor(save:Save){
  this.save=save
  save.change(p=>{p.coast??={marks:0,post:0,high:false}})
  this.ground=new Bay(this.book.high)
 }
 get book(){return this.save.p.coast!}
 get flag(){return this.book.high?2:1}
 get done(){return this.book.lit!==undefined}
 get taken(){return !!(this.book.marks&this.flag)}
 get complete(){return this.book.marks===3}
 get route(){return this.complete?upper:this.book.high?cliff:sand}
 get landing(){
  if(this.watch)return this.watch.start
  const post=this.book.post
  if(post===2)return this.book.high?{x:-49,z:-300,yaw:Math.PI/2}:{x:28,z:-276,yaw:0}
  const [x,s]=post===3?yard:post===1?lookout:quay
  return {x,z:-s,yaw:0}
 }
 post(post:number){
  if(this.book.post!==post)this.save.change(p=>{p.coast!.post=post})
 }
 reset(post:number){
  if(this.watch)return
  this.post(post);this.step=this.until=this.signal=0;this.finish=-1
  this.free=this.done||post===2&&this.taken;this.settled=false
 }
 atFort(h:Point){
  return !this.watch&&this.save.p.sun?.step===5&&Math.hypot(h.x-14,h.z+46)<6.8
 }
 atFork(h:Point){return range(h,lookout)<14}
 atBoat(h:Point,radius=10){return Math.hypot(h.x-skiff.x,h.z+skiff.s)<radius}
 inspectBoat(h:RideState){
  if(this.watch)return false
  if(!this.atBoat(h)||!h.grounded||Math.abs(h.speed)>2)return false
  this.save.change(p=>{p.coast!.skiff??=p.mount})
  return true
 }
 atClue(h:Point){return range(h,wreck)<5.5}
 changeTide(h:RideState){
  if(this.watch)return false
  if(!this.atFork(h)||!h.grounded||Math.abs(h.speed)>2)return false
  this.save.change(p=>{p.coast!.high=!p.coast!.high;p.coast!.post=1})
  this.ground=new Bay(this.book.high)
  this.reset(1)
  return true
 }
 discover(h:RideState){
  if(this.watch)return false
  if(this.taken||!this.atClue(h)||!h.grounded||Math.abs(h.speed)>2)return false
  this.save.change(p=>{p.coast!.marks|=this.flag;p.coast!.post=2})
  this.free=true
  return true
 }
 message(s:string,tick:number,seconds=5){this.hint=s;this.until=tick+60*seconds}
 // Follow a short look-ahead along the selected trail. Manual steering and sprint always win.
 target(h:Point):Stop|undefined{
  if(this.free||this.done)return
  if(-h.z<55)return lookout
  if(!this.complete&&this.taken)return this.atFork(h)?lookout:undefined
  if(this.complete&&-h.z>=489)return shutters[this.step]
  const road=this.route
  let near=0,d=Infinity
  for(let i=0;i<road.length;i++){
   const gap=range(h,road[i])
   if(gap<d){near=i;d=gap}
  }
  while(near<road.length-1&&range(h,road[near])<10)near++
  return road[near]
 }
 guide(h:RideState,c:RideCommand){
  if(this.watch)return this.watch.guide(h,c)
  if(!c.drive||c.drive<0||c.steer||c.sprint||!this.save.p.settings.assist){this.settled=false;return}
  if(this.settled){c.drive=0;return}
  const q=this.target(h)
  if(!q)return
  const end=this.complete?undefined:this.taken?lookout:wreck
  const gap=end?range(h,end):Infinity
  if(gap<1.5){this.settled=true;c.drive=0;return}
  const a=Math.atan2(q[0]-h.x,h.z+q[1])-h.yaw
  const turn=Math.atan2(Math.sin(a),Math.cos(a))
  c.steer=clamp(turn*2.45-h.turn*.19,-1,1)
  const corner=this.book.high&&!this.complete&&h.x< -35&&h.z< -263||this.complete&&(h.z< -460||h.x< -215||h.z> -110)
  c.drive=Math.min(c.drive,Math.sqrt(6*gap)/12.5,corner?.51:1,clamp(1.1-Math.abs(turn)*1.25,0,1))
 }
 tick(h:RideState,prev:Point){
  this.signal=0
  if(this.watch)return this.watch.tick(h,prev)
  if(this.atFork(h)&&this.book.post!==1){
   this.post(1);this.signal=1
   this.message(this.complete?'Take the long ridge west · Follow the amber lamps':this.book.high?'High water · Left for the floating pier':'Low water · Right for the ribs of the wreck',h.tick)
  }
  if(this.atClue(h)&&this.book.post!==2)this.post(2)
  if(this.done||!this.complete)return
  if(range(h,yard)<13)this.post(3)
  for(const [i,[x,s]] of shutters.entries()){
   if(Math.abs(h.x-x)>4.6||(prev.z+s)*(h.z+s)>0||prev.z===h.z||prev.z===-s)continue
   if(i!==this.step){
    this.message('The latch holds · Ride through the gold light',h.tick,3)
    return
   }
   this.step++;this.signal=2;this.post(3)
   if(this.step===3){
    this.save.change(p=>{p.coast!.lit=p.mount;p.coast!.post=3})
    this.finish=h.tick;this.signal=3;this.settled=true
    this.message('The beam turns inland. Watch the hill beyond the tower.',h.tick,7)
   }else this.message(this.step===1?'One · The old chain stirs':'Two · A bell answers from the hill',h.tick,2)
   return
  }
 }
}

