import type {Save} from '../progress/save.ts'
import type {RideCommand} from '../input/actions.ts'
import {horse,stepHorse,type RideState,type RideEvent} from '../ride/horse.ts'
import {clamp} from '../world/surface.ts'
import {distance,type JungleLand} from './land.ts'
import {bends,checkpoints,length,locate,station,steering,through} from './deliveryRoad.ts'

export type Run='duel'|'practice'|'return'
export const seconds=(ticks:number)=>(ticks/60).toFixed(2)+' s'
export const known=(mask:number)=>!!(mask&16)
const brake={drive:-1}
const lane=1.38
function set(h:RideState,ground:JungleLand,s:number,d:number,reverse=false,rolling=false){
 const p=station(s,d,reverse),support=ground.sampleSupport(p.x,p.z)
 Object.assign(h,horse(p.x,p.z,p.yaw),{y:support.height,surface:support.material,jungle:ground,speed:rolling?9:0})
}

// Both runners advance on the same clock. Sorrel's line and decisions never
// depend on the player's progress. Only her gaze and ears respond to company.
export class Delivery{
 private save:Save
 private ground:JungleLand
 mode?:Run
 readonly mare=horse()
 readonly prev=horse()
 readonly events:RideEvent[]=[]
 s=0
 rival=0
 gate=0
 bend=0
 time=0
 ready=180
 finished=0
 rivalTime=0
 splits:number[]=[]
 other:number[]=[]
 missed=false
 lens=100
 result=''
 hint=''
 signal=''
 private released=false
 private linger=0
 private drift=0
 private line=-lane
 private hintUntil=0
 constructor(save:Save,ground:JungleLand){
  this.save=save;this.ground=ground;this.reset()
 }
 reset(){
  this.mode=undefined;this.finished=0;this.events.length=0
  set(this.mare,this.ground,7,2.7)
  this.mare.yaw-=.48
  Object.assign(this.prev,this.mare)
 }
 get reverse(){return this.mode==='return'}
 get record(){return this.save.p.delivery}
 get discovered(){return known(this.save.p.jungle.explored)}
 get target(){return station(checkpoints[this.gate]??length,0,this.reverse)}
 get remaining(){return Math.max(0,Math.round(length-this.s))}
 get gap(){return Math.round(this.rival-this.s)}
 get victory(){return this.finished>0&&(!this.rivalTime||this.finished<this.rivalTime)}
 get waiting(){return this.ready===180}
 get active(){return !!this.mode&&!this.finished}
 get staying(){return this.mode==='duel'&&!!this.finished&&!this.save.p.delivery?.waited}
 start(mode:Run,h:RideState,bend=0){
  if(!this.discovered||mode==='return'&&!this.save.p.delivery||!bends.includes(bend)||mode!=='practice'&&bend!==0)return false
  this.released=false
  this.mode=mode;this.bend=bend;this.gate=checkpoints.findIndex(n=>n>bend)
  this.ready=180;this.s=this.rival=bend
  this.time=this.finished=this.rivalTime=this.hintUntil=this.linger=this.drift=0
  this.splits=[];this.other=[];this.events.length=0;this.missed=false;this.lens=100
  this.hint=this.result=this.signal='';this.line=-lane
  set(h,this.ground,bend,-lane,this.reverse,!!bend)
  h.breed=this.save.p.mount
  set(this.mare,this.ground,bend,lane,this.reverse,!!bend)
  Object.assign(this.prev,this.mare)
  return true
 }
 recover(h:RideState){
  if(!this.active||this.gate===checkpoints.length)return
  if(this.waiting||this.mode==='practice'){
   this.start(this.mode!,h,this.mode==='practice'?(bends.findLast(n=>n<=this.s)??0):0)
   return
  }
  const stamina=h.stamina,exhausted=h.exhausted,tick=h.tick,drainDelay=h.drainDelay
  this.s=this.gate?checkpoints[this.gate-1]:0
  set(h,this.ground,this.s,-lane,this.reverse)
  Object.assign(h,{breed:this.save.p.mount,tick,stamina,exhausted,drainDelay})
  this.line=-lane;this.missed=false
  this.tell('Back at the last post · The clock is still running')
 }
 private tell(text:string,ticks=190){this.hint=text;this.hintUntil=this.time+ticks}
 // Leave space to decelerate on the far side. Pull up together rather
 // than stopping a galloping horse on the line.
 private coolDown(h:RideState,d:number){
  const rest=station(length+(d>0?31:26),d,this.reverse)
  const along=(rest.x-h.x)*rest.dx+(rest.z-h.z)*rest.dz
  if(along<.6||h.speed<=.1)return brake
  return {drive:Math.min(.89,Math.sqrt(8*along)/12.5),steer:steering(h,locate(h,length,this.reverse).s,d,this.reverse)}
 }
 private sorrel(h:RideState){
  const m=this.mare
  Object.assign(this.prev,m)
  if(this.reverse)return
  if(this.mode!=='practice'||this.rival-this.s<16||this.rivalTime){
   const s=this.rival
   const surge=s<68||s>368&&s<413||s>731&&s<876
   const drive=s>170&&s<253?.88:s>450&&s<557?.935:s>931?.91:.997
   const line=lane+.62*Math.sin(s*.012)
   const cmd=this.rivalTime?this.coolDown(m,lane):{drive,sprint:surge,steer:steering(m,s,line,false)}
   stepHorse(m,cmd,this.ground,this.events)
   this.rival=locate(m,s,false).s
   if(!this.rivalTime&&through(this.prev,m,length,false))this.rivalTime=this.time
   if(this.other.length<2&&this.rival>=bends[this.other.length+1])this.other.push(this.time)
  }else{
   stepHorse(m,brake,this.ground,this.events)
   this.rival=locate(m,this.rival,false).s
  }
  const dx=h.x-m.x,dz=h.z-m.z,d=Math.hypot(dx,dz)
  const side=dx*Math.cos(m.yaw)+dz*Math.sin(m.yaw)
  const focus=d<10&&Math.abs(side)>.4?-Math.sign(side)*(.48+.4*Math.sin(this.time*.052)):0
  m.listen+=(focus-m.listen)*.094
  h.listen+=(-focus*.72-h.listen)*.065
 }
 private finish(){
  this.finished=this.time;this.signal='finish'
  if(this.mode==='practice'){
   this.result='Nia   “See how he shortens up on that last hill? That’s where you can catch us.”'
   return
  }
  if(this.reverse){
   this.save.change(p=>{
    const book=p.delivery!
    if(!book.lens){p.gold+=20;p.xp+=30}
    book.lens=Math.min(book.lens||Infinity,this.time)
   })
   this.result='Reedwatch · The lens catches the light. All four lamps answer.'
   return
  }
  const win=this.victory
  this.splits.push(this.finished)
  this.save.change(p=>{
   const old=p.delivery
   if(!old){p.gold+=35;p.xp+=60}
   if(win&&!old?.won){p.gold+=20;p.xp+=30}
   p.delivery={partner:old?.partner??p.mount,won:win||!!old?.won,wear:old?.won?old.wear:win,waited:old?.waited??false,
    splits:old&&old.splits[2]<=this.finished?old.splits:[...this.splits],lens:old?.lens??0}
   p.jungle.explored|=32
  })
  this.result=(win?'You won':this.time===this.rivalTime?'Dead heat':'Nia won')+' · '+seconds(this.time)+' · Sealed letter delivered'
 }
 tick(h:RideState,prev:RideState,input:RideCommand,events:RideEvent[],assist:boolean){
  this.events.length=0;this.signal=''
  if(!this.mode)return
  if(this.ready>0){
   // Input is sampled by tick. Advance even while awaiting the first press.
   h.tick++
   if(this.waiting&&(input.drive??0)<=0&&!input.sprint)return
   this.ready--
   if(this.ready%60===0)this.signal=this.ready?'count':'go'
   this.mare.listen=-.8*Math.sin((180-this.ready)*.035)**2
   return
  }
  this.time++
  if(this.time>this.hintUntil)this.hint=''
  this.sorrel(h)
  if(this.finished){
   if(h.speed<.1){
    if(!input.drive&&!input.sprint)this.released=true
    else if(this.released){
     h.listen=0;this.reset()
     return
    }
   }
   stepHorse(h,this.coolDown(h,-lane),this.ground,events)
   if(this.staying&&this.rivalTime&&h.speed<.5&&this.mare.speed<.5&&distance(h,this.mare)<9&&!input.drive&&!input.sprint&&++this.linger===210){
    this.save.change(p=>{p.delivery!.waited=true})
    this.result='Nia   “You waited. Nell always did that for me.”'
    this.signal='wait'
   }
   return
  }
  if(this.gate===checkpoints.length){
   stepHorse(h,this.coolDown(h,-lane),this.ground,events)
   if(h.speed<1)this.lens=Math.min(100,this.lens+.5)
   if(this.lens>=70)this.finish()
   return
  }
  let cmd=input
  const here=locate(h,this.s,this.reverse)
  if(assist&&!this.missed&&here.away<7&&((input.drive??0)>0||input.sprint)){
   this.line=clamp(this.line+(input.steer??0)*.064,-3,3)
   cmd={...input,steer:steering(h,this.s,this.line,this.reverse)}
  }else this.line=clamp(here.lane,-3,3)
  stepHorse(h,cmd,this.ground,events)
  const pos=locate(h,this.s,this.reverse)
  this.s=pos.s
  const goal=checkpoints[this.gate]
  if(this.reverse){
   const shock=events.some(e=>e.type==='refuse'||e.type==='land'&&h.speed>9)
   this.drift=shock?90:Math.max(0,this.drift-1)
   if(shock||h.sprinting){
    this.lens=Math.max(0,this.lens-(shock?36:.085))
    if(shock)this.tell('The glass rattles · Keep a steady canter')
   }else if(!this.drift&&h.grounded&&h.speed<=12.55)this.lens=Math.min(100,this.lens+.055)
  }
  if(this.missed){
   if(this.s<goal-2&&this.s>=(checkpoints[this.gate-1]??0)-3&&pos.away<=4)this.missed=false
   else return
  }
  if(pos.away>9||this.s>goal+2||this.s< (checkpoints[this.gate-1]??0)-16){
   this.missed=true;return
  }
  if(through(prev,h,goal,this.reverse)){
   this.gate++;this.signal='gate'
   if(goal===length){
    if(!this.reverse||this.lens>=70)this.finish()
    else this.tell('The lens has dimmed · Stop here to catch the light')
   }else if(bends.includes(goal)){
    this.splits.push(this.time)
    const text=this.reverse?'Keep the glass bright for Reedwatch.':goal===316?'“Nell used to give me a head start here.”':'“Last hill’s yours if you saved your legs.”'
    this.tell('Nia   '+text,235)
   }else if(goal===84&&!this.reverse){
    const name=this.save.p.names[this.save.p.mount]
    this.tell(this.record?.partner===this.save.p.mount?'Nia   “Sorrel knows those hoofbeats. Come on, '+name+'!”':'Nia   “Still with us? Sorrel’s only warming up.”')
   }
   else if(goal===872&&!this.reverse)this.tell('Honeycomb Pass · The last climb')
  }

 }
}
