export interface SecretTarget {
 x:number
 z:number
 label:string
}

export interface InstinctHint {
 x:number
 z:number
 dist:number
 angle:number
 side:number
 label:string
}

export function wrapAngle(a:number){
 let v=a
 while(v>Math.PI)v-=Math.PI*2
 while(v<-Math.PI)v+=Math.PI*2
 return v
}

export function nearestUndiscovered(h:{x:number,z:number,yaw:number},targets:SecretTarget[],maxDist=Infinity):InstinctHint|undefined{
 let best:InstinctHint|undefined
 for(const t of targets){
  const dx=t.x-h.x,dz=t.z-h.z,dist=Math.hypot(dx,dz)
  if(dist>maxDist||dist<1.5)continue
  if(!best||dist<best.dist){
   const targetYaw=Math.atan2(dx,-dz)
   const angle=wrapAngle(targetYaw-h.yaw)
   best={x:t.x,z:t.z,dist,angle,side:Math.sin(angle),label:t.label}
  }
 }
 return best
}

export class ScoutPulse {
 private activeUntil=0
 private readyAt=0
 readonly durationMs=15000
 readonly cooldownMs=25000

 trigger(now:number,force=false){
  if(!force&&now<this.readyAt)return false
  this.activeUntil=now+this.durationMs
  this.readyAt=now+this.cooldownMs
  return true
 }

 boost(now:number,ms=45000){
  this.activeUntil=now+ms
  this.readyAt=now+1000
 }

 isActive(now:number){return now<this.activeUntil}
 cooldownLeftSec(now:number){return Math.max(0,Math.ceil((this.readyAt-now)/1000))}
}
