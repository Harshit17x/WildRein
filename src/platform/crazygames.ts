import {Save} from '../progress/save.ts'

type Settings={muteAudio:boolean}
type SDK={
 init():Promise<void>
 environment:string
 game:{
  settings:Settings
  addSettingsChangeListener(cb:(settings:Settings)=>void):void
  loadingStart():void
  loadingStop():void
  gameplayStart():void
  gameplayStop():void
 }
 user:{
  isUserAccountAvailable:boolean
  addAuthListener(cb:()=>void):void
 }
 data:Pick<Storage,'getItem'|'setItem'>
}

function loadSDK(){
 return new Promise<SDK>((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='https://sdk.crazygames.com/crazygames-sdk-v3.js'
  script.async=true
  script.onerror=()=>reject(Error('SDK unavailable'))
  script.onload=()=>{
   const sdk=(window as Window & {CrazyGames?:{SDK:SDK}}).CrazyGames?.SDK
   if(sdk)resolve(sdk)
   else reject(Error('Missing SDK'))
  }
  document.head.append(script)
 })
}

function notify(send:()=>void){
 try{void Promise.resolve(send()).catch(()=>{})}catch{/* telemetry must never block riding */}
}

export async function connect(){
 // A late init cannot replace a temporary stable or start a second session.
 let timeout:number|undefined
 const task=loadSDK().then(async sdk=>{await sdk.init();return sdk})
 const sdk=await Promise.race([task,new Promise<undefined>(resolve=>{
  timeout=window.setTimeout(resolve,4500)
 })]).catch(()=>undefined)
 clearTimeout(timeout)
 let current=true,playing=false,muted=false
 let applyMute=(value:boolean)=>{muted=value}
 let api:SDK|undefined
 if(sdk&&(sdk.environment==='local'||sdk.environment==='crazygames')){
  api=sdk
  notify(()=>sdk.game.loadingStart())
  notify(()=>{muted=!!sdk.game.settings.muteAudio})
  notify(()=>sdk.game.addSettingsChangeListener(s=>applyMute(!!s.muteAudio)))
  try{
   if(sdk.user.isUserAccountAvailable){
    sdk.user.addAuthListener(()=>{
     if(!current)return
     current=false
     applyMute(true)
     if(playing)notify(()=>sdk.game.gameplayStop())
     // Data has switched slots. Throw away every previous UI closure.
     location.reload()
    })
   }
  }catch{current=false}
 }
 function data(){
  if(!current||!api)throw Error('No active SDK slot')
  return api.data
 }
 // SDK Data already scopes its keys and migrates guest progress.
 const store=new Save({
  getItem:key=>data().getItem(key),
  setItem:(key,value)=>data().setItem(key,value)
 },'rider')
 return {
  store,
  bindMute(callback:(value:boolean)=>void){applyMute=callback;callback(muted)},
  loaded(){if(api)notify(()=>api.game.loadingStop())},
  active(on:boolean){
   if(!api||!current||playing===on)return
   playing=on
   notify(()=>on?api.game.gameplayStart():api.game.gameplayStop())
  }
 }
}
export type Portal=Awaited<ReturnType<typeof connect>>
