import type {RideState} from './horse.ts'
import type {RideCommand} from '../input/actions.ts'

// All times are simulation ticks. A clearance is the only way to arm an exit.
export function clearance(h:RideState,low:boolean){
 const age=h.tick-(low?h.foldTick:h.launchTick)
 if(age<(low?10:12)||age>39||h.speed<6||h.exhausted||h.brushed)return
 h.exitUntil=h.tick+(low?40:55)
 h.exitLow=low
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
