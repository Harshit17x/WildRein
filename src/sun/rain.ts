import type {Profile} from '../progress/profile.ts'
import type {Save} from '../progress/save.ts'
import type {RideCommand} from '../input/actions.ts'
import type {RideState} from '../ride/horse.ts'
import {Course,clamp,type Point,type Obstacle} from '../world/surface.ts'

export type RainMemory={opened:boolean,best?:number,gift?:'spring'|'garden',partner?:number,lamp?:number}
export function validRain(p:Profile){
 const b=p.sun?.rain
 if(b===undefined)return true
 if(!b||typeof b.opened!=='boolean')return false
 if(b.lamp!==undefined&&(p.sun?.step!==5||!b.gift||!Number.isInteger(b.lamp)||!Array.isArray(p.owned)||!p.owned.includes(b.lamp)))return false
 if(b.best===undefined)return b.partner===undefined&&b.gift===undefined
 if(!b.opened||!Number.isSafeInteger(b.best)||b.best<1||b.best>999999999)return false
 if(b.gift===undefined)return b.partner===undefined
 return (b.gift==='garden'||b.gift==='spring')&&Number.isInteger(b.partner)&&Array.isArray(p.owned)&&p.owned.includes(b.partner!)
}
export const sluices=['Moon','Star','Sun']
export const order=[1,0,2]
export const lock=102,launch=128,line=478,pool=513
export const hurdles=[181,247,324,389,444]
export const currentTicks=1720
export const seconds=(n:number)=>(n/60).toFixed(1)+' s'
export const channel=(s:number)=>s<128||s>478?0:14*Math.sin((s-128)*Math.PI/175)**3
export const depth=(s:number)=>-s*.026

// A walled causeway above a pair of channels. Keep collision independent of render quality.
export class Waterway extends Course{
 readonly jungle=true
 readonly cistern=true
 flow=0
 locked=true
 private walls:Obstacle[]=[]
 constructor(){
  super()
  this.walls.push({x1:-11,x2:11,z1:16,z2:18,kind:'wall'},{x1:-11,x2:11,z1:-529,z2:-527,kind:'wall'})
  for(let s=-20;s<540;s+=2){
   const u=channel(s+1)
   for(const k of [-1,1])this.walls.push({x1:u+6*k-1,x2:u+6*k+1,z1:-s-2,z2:-s,kind:'wall'})
  }
 }
 private closed:Obstacle[]=[{x1:-7,x2:7,z1:-118,z2:-116,kind:'wall'}]
 override sweep(a:Point,b:Point,r:number,j=false){
  return this.locked&&super.sweep(a,b,r,j,this.closed)||super.sweep(a,b,r,j,this.walls)
 }
 override sampleSupport(x:number,z:number){
  const wet=-z>launch&&-z<this.flow
  return {height:depth(-z),normal:{x:0,y:.99966,z:-.02599},material:wet?'water' as const:'wood' as const,valid:true,layer:'deck'}
 }
}

export class RainRide{
 readonly ground=new Waterway()
 readonly save:Save
 hold=0
 note=0
 pattern=0
 signal=''
 message=''
 until=0
 release=0
 next=0
 ticks=0
 faults=0
 result=0
 after=0
 last=0
 chime=0
 constructor(save:Save,restart=false){
  this.save=save
  this.ground.locked=restart||!this.memory.opened
  this.last=this.ground.locked?0:lock
  this.release=this.ground.locked?0:90
 }
 get memory(){return this.save.p.sun!.rain!}
 get solving(){return this.ground.locked&&this.hold>=42}
 get arrived(){return !!this.result&&this.hold>=42}
 get target(){return this.ground.locked?lock:pool}
 get flash(){return this.pattern>0&&this.pattern<=180&&(this.pattern-1)%60<42?order[Math.floor((this.pattern-1)/60)]:-1}
 get flow(){return this.ticks?Math.min(526,launch+(line-launch)*(this.ticks+this.after)/currentTicks):launch}
 private say(t:number,text:string,n=188){this.until=t+n;this.message=text}
 guide(h:RideState,c:RideCommand){
  if(!this.save.p.settings.assist||!c.drive||c.drive<0||c.steer||Math.cos(h.yaw)<.1)return
  const s=-h.z,d=this.target-s
  if(d<34&&d> -5){
   c.sprint=false
   const v=Math.sqrt(Math.max(0,d)*8)
   c.drive=h.speed>v+.3?-1:Math.min(c.drive,v/12.5)
  }
  if(h.speed<.2)return
  const look=4+h.speed*.4,dx=channel(s+look)-h.x
  c.steer=clamp(2*h.speed*Math.sin(Math.atan2(dx,look)-h.yaw)/Math.hypot(dx,look)/Math.min(1.484,8/h.speed),-1,1)
 }
 choose(k:number,h:RideState){
  if(this.solving){
   if(k===3){this.pattern=0;this.note=0;this.until=0;return}
   this.chime=k
   if(order[this.note]!==k){
    this.say(h.tick,'A hollow knock · Look for '+sluices[order[this.note]]+' next')
    this.signal='miss';return
   }
   this.until=0;this.signal='note';this.note++
   if(this.note<3)return
   this.ground.locked=false;this.hold=0;this.pattern=0;this.signal='release'
   if(!this.memory.opened)this.save.change(p=>{p.sun!.rain!.opened=true})
   this.say(h.tick,'Nell · “See the crooked line? Mum let me carve an extra hour.”',260)
  }else if(this.arrived&&!this.memory.gift&&(k===0||k===1)){
   this.save.change(p=>{
    Object.assign(p.sun!.rain!,{gift:k?'garden':'spring',partner:p.mount})
    p.gold+=32;p.xp+=60
   })
   this.signal='gift'
   this.say(h.tick,k?'Nell · “I’ll grow mint for Kit. We used to argue over the last leaf.”':'Nell · “There. The little one can reach the water now.”',360)
  }
 }
 tick(h:RideState){
  const s=-h.z,prev=this.last
  this.last=s
  this.hold=h.grounded&&Math.abs(h.speed)<.55&&Math.abs(s-this.target)<5?this.hold+1:0
  if(this.ground.locked){
   if(this.solving){
    if(this.pattern<200)this.pattern++
    if(this.flash>=0&&this.pattern%60===1){this.chime=this.flash;this.signal='note'}
    h.listen+=((this.flash===-1?0:(this.flash-1)*.61)-h.listen)*.1
   }
   return
  }
  h.listen*=.92
  this.release=Math.min(90,this.release+1)
  if(this.result){this.after++;this.ground.flow=this.flow;return}
  if(!this.ticks&&s<launch)return
  this.ticks++
  this.ground.flow=this.flow
  const gate=hurdles[this.next]
  if(prev<gate&&s>=gate){
   const low=this.next%2===1
   if(low?h.duck>.4&&h.grounded:!h.grounded&&h.y-depth(s)>.16){
    this.signal='clear';this.say(h.tick,low?'Under the sail · Clear':'Over the reeds · Clear',85)
   }else{
    this.faults++;this.signal='miss';h.speed*=.45
    this.say(h.tick,'The braid broke · Keep riding',92)
   }
   this.next++
  }
  if(s>=line&&prev<line&&this.next===hurdles.length){
   this.result=this.ticks;this.signal='finish'
   if(!this.memory.best||this.result<this.memory.best)this.save.change(p=>{p.sun!.rain!.best=this.result})
   this.say(h.tick,(this.result<=currentTicks?'You beat the current':'The river arrived first')+' · '+seconds(this.result)+' · '+this.faults+' brushed',260)
  }
 }
 hint(h:RideState){
  const s=-h.z
  if(this.solving){
   if(h.tick<this.until)return this.message
   if(this.pattern<=180)return 'Watch the three lights · '+(this.flash>=0?sluices[this.flash]:'Listen')
   return 'Repeat the lights · '+order.map((v,i)=>(i<this.note?'✓ ':'')+sluices[v]).join('  ›  ')
  }
  if(this.arrived&&!this.memory.gift)return '“For anyone who came too late.” · Where should it flow first?'
  if(h.tick<this.until)return this.message
  if(this.arrived)return 'The water runs again · Return by the sun chart or ride again'
  if(s>this.target+5)return 'Turn back to the brass circle · Recover to try again'
  if(this.ground.locked)return s>68?'Halt in the brass circle · Watch the sluices':'Three stars in the dark · Follow the water to the sealed gate'
  if(this.result)return 'Stop at the fountain · A fourth line in Ada’s handwriting'
  if(!this.ticks)return 'Cross the blue line to race the current · Jump reeds and duck sails'
  const gap=hurdles[this.next]-s
  if(gap<31){
   const duck=this.next%2===1
   return (duck?'Duck':'Jump')+(gap/Math.max(1,h.speed)<(duck?.73:.55)?' now':' in '+Math.ceil(gap)+' m')
  }
  return (this.next===5?'Last stretch':this.next+' / 5 crossings')+' · '+(this.flow>s?'Current ahead':'You lead')+' · '+seconds(this.ticks)
 }
}
