/** Compute comfortable reading duration (ms) for a HUD subtitle prompt. */
export function readDurationMs(text:string){
 if(!text)return 0
 return Math.max(2200,Math.min(5400,Math.round(1250+text.length*48)))
}

/**
 * Pause-safe subtitle timer: triggers a situational prompt once on key change
 * for its natural reading duration, then clears until a new situation occurs.
 */
export class CaptionFeed{
 private key=''
 private remaining=0
 private lastNow=-1

 step(key:string,text:string,now:number,sticky=false){
  const dt=this.lastNow>=0?Math.min(250,Math.max(0,now-this.lastNow)):0
  this.lastNow=now
  if(!key||!text){
   if(!key)this.key=''
   this.remaining=0
   return ''
  }
  if(sticky){
   this.key=key
   this.remaining=readDurationMs(text)
   return text
  }
  if(key!==this.key){
   this.key=key
   this.remaining=readDurationMs(text)
   return text
  }
  if(this.remaining<=0)return ''
  this.remaining=Math.max(0,this.remaining-dt)
  return this.remaining>0?text:''
 }

 extend(key:string,minMs:number){
  if(this.key===key&&minMs>this.remaining)this.remaining=minMs
 }

 reset(){
  this.key='';this.remaining=0;this.lastNow=-1
 }
}
