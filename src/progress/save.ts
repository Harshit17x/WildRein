import {fresh,valid,type Profile} from './profile.ts'
type Store=Pick<Storage,'getItem'|'setItem'>
const bytes=(s:string)=>new TextEncoder().encode(s).length
export function pack(primary:Profile,backup:Profile){
 if(!valid(primary)||!valid(backup))throw Error('Invalid profile')
 const raw=JSON.stringify({primary,backup})
 if(bytes(raw)>64000)throw Error('Save too large')
 return raw
}
const integer=(v:number)=>Number.isSafeInteger(v)&&v>=0
export class Save{
 key:string
 p=fresh()
 warning=''
 private store?:Store
 private raw:string|null=null
 private good=fresh()
 private blocked=false
 private pending=false
 constructor(store?:Store,account='guest'){
  this.key='wildrein.stable.'+encodeURIComponent(account)
  try{
   this.store=store??window.localStorage
   this.raw=this.store.getItem(this.key)
  }catch{this.blocked=true;this.warning='Storage unavailable. Temporary ride.';return}
  if(this.raw===null)return
  try{
   if(bytes(this.raw)>64000)throw Error()
   const data=JSON.parse(this.raw)
   if(data.version===1&&integer(data.gold)&&integer(data.xp)&&Object.keys(data).every(k=>['version','gold','xp'].includes(k))){
    this.p={...fresh(),gold:data.gold,xp:data.xp}
   }else if(valid(data.primary)&&valid(data.backup))this.p=data.primary
   else{
    if(valid(data.primary))this.p=data.primary
    else if(valid(data.backup)&&!(data.primary?.version>2))this.p=data.backup
    throw Error()
   }
   this.p={...fresh(),...this.p}
   this.good=structuredClone(this.p)
  }catch{
   this.p={...fresh(),...this.p}
   this.blocked=true;this.warning='Unrecognized save protected. Temporary ride.'
  }
 }
 change(edit:(p:Profile)=>boolean|void){
  const draft=structuredClone(this.p)
  if(edit(draft)===false||JSON.stringify(draft)===JSON.stringify(this.p))return false
  draft.revision++
  if(!valid(draft))return false
  this.p=draft;this.pending=true;this.retry()
  return true
 }
 get canRetry(){return this.pending&&!this.blocked}
 retry(){
  if(this.blocked||!this.pending||!this.store)return
  try{
   if(this.store.getItem(this.key)!==this.raw){
    this.warning='Another save changed. Reload before continuing.';this.blocked=true;return
   }
   const raw=pack(this.p,this.good)
   this.store.setItem(this.key,raw)
   this.raw=raw;this.good=structuredClone(this.p);this.warning='';this.pending=false
  }catch{this.warning='Unsaved progress. Free storage and retry.'}
 }
}
export function openAccount(){
 let token=0
 return async (id:string,source:Promise<Store>)=>{
  const mine=++token,store=await source
  return mine===token?new Save(store,id):undefined
 }
}
