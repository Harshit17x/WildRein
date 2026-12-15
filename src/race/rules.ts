import {gates,crossing,point,locate,grid,finish,station,unwrap} from './course.ts'
import {horse} from '../ride/horse.ts'
export function entrant(id:number){
 const [s,d]=grid[id],p=point(s,d),h=horse(p.x,p.z,p.yaw)
 h.racing=true;h.y=p.y;h.cycle=.137*id
 return {id,h,prev:{...h},s,d,lane:d,next:0,splits:[] as number[],time:Infinity,delay:0,resets:0,slow:0,penalty:0,clears:0,misses:0,lastEffort:-1,passed:0,peak:s,stale:0}
}
export type Entry=ReturnType<typeof entrant>
export function resetAtGate(e:Entry){
 const s=e.next?gates[e.next-1].s+.35:grid[e.id][0],d=e.id?grid[e.id][1]*.65:0,p=point(s,d)
 const {tick,stamina,exhausted,drainDelay}=e.h
 Object.assign(e.h,horse(p.x,p.z,p.yaw),{racing:true,y:p.y,tick,stamina,exhausted,drainDelay})
 Object.assign(e.prev,e.h)
 e.lane=d;e.d=d;e.s=s;e.delay=84;e.penalty=0;e.slow=0;e.resets++;e.stale=0;e.peak=s
}
export function judge(e:Entry,tick:number){
 const {h,prev}=e
 const pos=locate(h.x,h.z)
 e.s=unwrap(pos.s,e.s);e.d=pos.d
 const g=gates[e.next]
 if(!g)return
 const t=crossing(g,prev,h)
 if(t>=0){
  e.next++
  if(g.major)e.splits.push(tick-1+t)
  if(e.next===gates.length)e.time=tick-1+t
 }
}
export function compare(a:Entry,b:Entry){
 if(Number.isFinite(a.time)||Number.isFinite(b.time))return a.time-b.time||a.id-b.id
 return b.next-a.next||progress(b)-progress(a)||a.id-b.id
}
export function progress(e:Entry){return Math.min(e.s,gates[e.next]?.s??finish)}
export function recoveryNeeded(e:Entry){
 return e.s>(gates[e.next]?.s??Infinity)+.7||Math.abs(e.d)>station(e.s).w+1.55||e.s< -21
}
