import type {RideState} from './horse.ts'
import type {RideCommand} from '../input/actions.ts'

export type ClearResult={tier:'none'|'clean'|'perfect';gain:number}

// All times are simulation ticks. A clearance scores timing precision, restores stamina, and arms an exit.
export function clearance(h:RideState,low:boolean):ClearResult{
 const age=h.tick-(low?h.foldTick:h.launchTick)
 if(age<(low?10:12)||age>39||h.speed<6||h.brushed){
  h.lastClear='none'
  h.lastGain=0
  h.flow=0
  return {tier:'none',gain:0}
 }
 const perfect=low?(age>=10&&age<=28):(age>=16&&age<=33)
 const wasExhausted=h.exhausted
 h.flow=Math.min(5,h.flow+1)
 if(h.flow>h.maxFlow)h.maxFlow=h.flow
 const chainBonus=Math.max(0,h.flow-1)*2
 const base=(perfect?25:10)+chainBonus
 const rawGain=base*(h.breed===1?1.12:1)
 const next=Math.min(100,h.stamina+rawGain)
 const gain=next-h.stamina
 h.stamina=next
 h.drainDelay=0
 h.rallyTicks=perfect?36:20
 h.lastClear=perfect?'perfect':'clean'
 h.lastGain=Math.round(gain)
 if(h.stamina>=25)h.exhausted=false
 if(!wasExhausted){
  h.exitUntil=h.tick+(low?(perfect?48:40):(perfect?62:55))
  h.exitLow=low
 }
 return {tier:perfect?'perfect':'clean',gain}
}
export function cadence(h:RideState,cmd:RideCommand,drive:number,wasSprinting:boolean){
 const check=drive<0&&h.grounded&&h.speed>=6&&!h.gather
 if(check){
  h.reinTicks=cmd.backTap?1:h.reinTicks?Math.min(17,h.reinTicks+1):0
 }else{
  if(h.reinTicks>=3&&h.reinTicks<=16&&drive>=0&&h.speed>=6&&h.grounded&&!h.balanceLock){
   h.balance=40
   h.balanceLock=85
  }
  h.reinTicks=0
 }
 if(h.balanceLock)h.balanceLock--
 if(h.balance)h.balance--
 if(drive<0||cmd.jump||h.gather||h.brushed||h.refusal||h.speed<5||h.exhausted){
  h.balance=h.pushTicks=h.exitUntil=0
  return
 }
 if(h.sprinting)h.balance=0
 if(h.pushTicks)h.pushTicks--
 if(h.tick>h.exitUntil)return
 // The horse must be bearing weight again. Allow a small input lead before landing.
 if(h.sprinting&&!wasSprinting&&!h.duckHeld)h.askTick=h.tick
 if(!h.grounded||h.duckHeld||!h.sprinting||h.tick-h.askTick>8)return
 if(!h.exitLow&&h.landTick<h.launchTick)return
 h.tuck=0
 h.exitUntil=0
 h.pushTicks=83
}
