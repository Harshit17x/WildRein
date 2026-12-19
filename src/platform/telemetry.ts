export type TelemetryEvent=
 |'session_start'|'d1_return'|'d7_return'|'welcome_done'|'first_gallop'
 |'oak_bridge'|'race_finish'|'seal_claimed'|'world_enter'|'pat_horse'
 |'barn_care'|'atelier_buy'|'post_claimed'|'ad_break_done'|'ad_bonus_done'

interface Payload {
 event:TelemetryEvent
 ts:number
 meta?:Record<string,string|number|boolean>
}

const KEY='wildrein.telemetry.v1'

export class Telemetry {
 private queue:Payload[]=[]
 private endpoint=''
 private enabled=false
 private sent=new Set<string>()

 constructor(enabled=false){
  this.enabled=enabled
  if(enabled&&typeof document!=='undefined'){
   const meta=document.querySelector<HTMLMetaElement>('meta[name="wildrein-telemetry"]')
   this.endpoint=meta?.content??''
   this.checkReturnCohorts()
  }
 }

 private checkReturnCohorts(){
  try{
   const nowDay=Math.floor(Date.now()/86400000)
   const raw=localStorage.getItem(KEY)
   const prev=raw?JSON.parse(raw) as {firstDay:number,lastDay:number}:{firstDay:nowDay,lastDay:nowDay}
   const diff=nowDay-prev.firstDay
   if(nowDay>prev.lastDay){
    if(diff===1)this.track('d1_return')
    if(diff>=7&&diff<=14)this.track('d7_return')
   }
   localStorage.setItem(KEY,JSON.stringify({firstDay:prev.firstDay,lastDay:nowDay}))
  }catch{/* storage optional */}
 }

 track(event:TelemetryEvent,meta?:Record<string,string|number|boolean>,onceKey?:string){
  if(!this.enabled)return
  if(onceKey){
   if(this.sent.has(onceKey))return
   this.sent.add(onceKey)
  }
  this.queue.push({event,ts:Date.now(),meta})
  if(this.queue.length>40)this.queue.shift()
  if(this.queue.length>=8)this.flush()
 }

 flush(){
  if(!this.enabled||!this.endpoint||!this.queue.length||typeof navigator==='undefined')return
  const batch=JSON.stringify(this.queue.splice(0))
  try{navigator.sendBeacon?.(this.endpoint,batch)}catch{/* never disturb play */}
 }

 get history(){return this.queue}
}
