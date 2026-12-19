import spec from '../../content/horses/mustang.json' with {type:'json'}
import {dt} from '../app/clock.ts'
import type {RideCommand} from '../input/actions.ts'
import {clamp,materialAt,railHeight,railW,F,trailX,world,type Course,type Surface} from '../world/surface.ts'
import {sampleFoot,type Foot} from './footfall.ts'
import {cadence} from './rhythm.ts'
import {passEfforts} from './efforts.ts'
import {beats,gaitFor,strideLength,type Gait} from './stride.ts'

export interface RideEvent {
 type:'neigh'|'clear'|'brush'|'splash'|'hoof'|'takeoff'|'land'|'refuse'|'perfect'|'gather'
 tick:number
 foot:string
 surface:Surface
 speed:number
}
type JungleSurface=Course & {waterfall?:(p:{x:number,z:number})=>{x:number,z:number}|undefined}
export function horse(x=0,z=0,yaw=0){
 return {x,z,yaw,y:world.sampleSupport(x,z).height,speed:0,turn:0,braking:0,vy:0,grounded:true,
  breed:0,rear:0,tick:0,jungle:undefined as JungleSurface|undefined,river:false,racing:false,listen:0,gait:'rest' as Gait,cycle:0,stamina:100,exhausted:false,sprinting:false,
  reinTicks:0,balance:0,balanceLock:0,launchTick:-100,foldTick:-100,exitUntil:0,exitLow:false,askTick:-100,pushTicks:0,
  backing:false,lead:1,drainDelay:0,bonusStride:-1,queued:0,gather:0,rallyTicks:0,lastClear:'' as ''|'none'|'clean'|'perfect',lastGain:0,
  duck:0,duckHeld:false,tuck:0,inPool:false,wet:false,poolDir:0,brushed:0,
  petTick:0,patCooldown:0,flow:0,maxFlow:0,instinctDir:0,
  landing:0,refusal:0,landTick:-100,lastBeat:-100,distance:0,surface:materialAt(x,z)}
}
export function patHorse(h:RideState){
 if(h.petTick>0||h.gather||!h.grounded)return {ok:false,bonus:false}
 h.petTick=48
 const bonus=h.patCooldown<=0
 if(bonus){
  h.patCooldown=1200
  h.stamina=Math.min(100,h.stamina+3)
  if(h.stamina>=25)h.exhausted=false
 }
 return {ok:true,bonus}
}
export type RideState=ReturnType<typeof horse>
const move=(a:number,b:number,d:number)=>a+clamp(b-a,-d,d)
// Bind offsets of the four soles, plus the same stride reach used by the leg solver.
export function hoofPoint(h:RideState,id:Foot){
 const fore=id[1]==='F'
 const d=(fore?.598:-.668)+sampleFoot(id,h.gait,h.speed,h.lead,h.cycle).f
 const w=(id[0]==='L'?-1:1)*(fore?.175:.185)
 const s=Math.sin(h.yaw),c=Math.cos(h.yaw)
 return {x:h.x+s*d+c*w,z:h.z-c*d+s*w}
}
function emit(h:RideState,events:RideEvent[],type:RideEvent['type'],foot=''){
 let surface=h.surface
 if(type==='hoof'&&!h.racing&&!h.river){
  const {x,z}=hoofPoint(h,foot.slice(0,2) as Foot)
  surface=h.jungle?.sampleSupport(x,z).material??materialAt(x,z)
 }
 events.push({type,tick:h.tick,foot,surface,speed:h.speed})
}
export function contacts(h:RideState,meters:number,events:RideEvent[]){
 const prev=h.cycle
 const speed=Math.abs(h.speed)
 h.gait=gaitFor(speed,h.gait)
 if(h.gait==='rest'||!meters)return
 const length=strideLength(speed,h.gait)
 h.cycle+=meters/length
 const run=h.gait==='gallop'||h.gait==='canter'
 // Finish the lead change before the next hind foot has to bear weight.
 if(run&&Math.floor(prev-.74)!==Math.floor(h.cycle-.74)&&Math.abs(h.turn)>.18)h.lead=Math.sign(h.turn)
 if(run&&h.tick===h.landTick){
  const plant=beats[h.gait].at(-1)![0]+.001
  h.cycle=Math.round(h.cycle-plant)+plant
  return
 }
 if(!h.grounded||h.tick-h.landTick<10)return
 for(const [at,foot] of beats[h.gait]){
  if(Math.floor(prev-at)===Math.floor(h.cycle-at)||h.tick-h.lastBeat<3)continue
  h.lastBeat=h.tick
  emit(h,events,'hoof',h.lead<0?foot.replace(/[LR]/g,s=>s==='R'?'L':'R'):foot)
 }
}
export function stepHorse(h:RideState,cmd:RideCommand,course:Course,out:RideEvent[],startForce=1){
 h.jungle='jungle' in course?course:undefined
 h.racing='race' in course
 h.river='wake' in course
 h.tick++
 if(cmd.duck&&!h.duckHeld){h.tuck=65;h.foldTick=h.tick}
 h.duckHeld=!!cmd.duck
 const canDuck=h.grounded&&!cmd.jump&&!h.gather
 if(!canDuck)h.tuck=0
 const low=canDuck&&(h.duckHeld||h.tuck>0)
 h.duck=move(h.duck,low?1:0,low?.10:.0625)
 h.tuck=Math.max(0,h.tuck-1)
 h.petTick=Math.max(0,h.petTick-1)
 h.patCooldown=Math.max(0,h.patCooldown-1)
 h.brushed=Math.max(0,h.brushed-dt)
 const lastX=h.x,lastZ=h.z
 const drive=cmd.drive??0, steering=cmd.steer??0
 h.refusal=Math.max(0,h.refusal-dt)
 h.landing=Math.max(0,h.landing-dt)
 if(drive>=0)h.backing=false
 else if(cmd.backTap && Math.abs(h.speed)<.02)h.backing=true
 h.braking+=((drive<0&&h.speed>1?1:0)-h.braking)*.095
 const ground=course.sampleSupport(h.x,h.z)
 const grass=ground.material==='grass'
 const traction=grass?.81:h.racing&&ground.material==='water'?.69:1
 const forwardX=Math.sin(h.yaw),forwardZ=-Math.cos(h.yaw)
 const incline=-(forwardX*ground.normal.x+forwardZ*ground.normal.z)
 h.rallyTicks=Math.max(0,h.rallyTicks-1)
 const wasSprinting=h.sprinting
 h.sprinting=!!cmd.sprint&&drive>=0&&!h.exhausted&&h.stamina>0&&(drive>0||h.speed>=-.1)
 cadence(h,cmd,drive,wasSprinting)
 if(h.sprinting){
  h.stamina=Math.max(0,h.stamina-spec.drain*dt*(h.breed===2?1.12:1)*(h.pushTicks?.35:1))
  h.drainDelay=1
  if(h.speed>.5){
   const contact=beats.gallop[3][0]
   const stride=Math.round(h.cycle-contact)
   const offset=Math.abs(h.cycle-contact-stride)*strideLength(h.speed,'gallop')/h.speed
   if(!wasSprinting&&cmd.sprintTap&&h.gait==='gallop'&&stride>h.bonusStride&&offset<=.08&&h.grounded){
    h.bonusStride=stride
    h.stamina=Math.min(100,h.stamina+.8)
    emit(h,out,'perfect')
   }
  }
  if(h.stamina===0){h.sprinting=false;h.exhausted=true}
 }else{
  h.drainDelay=Math.max(0,h.drainDelay-dt)
  if(h.drainDelay===0){
   const pace=h.speed<=9.75?1:!cmd.sprint&&h.speed<=12.6?.3:0
   if(pace>0)h.stamina=Math.min(100,h.stamina+spec.recover*pace*dt*(h.breed===1?1.12:1))
  }
  if(h.stamina>=25)h.exhausted=false
 }
 if(h.grounded){
  const top=(h.sprinting?spec.sprint:spec.gallop)*(grass?.86:1)
  const goal=drive<0?(h.backing?-spec.reverse:0):h.sprinting?top:drive*top
  const force=drive<0&&h.speed>0?spec.braking*traction:goal===0?spec.coast:
   h.speed>goal?(h.pushTicks&&drive>=.95&&!grass?spec.coast:spec.braking):
   spec.acceleration*traction*startForce*(h.pushTicks&&h.sprinting?1.75:1)*(h.breed===2&&h.sprinting?1.15:1)-incline*3
  h.speed=move(h.speed,goal,dt*Math.max(.8,force))
 }
 const speed=Math.abs(h.speed)
 const limit=Math.min(1.484,spec.traction*traction*(h.balance?1.18:1)/Math.max(1,speed))
 const turn=steering*limit*(h.breed===1?.95:1)*clamp(speed/1.35,(h.river||h.jungle) ? .8 : 0,1)*(h.backing?-1:1)
 h.turn+=(turn-h.turn)*(h.grounded?h.balance?.19:.12:.035)
 h.yaw+=h.turn*dt
 if(cmd.jump)h.queued=8
 if(h.queued>0 && !h.gather && h.grounded && h.tick-h.landTick>=2){
  h.gather=5;h.queued=0
  emit(h,out,'gather')
 }
 h.queued=Math.max(0,h.queued-1)
 if(h.gather>0 && --h.gather===0){
  h.grounded=false;h.launchTick=h.tick;h.vy=spec.jumpImpulse
  emit(h,out,'takeoff')
 }
 if(!h.grounded){
  h.y+=dt*(h.vy-spec.gravity*dt*.5)
  h.vy-=spec.gravity*dt
 }
 const dx=Math.sin(h.yaw)*h.speed*dt,dz=-Math.cos(h.yaw)*h.speed*dt
 const next={x:h.x+dx,z:h.z+dz}
 const hit=course.sweep(h,next,.48,h.y-ground.height>railHeight)
 if(hit){
  const fraction=Math.max(0,hit.time-.001)
  next.x=h.x+dx*(hit.nx?fraction:1)
  next.z=h.z+dz*(hit.nz?fraction:1)
  h.speed*=Math.abs(hit.nx*dx+hit.nz*dz)>.96*speed*dt?0:.57
  if(!h.refusal && speed>1){
   h.refusal=.7;h.flow=0
   emit(h,out,'refuse',hit.kind)
  }
 }
 // A very late or early landing can start a tick inside the expanded rail.
 // Resolve on the occupied side before a ground step can pass through it.
 if(!h.jungle&&!h.racing&&!h.river&&h.vy<0 && h.y-ground.height<=railHeight &&
    Math.abs(next.z+F)<.54 && Math.abs(next.x-trailX(F))<railW+.48){
  next.z=-F+Math.sign(h.z+F||1)*.541
  h.speed=0
  if(!h.refusal){h.refusal=.7;emit(h,out,'refuse','jump')}
 }
 const support=course.sampleSupport(next.x,next.z)
 const moved=support.valid?Math.hypot(next.x-h.x,next.z-h.z):0
 if(h.jungle&&h.grounded&&h.surface!=='water'&&support.material==='water'&&speed>2)emit(h,out,'splash')
 if(support.valid){h.x=next.x;h.z=next.z;h.surface=support.material}
 else h.speed=0
 h.distance+=moved
 const floor=support.valid?support.height:ground.height
 if(h.grounded)h.y=floor
 else if(h.y<=floor && h.vy<0){
  h.y=floor;h.grounded=true;h.vy=0;h.landing=.36;h.landTick=h.tick
  emit(h,out,'land')
 }
 if(!h.jungle&&!h.racing&&!h.river)passEfforts(h,lastX,lastZ,out)
 contacts(h,moved,out)
}
