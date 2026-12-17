import {course,outposts,quarters} from './rim.ts'
import type {RideState} from '../ride/horse.ts'
import type {Save} from '../progress/save.ts'
import type {Point} from '../world/surface.ts'

const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
export const song=[2,0,1]
export const gateLimit=16*60
export function arrival(i:number){
 const p=outposts[i]
 return {x:p.x,z:p.z+(i===1?80:i===0?-53:i<4?15:0),yaw:i===0?Math.PI:0}
}
export class Voyage{
 index=-1
 step=0
 timer=0
 hold=0
 private previous=-1
 private nextBeat=0
 private store:Save
 private notify:(s:string,t:number,n:number)=>void
 constructor(store:Save,notify:(s:string,t:number,n:number)=>void){
  this.store=store;this.notify=notify
 }
 get place(){return quarters[this.index]}
 get solved(){return this.index>=0&&!!(this.store.p.jungle.stars&1<<this.index)}
 get target(){
  if(!this.place||this.solved||this.index===2)return
  return course[this.index][this.index===3?0:this.step]
 }
 get alignment(){return this.timer%270}
 get window(){return this.alignment>=135&&this.alignment<217&&this.timer>=this.nextBeat}
 get canCall(){return this.index===3&&!this.solved&&this.hold>0}
 get hint(){
  if(this.solved)return ''
  switch(this.index){
   case 0:return this.step===3?'Rest by the nest · '+Math.ceil((120-this.hold)/60)+'s':'Follow the white heron · '+this.step+' / 3'
   case 1:return !this.step?'Cross the southern flags heading north':'Silk gates · '+this.step+' / 5 · '+((gateLimit-this.timer)/60).toFixed(1)+'s'
   case 2:return 'Ride to the stones · '+['III  →  I  →  II','I  →  II','II'][this.step]
   case 3:return !this.hold?'Approach the moon dial':this.window?'Neigh now · The moons align':'Wait for the two moons to overlap'
   default:return ''
  }
 }
 reset(index=-1){
  this.index=index;this.step=this.timer=this.hold=this.nextBeat=0;this.previous=-1
 }
 tick(h:RideState,prev:Point,call:boolean):Point|undefined{
  const j=this.store.p.jungle
  let stop:Point|undefined
  const i=outposts.findIndex((p,k)=>dist(p,h)<(k===0?67:k===1?95:k<4?42:22))
  if(i>=0&&!(j.explored&1<<i)){
   this.store.change(p=>{p.jungle.explored=(p.jungle.explored??0)|1<<i})
   this.notify(i<4?quarters[i].title:outposts[i].name+' · Rest stop added to your map',h.tick,104)
   if(i>=4){h.stamina=100;h.exhausted=false}
   stop=arrival(i)
  }
  if(i!==this.index&&this.place&&dist(h,this.place)>(this.index===1?108:83))this.reset()
  if(i>=0&&i<4&&this.index!==i)this.reset(i)
  if(!this.place||this.solved)return stop
  const nodes=course[this.index],p=nodes[this.index===3?0:this.step]
  let won=false
  if(this.index===0){
   if(this.step<3){
    if(dist(h,p)<5){this.step++;this.notify('The heron takes flight',h.tick,48)}
   }else{
    this.hold=h.grounded&&Math.abs(h.speed)<.35&&dist(h,p)<6?this.hold+1:0
    won=this.hold>=120
   }
  }else if(this.index===1){
   if(this.step&&++this.timer>gateLimit){
    this.reset(1);this.notify('Time ran out · Return to the south flags',h.tick,110)
   }else if(prev.z>p.z&&h.z<=p.z){
    const x=prev.x+(h.x-prev.x)*(prev.z-p.z)/(prev.z-h.z)
    if(Math.abs(x-p.x)<=3.6){
     won=++this.step===5
     if(!won)this.notify('Gate '+this.step+' / 5',h.tick,24)
    }else if(this.step){
     this.reset(1);this.notify('Missed a gate · Ride back to the south flags',h.tick,120)
    }
   }
  }else if(this.index===2){
   const hit=nodes.findIndex(n=>dist(h,n)<4)
   if(hit>=0&&hit!==this.previous){
    if(song[this.step]===hit){
     won=++this.step===3
     if(!won)this.notify('The stone sings · '+this.step+' / 3',h.tick,60)
    }else{
     this.step=hit===song[0]?1:0;this.notify('Listen again · III  →  I  →  II',h.tick,76)
    }
   }
   this.previous=hit
  }else{
   this.timer++
   this.hold=dist(h,p)<8?1:0
   if(this.hold&&call&&this.timer>=this.nextBeat){
    if(!this.window){this.notify('Wait for the light',h.tick,12)}
    else if(++this.step===2)won=true
    else{
     this.nextBeat=this.timer-this.alignment+270
     this.notify('One moon remains · Call on the next alignment',h.tick,98)
    }
   }
  }
  if(won){
   this.store.change(p=>{
    p.jungle.stars=(p.jungle.stars??0)|1<<this.index
    p.gold+=40;p.xp+=70
    if(p.jungle.stars===15)p.jungle.starwake=true
   })
   this.notify(this.store.p.jungle.stars===15?'Starwake unlocked · Starlight follows your horse':this.place.name+' · Star restored · +40 gold · +70 XP',h.tick,224)
  }
  return stop
 }
}
