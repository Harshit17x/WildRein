import {posts} from './rim.ts'
import {Delivery} from './delivery.ts'
import {Wren} from './wren.ts'
import {Voyage} from './voyage.ts'
import type {RideState} from '../ride/horse.ts'
import type {Save} from '../progress/save.ts'
import type {Point} from '../world/surface.ts'
import {readDurationMs} from '../ui/caption.ts'
import {secrets,progress} from './secrets.ts'
import {clearings,distance,paths,gorges,gates,runs,vaults,noise,start,JungleLand} from './land.ts'

export type Site=Point & {name:string,kind:'camp'|'deer'|'vault'|'trial'|'ring',points:Point[]}
export const fragments=[
 'The courier left a trail of green lanterns. Find all three.',
 'The water rose before dawn. Trace the lanterns to high ground.',
 'Three shards still hold a little light. Follow them.',
 'The last page has blown away. Chase its green sparks.',
 'The stag is listening. Stop beside the herd.',
 'A call in the fog. Stay still to hear the answer.',
 'The herd is wary. Give them a quiet moment.',
 'Wake the moths. Ride through the three pools of light.',
 'Trace the rain circle from one glowing seal to the next.',
 'Three embers sleep here. Carry the light between them.',
 'Light the tide seals beneath the stone roof.',
 'Join the three pieces of the moon under the hill.',
 'Beat 19 seconds. Jump amber logs and duck teal vines.',
 'Beat 19 seconds. Jump amber logs and duck teal vines.'
]
export const endings=[
 'A hoofprint in the courier’s satchel glows the same green as the lanterns.',
 'The last entry says the river stopped rising when the stone cats opened their eyes.',
 'The repaired needle points underground. A crescent moon is etched on the glass.',
 'One sentence survived the fire. “Ride to the place where the moths turn gold.”',
 'The youngest deer stepped close enough for the bells on your reins to fall silent.',
 'Across the clearing, a second stag answered. The mist parted for the herd.',
 'The deer gathered around a single silver hoofprint.',
 'A hundred wings took the shape of a galloping horse.',
 'Rain filled the circle. The reflection showed a horse with a mane of sea glass.',
 'The embers drew a map of the buried halls before the wind took them.',
 'Beneath the waterline, an old carving names the guardian of the jungle.',
 'Moonlight touched the stone. For a moment, a second horse stood beside yours.'
]
const names=['The missing courier','The flood diary','The glass compass','A letter in ash',
 'The fawn keeper','Antlers in mist','The last herd','The moth crown','A circle of rain','Embers of dawn',
 'Temple of the tide','The sunken moon','Thorn sprint','The broken crown']
export const count=(mask:number)=>mask.toString(2).split('1').length-1
export const unlocked=(mask:number)=>count(mask)>=6&&!!(mask&0xc00)
export function encounters(seed:number):Site[]{
 const anchors=clearings.map((options,i)=>{
  const [x,z]=options[Math.floor(noise(seed,i,13)*options.length)]
  return {x,z}
 })
 return [...anchors,...vaults,...runs].map((p,i)=>{
  const name=names[i]
  const kind=i<4?'camp':i<7?'deer':i<10?'ring':i<12?'vault':'trial'
  let points:Point[]=[]
  if(kind==='camp'){
   const path=paths.find(path=>path.some(q=>distance(q,p)<.01))!
   const j=path.findIndex(q=>distance(q,p)<.01)
   const sign=i===0||j<18?1:j>path.length-19?-1:noise(seed,i,11)<.5?1:-1
   points=[4,9,15].map(k=>path[j+k*sign])
  }
  if(kind==='vault'||kind==='ring'){
   points=[[-5,4],[0,-6],[5,4]].map(([dx,dz])=>({x:p.x+dx,z:p.z+dz}))
   if(noise(seed,i,6)<.5)points.reverse()
   if(noise(seed,i,7)<.5)points.push(points.shift()!)
  }
  if(kind==='trial')points=gates.map(d=>({x:p.x,z:p.z-d}))
  return {...p,name,kind,points}
 })
}

export class Expedition{
 readonly ground=new JungleLand()
 readonly sites:Site[]
 private save:Save
 private say:(s:string)=>void
 readonly voyage:Voyage
 readonly wren:Wren
 readonly delivery:Delivery
 pin?:Point
 get eastbound(){return this.pin===posts[0]&&!this.delivery.discovered}
 get canCall(){return this.wren.canCall||this.voyage.canCall||this.close&&this.secret?.action==='call'}
 readonly secrets=secrets
 hidden=-1
 held=0
 revealTick=-500
 get secret(){return this.secrets[this.hidden]}
 get solved(){return !!(this.book.awakened&1<<this.hidden)}
 get close(){return this.hidden>=0&&this.inCircle&&!this.solved}
 private inCircle=false
 private explore(h:RideState,call:boolean){
  const i=secrets.findIndex(s=>distance(s,h)<18)
  if(i!==this.hidden){this.hidden=i;this.held=0;this.revealTick=-500}
  if(i<0)return
  const s=secrets[i]
  this.inCircle=distance(s,h)<4.6
  if(!(this.book.rumours&1<<i)){
   this.save.change(p=>{p.jungle.rumours=(p.jungle.rumours??0)|1<<i})
   this.message('A hidden place · '+s.name,h.tick,94)
   this.checkpoint={x:s.x,z:s.z+9}
  }
  if(!this.close){this.held=0;return}
  const amount=progress(s,h,this.held,call)
  this.held=amount>0?this.held+1:0
  if(amount<1)return
  this.save.change(p=>{
   if(p.jungle.awakened&1<<i)return false
   p.jungle.awakened=(p.jungle.awakened??0)|1<<i
   p.gold+=30;p.xp+=50
  })
  this.revealTick=h.tick
  this.message(s.name+' awakened · +30 gold · +50 XP',h.tick,235)
 }
 active=-1
 step=0
 still=0
 timer=0
 crossing=-1
 bridgeTime=0
 side=1
 checkpoint:Point&{yaw?:number}={...start}
 notice=''
 until=0
 constructor(save:Save,announce:(s:string)=>void){
  this.save=save;this.say=announce
  this.delivery=new Delivery(save,this.ground)
  this.wren=new Wren(save,this.ground)
  this.voyage=new Voyage(save,(s,t,n)=>{
   this.message(s,t,n)
   // The next beat or gate may arrive before an ordinary subtitle expires.
   if(n<100)this.until=t+n
  })
  if(!save.p.jungle.seed)save.change(p=>{p.jungle.seed=1+Math.floor(Math.random()*999999998)})
  this.sites=encounters(save.p.jungle.seed)
 }
 get procession(){return this.save.p.wood?.partner!==undefined}
 get book(){return this.save.p.jungle}
 get site(){return this.sites[this.active]}
 get target(){return this.site?.points[this.step]}
 get elapsed(){return (this.timer/60).toFixed(1)+'s'}
 reset(keepWren=false){
  this.delivery.reset()
  this.voyage.reset()
  if(!keepWren)this.wren.reset()
  this.hidden=-1;this.held=0;this.revealTick=-500;this.active=this.crossing=-1;this.step=this.still=this.timer=this.bridgeTime=this.until=0;this.notice=''
 }
 message(text:string,tick:number,duration=175){
  this.notice=text;this.until=tick+Math.max(duration,Math.round(readDurationMs(text)*.06));this.say(text)
 }
 complete(h:RideState){
  const i=this.active,was=unlocked(this.book.done),trial=this.site.kind==='trial',repeat=!!(this.book.done&1<<i)
  const best=this.book.times[i-12]
  this.save.change(p=>{
   const j=p.jungle
   if(!repeat){j.done|=1<<i;p.gold+=25;p.xp+=40}
   if(trial)j.times[i-12]=Math.min(j.times[i-12]||Infinity,this.timer)
   if(!was&&unlocked(j.done))j.phantom=true
  })
  const bonus=!was&&unlocked(this.book.done)?'Jungle Phantom awakened · Coat equipped':repeat?(this.timer<best?'New personal best':'Best '+(best/60).toFixed(1)+'s'):'+25 gold · +40 XP'
  this.message((trial?this.elapsed+' · ':this.site.name+' · ')+bonus,h.tick,255)
  this.active=-1
 }
 get hint(){
  const s=this.site
  if(!s)return ''
  if(s.kind==='deer')return 'Stop by the stag · Stay still for '+Math.ceil((180-this.still)/60)+'s'
  if(s.kind==='trial')return (this.step%2?'Duck under the vines':'Jump the fallen tree')+' · '+this.elapsed+' / 19s'
  return (s.kind==='camp'?'Follow the lanterns':'Ride through the glowing seal')+' · '+this.step+' / 3'
 }
 // A collapsing span warns before the first board falls. Rescue is always on the entry bank.
 tick(h:RideState,prev:RideState,call=false):Point|undefined{
  if(this.pin&&distance(this.pin,h)<9)this.pin=undefined
  const stop=this.voyage.tick(h,prev,call)
  if(stop)this.checkpoint=stop
  this.explore(h,call)
  const before=this.wren.memory
  this.wren.tick(h,call&&this.wren.canCall)
  if(before!==this.wren.memory){
   this.checkpoint=this.wren.arrival
   this.until=0
  }
  if(this.crossing<0){
   const n=gorges.findIndex(p=>Math.abs(p.z-h.z)<16&&Math.abs(p.x-h.x)<2.4)
   if(n>=0){
    this.crossing=n;this.side=Math.sign(h.z-gorges[n].z)||1;this.bridgeTime=0
    this.message('The ropes are snapping · Keep moving!',h.tick,105)
   }
  }
  if(this.crossing>=0){
   const p=gorges[this.crossing],progress=16+(p.z-h.z)*this.side
   this.bridgeTime++
   if(progress>=32||progress<0){
    this.crossing=-1
    if(progress>=32)this.checkpoint={x:p.x,z:p.z-this.side*23}
   }else if(h.grounded&&this.fallen(progress)>0){
    const back={x:p.x,z:p.z+this.side*24}
    this.crossing=-1
    return back
   }
  }
  if(this.active>=0){
   const s=this.site,d=distance(h,s)
   if(s.kind==='trial'){
    if(++this.timer>1140){this.fail(h);return}
    const gate=this.target
    if(prev.z>gate.z&&h.z<=gate.z){
     const clear=this.step%2?h.duck>.68:!h.grounded&&h.y-this.ground.sampleSupport(h.x,h.z).height>.52
     if(!clear||Math.abs(h.x-s.x)>4.15){
      if(!clear){h.speed*=.45;h.brushed=.65}
      this.fail(h);return
     }
     this.step++
     if(this.step===4){this.complete(h);return}
    }
    if(Math.abs(h.x-s.x)>11||h.z>s.z+17){this.fail(h);return}
   }else if(d>(s.kind==='camp'?215:44)){this.active=-1}
   else if(s.kind==='deer'){
    this.still=d<9&&Math.abs(h.speed)<.3&&h.grounded?this.still+1:0
    if(this.still>=180)this.complete(h)
   }else if(distance(h,this.target)<(s.kind==='camp'?4.8:2.7)){
    if(++this.step===s.points.length)this.complete(h)
    else this.say('seal')
   }
  }
  if(this.active>=0)return
  for(const [i,s] of this.sites.entries()){
   const d=distance(h,s),trial=s.kind==='trial'
   if(d>(s.kind==='deer'?21:26)||this.book.done&1<<i&&!trial)continue
   if(!(this.book.known&1<<i)){
    this.save.change(p=>{p.jungle.known|=1<<i})
    this.message(fragments[i],h.tick,178)
   }
   if(trial&&!(prev.z>s.z&&h.z<=s.z&&Math.abs(h.x-s.x)<5))continue
   this.active=i;this.step=this.still=this.timer=0
   if(trial)this.until=0
   this.checkpoint={x:s.x,z:s.z+(trial?24:s.kind==='vault'?46:0)}
   break
  }
 }
 fallen(m:number){return Math.max(0,(this.bridgeTime-135)/60-m/10)}
 fail(h:RideState){
  this.message('Trial missed · Return to the start arch to retry',h.tick)
  this.active=-1
 }
}
