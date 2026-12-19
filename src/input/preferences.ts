export const actions:Record<string,string>={
 KeyW:'Ride',KeyS:'Brake / back',KeyA:'Left',KeyD:'Right',ShiftLeft:'Sprint',Space:'Jump',
 KeyE:'Duck / sketch',KeyQ:'Duck / ford',KeyC:'View',KeyX:'Center',KeyM:'Mute',KeyT:'Recover',
 KeyR:'Restart',KeyG:'Sprint race',KeyN:'Third bell',KeyB:'Stable',KeyV:'Valley map',KeyP:'Pause',KeyH:'Neigh'
}
export type Bindings=Record<string,string>
export const defaults=():Bindings=>Object.fromEntries(Object.keys(actions).map(k=>[k,k]))
const allowed=(code:string)=>/^(Key[A-Z]|Digit[0-9]|Space|ShiftLeft)$/.test(code)
export function bind(keys:Bindings,action:string,code:string){
 if(!Object.hasOwn(actions,action)||!allowed(code))return false
 const other=Object.keys(actions).find(k=>keys[k]===code)
 if(other)keys[other]=keys[action]
 keys[action]=code
 return true
}
export function resolve(keys:Bindings,code:string){
 for(const key in actions)if(keys[key]===code)return key
 if(Object.hasOwn(actions,code))return ''
 return code
}
export const short=(code:string)=>code.replace(/^(Key|Digit)/,'').replace('ShiftLeft','Shift')
export type Access={keys:Bindings,mirror:boolean,touch:string,captions:boolean,size:number,ambience:number,hooves:number,bells:number,music?:number}
export function preferences(raw?:Partial<Access>):Access{
 const keys=defaults()
 // Preserve old riders' remaps even if H was already in use.
 const saved={...raw?.keys}
 if(!saved.KeyH){
  const assigned=Object.values(saved)
  saved.KeyH=['KeyH','KeyY','KeyU','KeyI','KeyO',...Object.keys(keys)].find(k=>!assigned.includes(k))??'KeyH'
 }
 const values=Object.keys(keys).map(k=>saved[k])
 if(new Set(values).size===values.length&&values.every(v=>typeof v==='string'&&allowed(v))){
  for(const k in keys)keys[k]=saved[k]
 }
 const volume=(v=100)=>[0,25,50,75,100].includes(v)?v:100
 return {keys,mirror:raw?.mirror===true,captions:raw?.captions!==false,
  touch:raw?.touch==='on'||raw?.touch==='off'?raw.touch:'auto',size:raw?.size===115?115:100,
  ambience:volume(raw?.ambience),hooves:volume(raw?.hooves),bells:volume(raw?.bells),music:raw?.music===undefined?75:volume(raw?.music)}
}
