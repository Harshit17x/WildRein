// Exercise the SDK adapter entirely in memory. The fake document never loads a URL.
import test from 'node:test'
import assert from 'node:assert/strict'
import {connect} from '../src/platform/crazygames.ts'
import {stamp} from '../src/progress/journal.ts'

test('SDK adapter pairs playback events, persists a ride and abandons stale account writes',async t=>{
 const events:string[]=[],slots=new Map<string,string>()
 let quota=false,account='guest',changed=()=>{},update=(_s:{muteAudio:boolean})=>{}
 const sdk={
  init:async()=>{},environment:'crazygames',
  game:{
   settings:{muteAudio:true},
   addSettingsChangeListener(fn:typeof update){update=fn},
   loadingStart(){events.push('loading')},loadingStop(){events.push('ready')},
   gameplayStart(){events.push('start')},gameplayStop(){events.push('stop')}
  },
  user:{isUserAccountAvailable:true,addAuthListener(fn:typeof changed){changed=fn}},
  data:{
   getItem(key:string){return slots.get(account+key)??null},
   setItem(key:string,value:string){
    if(quota)throw Error('quota')
    slots.set(account+key,value)
   }
  }
 }
 const globals={
  window:{CrazyGames:{SDK:sdk},setTimeout},
  document:{createElement:(tag:string)=>{assert.equal(tag,'script');return {}},
   head:{append:(el:HTMLScriptElement)=>{assert.equal(el.src,'https://sdk.crazygames.com/crazygames-sdk-v3.js');el.onload?.(new Event('load'))}}},
  location:{reload:()=>events.push('reload')}
 }
 for(const [key,value] of Object.entries(globals)){
  const prev=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{configurable:true,value})
  t.after(()=>{if(prev)Object.defineProperty(globalThis,key,prev);else Reflect.deleteProperty(globalThis,key)})
 }
 const p=await connect(),mute:boolean[]=[]
 p.bindMute(v=>mute.push(v));update({muteAudio:false})
 p.loaded();p.active(true);p.active(true);p.active(false);p.active(false)
 assert.deepEqual(events,['loading','ready','start','stop'])
 quota=true
 p.store.change(d=>stamp(d,20000))
 assert.equal(p.store.canRetry,true)
 quota=false;p.store.retry()
 assert.equal(p.store.warning,'')
 const reloaded=await connect()
 assert.equal(reloaded.store.p.book.days,1)
 reloaded.bindMute(v=>mute.push(v))
 reloaded.active(true)
 account='registered';changed()
 assert.deepEqual(events.slice(-3),['start','stop','reload'])
 assert.deepEqual(mute,[true,false,true,true])
 reloaded.store.change(d=>stamp(d,20001))
 assert.equal(slots.size,1)
 assert.equal((await connect()).store.p.book.days,0)
 account='guest'
 assert.equal((await connect()).store.p.book.days,1)
})
