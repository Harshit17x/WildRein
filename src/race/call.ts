import type {RideCommand} from '../input/actions.ts'
import type {RideState,RideEvent} from '../ride/horse.ts'

// One commitment per starting grid. The gate clock owns the action, including pauses.
export class StartingCall {
 private began=0
 private duration=0
 private remaining=0
 private strength=0
 get used(){return this.began!==0}
 available(tick:number){return !this.used&&tick< -66}
 prepare(tick:number,h:RideState,cmd:RideCommand,events:RideEvent[]){
  if(cmd.neigh&&this.available(tick-1)&&h.grounded){
   this.began=tick
   this.duration=Math.min(-tick,98)
   events.push({type:'neigh',foot:'',surface:h.surface,tick,speed:0})
  }
  if(!this.used)return
  const age=tick-this.began
  h.rear=age<this.duration?(age+1)/this.duration:0
  for(const foot of ['LF','RF']){
   if(age!==Math.floor(this.duration*(foot==='LF'?.82:.86)))continue
   events.push({type:'hoof',foot,surface:h.surface,tick,speed:0})
  }
 }
 // A short, tapered push changes acceleration only. Unspent energy expires at the gate.
 drive(tick:number,h:RideState,cmd:RideCommand){
  if(!this.used)return 1
  if(tick<=10&&!this.strength&&!cmd.jump&&!cmd.duck&&!h.tuck&&!h.gather&&h.grounded&&!h.exhausted&&(cmd.drive??0)>.65){
   const error=Math.abs(-this.began-98)+tick-1
   this.strength=.22+.78*Math.exp(-((error/20)**2))
   this.remaining=54
   h.stamina=Math.max(0,h.stamina-7)
   h.drainDelay=1.5
  }
  if(!this.remaining)return 1
  if((cmd.drive??0)<.55||cmd.jump||cmd.duck||!h.grounded||h.refusal||h.exhausted){
   this.remaining=0
   return 1
  }
  const t=this.remaining--/54
  return 1+1.45*this.strength*t*(2-t)
 }
 get strong(){return this.strength>.84}
}
