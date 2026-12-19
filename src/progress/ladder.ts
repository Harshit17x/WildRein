import type {Profile} from './profile.ts'
import {dayNumber} from './journal.ts'

export type Tier='None'|'Bronze'|'Silver'|'Gold'|'Champion Silk'

export interface SpotlightSpec {
 id:string
 title:string
 region:string
 targetGoldSec:number
 targetSilkSec:number
}

export const SPOTLIGHTS:SpotlightSpec[]=[
 {id:'valley-0',title:'Red Sail Sprint',region:'Emerald Valley',targetGoldSec:98,targetSilkSec:92},
 {id:'valley-1',title:'Millwheel Circuit',region:'Emerald Valley',targetGoldSec:186,targetSilkSec:174},
 {id:'valley-2',title:'Two Banks',region:'Emerald Valley',targetGoldSec:116,targetSilkSec:108},
 {id:'nia',title:'Nia’s Last Delivery',region:'The Forgotten Jungle',targetGoldSec:94,targetSilkSec:88},
 {id:'beacon-sand',title:'Beacon Run · Sand',region:'Corsair’s Paradise',targetGoldSec:58,targetSilkSec:52},
 {id:'beacon-ridge',title:'Beacon Run · Ridge',region:'Corsair’s Paradise',targetGoldSec:64,targetSilkSec:57},
 {id:'pursuit',title:'Midnight Pursuit',region:'Hollowwood',targetGoldSec:72,targetSilkSec:65},
 {id:'rain',title:'The Rain Below',region:'Kingdom of the Lost Sun',targetGoldSec:62,targetSilkSec:55}
]

export interface LadderState {
 best:Record<string,number>
 maxFlow:number
}

export const freshLadder=():LadderState=>({best:{},maxFlow:0})

export function validLadder(p:Profile){
 const l=p.ladder
 if(l===undefined)return true
 if(!l||typeof l!=='object'||!Number.isSafeInteger(l.maxFlow)||l.maxFlow<0||l.maxFlow>5)return false
 if(!l.best||typeof l.best!=='object')return false
 const keys=Object.keys(l.best)
 if(keys.length>SPOTLIGHTS.length)return false
 return keys.every(k=>SPOTLIGHTS.some(s=>s.id===k)&&Number.isFinite(l.best[k])&&l.best[k]>0&&l.best[k]<3600)
}

export function tierFor(id:string,seconds:number):Tier{
 const spec=SPOTLIGHTS.find(s=>s.id===id)
 if(!spec||!Number.isFinite(seconds)||seconds<=0)return 'None'
 if(seconds<=spec.targetSilkSec)return 'Champion Silk'
 if(seconds<=spec.targetGoldSec)return 'Gold'
 if(seconds<=spec.targetGoldSec*1.12)return 'Silver'
 return 'Bronze'
}

export function spotlightFor(p:Profile,day=dayNumber()):SpotlightSpec{
 const pool=SPOTLIGHTS.filter(s=>{
  if(s.id.startsWith('valley-'))return true
  if(s.id==='nia')return !!p.delivery
  if(s.id==='beacon-sand'||s.id==='beacon-ridge')return !!p.coast
  if(s.id==='pursuit')return p.wood?.partner!==undefined
  if(s.id==='rain')return !!p.sun?.rain
  return false
 })
 return pool[Math.abs(day)%pool.length]
}

export function recordFlowBonus(p:Profile,id:string,seconds:number,flowPeak:number){
 const l=p.ladder??=freshLadder()
 const clamped=Math.min(5,Math.max(0,Math.floor(flowPeak)))
 if(clamped>l.maxFlow)l.maxFlow=clamped
 if(Number.isFinite(seconds)&&seconds>0&&(!l.best[id]||seconds<l.best[id])){
  l.best[id]=Math.round(seconds*100)/100
 }
 const bonus=clamped*5
 if(bonus>0)p.gold+=bonus
 return bonus
}
