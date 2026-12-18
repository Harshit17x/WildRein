import type {Profile} from './profile.ts'
import type {Result,Sprint} from '../race/race.ts'

type Heat={horse:number,place:number,other:number,paired:boolean}
export type Cup={
 rival:number,heats:Heat[],runs:number,wins:number,ties:number,
 silks:number,gold:number,wear:number,homes:number,first?:number,returnHorse?:number
}
const bounded=(n:number,min:number,max:number)=>Number.isSafeInteger(n)&&n>=min&&n<=max
export const bit=(id:number)=>1<<(id-1)
export const homecoming=(p:Profile)=>!!p.cup?.runs&&p.saddle?.post===3&&p.coast?.lit!==undefined
export function validCup(p:Profile){
 const c=p.cup
 if(c===undefined)return true
 const owned=(id:number)=>bounded(id,0,3)&&Array.isArray(p.owned)&&p.owned.includes(id)
 return !!c&&bounded(c.rival,1,5)&&Array.isArray(c.heats)&&c.heats.length<=3&&
  c.heats.every(h=>h&&owned(h.horse)&&bounded(h.place,1,6)&&bounded(h.other,1,6)&&h.place!==h.other&&typeof h.paired==='boolean')&&
  bounded(c.runs,0,999999999)&&bounded(c.wins,0,c.runs)&&bounded(c.ties,0,c.runs-c.wins)&&
  bounded(c.silks,c.runs?1:0,c.runs?31:0)&&bounded(c.gold,0,31)&&(c.gold&c.silks)===c.gold&&
  bounded(c.homes,0,31)&&(c.homes&c.silks)===c.homes&&
  bounded(c.wear,0,5)&&(!c.wear||!!(c.silks&bit(c.wear)))&&
  (c.runs?owned(c.first!):c.first===undefined)&&(c.heats.length<3||!!(c.silks&bit(c.rival)))&&
  (c.returnHorse===undefined||homecoming(p)&&owned(c.returnHorse))
}
export function signUp(p:Profile,rival:number){
 if(!bounded(rival,1,5)||p.cup&&p.cup.heats.length<3)return false
 p.cup={runs:0,wins:0,ties:0,silks:0,gold:0,wear:0,homes:0,...p.cup,rival,heats:[]}
}
export function score(c:Cup){
 let you=0,them=0,paired=0
 for(const h of c.heats){
  you+=7-h.place;them+=7-h.other
  if(h.paired)paired++
 }
 return {you,them,paired}
}
// Only the two signed riders score. Snapshot both positions on the same finish frame.
export function postHeat(p:Profile,route:number,result:Result,paired:boolean){
 const c=p.cup
 if(!c||route!==c.heats.length||route>=3)return false
 const other=result.order.indexOf(c.rival)+1
 if(!other||result.order.indexOf(0)+1!==result.place)return false
 c.heats.push({horse:p.mount,place:result.place,other,paired})
 if(c.heats.length!==3)return
 const {you,them,paired:marks}=score(c)
 c.runs++
 c.first??=p.mount
 if(you===them)c.ties++
 if(you>them)c.wins++
 c.silks|=bit(c.rival)
 if(marks>=2)c.gold|=bit(c.rival)
}
// Measure on the fixed clock, independent of rendering and accessibility settings.
// A few separated strides still count. Waiting at the line or recovering never does.
export const togetherTicks=240
export function matchPace(r:Sprint){
 const a=r.player,b=r.pack[r.cupRival]
 if(!b||!r.cupRival||r.tour||a.s<80||a.delay||b.delay||isFinite(b.time)||isFinite(a.time))return false
 return a.h.speed>=6&&b.h.speed>=6&&Math.abs(a.s-b.s)<=4&&Math.hypot(a.h.x-b.h.x,a.h.z-b.h.z)<=4
}

