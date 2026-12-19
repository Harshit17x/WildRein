// Tree-shaken completely out of CrazyGames Basic launch builds.
// Supports Google H5 Games Ad Placement API (window.adBreak) and optional full-portal SDK hooks.

export interface AdGateState {
 nowMs:number
 sessionStartMs:number
 lastBreakMs:number
 racing:boolean
 inStoryPause:boolean
}

export const HONEYMOON_MS=240_000
export const COOLDOWN_MS=180_000

export function canShowInterstitial(s:AdGateState){
 if(s.racing||s.inStoryPause)return false
 if(s.nowMs-s.sessionStartMs<HONEYMOON_MS)return false
 if(s.lastBreakMs>0&&s.nowMs-s.lastBreakMs<COOLDOWN_MS)return false
 return true
}

type AdPlacementFn=(opts:Record<string,unknown>)=>void

export class AdManager {
 private sessionStartMs:number
 private lastBreakMs=0
 private enabled:boolean
 private before?:()=>void
 private after?:()=>void

 constructor(enabled=false,nowMs=Date.now(),hooks?:{before?:()=>void,after?:()=>void}){
  this.enabled=enabled
  this.sessionStartMs=nowMs
  this.before=hooks?.before
  this.after=hooks?.after
 }

 private placement():AdPlacementFn|undefined{
  if(!this.enabled||typeof window==='undefined')return undefined
  const w=window as Window & {adBreak?:AdPlacementFn}
  return typeof w.adBreak==='function'?w.adBreak:undefined
 }

 tryTransitionBreak(state:Omit<AdGateState,'sessionStartMs'|'lastBreakMs'>,name:string){
  if(!this.enabled)return false
  if(!canShowInterstitial({...state,sessionStartMs:this.sessionStartMs,lastBreakMs:this.lastBreakMs}))return false
  const fn=this.placement()
  if(!fn)return false
  this.lastBreakMs=state.nowMs
  try{
   fn({
    type:'next',
    name,
    beforeAd:()=>this.before?.(),
    afterAd:()=>this.after?.()
   })
   return true
  }catch{
   return false
  }
 }

 requestOptionalBonus(slotName:string,onGrant:()=>void){
  if(!this.enabled)return false
  const fn=this.placement()
  if(!fn){
   // Local/offline preview gracefully leaves user rewarded only when explicitly enabled by a host API.
   return false
  }
  try{
   fn({
    type:'reward',
    name:slotName,
    beforeAd:()=>this.before?.(),
    beforeReward:(show:()=>void)=>show(),
    adViewed:()=>onGrant(),
    afterAd:()=>this.after?.()
   })
   return true
  }catch{
   return false
  }
 }
}
