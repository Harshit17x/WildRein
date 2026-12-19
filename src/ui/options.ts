import './options.css'
import {actions,bind,defaults,resolve,short,preferences,type Access} from '../input/preferences.ts'
import type {RideSound} from '../audio/ride.ts'

let config=preferences()
let touch=false
export const captions=()=>config.captions
export const usesTouch=()=>touch
export const keyName=(action:string)=>short(config.keys[action])
export const prefix=(action:string)=>touch?'':keyName(action)+'  '
export const mapped=(code:string)=>resolve(config.keys,code)
const levels=['Muted','25%','50%','75%','100%'].map((s,i)=>'<option value="'+i*25+'">'+s+'</option>').join('')
const layers=['hooves','ambience','bells','music'] as const
export function options(menu:HTMLDialogElement,raw:Access|undefined,audio:RideSound,save:()=>void){
 config=preferences(raw)
 const node=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
 const select=(id:string)=>node<HTMLSelectElement>(id)
 const check=(id:string)=>node<HTMLInputElement>(id)
 const device=matchMedia('(pointer:coarse), (max-width:700px)')
 const labels=Array.from(document.querySelectorAll('kbd'),el=>{
  const name=el.textContent!
  return {el,code:name==='Shift'?'ShiftLeft':name==='Space'?name:'Key'+name}
 })
 const tabs=[...menu.querySelectorAll<HTMLButtonElement>('[data-page]')]
 let waiting=''
 function refresh(){
  touch=config.touch==='auto'?device.matches:config.touch==='on'
  const root=document.documentElement.classList
  root.toggle('touch',touch)
  root.toggle('mirror',config.mirror)
  root.toggle('large',config.size>100)
  root.toggle('quiet',!config.captions)
  root.toggle('still',check('comfort').checked)
  audio.mix(config)
  for(const {el,code} of labels)if(config.keys[code])el.textContent=keyName(code)
  for(const key in actions){
   const b=node('bind'+key)
   b.textContent=key===waiting?'…':keyName(key)
   b.setAttribute('aria-pressed',String(key===waiting))
  }
  node('keyStatus').textContent=waiting?'Press a letter, number, Space or left Shift for '+actions[waiting]+'. Esc cancels.':'Choose a key to change it. Occupied keys swap. Esc always pauses.'
  for(const [id,key,label] of [['pause','KeyP','Pause'],['view','KeyC','Camera'],['mute','KeyM','Sound']])
   node(id).title=label+' · '+keyName(key)
  menu.querySelector('.help')!.textContent='Brake twice to back up. Drag to look or click to lock. '+keyName('KeyX')+' centers the view.'
 }
 function page(name:string){
  waiting=''
  for(const tab of tabs){
   const active=tab.dataset.page===name
   tab.setAttribute('aria-pressed',String(active))
   node(tab.dataset.page!).hidden=!active
  }
  node('settingsBody').scrollTop=0
  refresh()
 }
 for(const tab of tabs)tab.onclick=()=>page(tab.dataset.page!)
 for(const id of layers){
  const slider=select(id)
  if(!slider)continue
  slider.innerHTML=levels
  slider.value=String(config[id]??75)
 }
 select('hudSize').value=String(config.size)
 select('touchMode').value=config.touch
 check('mirror').checked=config.mirror
 check('captions').checked=config.captions
 check('silent').checked=audio.muted
 menu.addEventListener('change',e=>{
  if(e.target===check('silent')&&check('silent').checked!==audio.muted)node('mute').click()
  for(const id of layers)if(select(id))config[id]=Number(select(id).value)
  config.touch=select('touchMode').value;config.size=Number(select('hudSize').value)
  config.mirror=check('mirror').checked;config.captions=check('captions').checked
  refresh()
 })
 node('keyList').innerHTML=Object.entries(actions).map(([key,label])=>
  '<div>'+label+'<button id="bind'+key+'" aria-label="Change '+label+'"></button></div>').join('')
 for(const key in actions)node('bind'+key).onclick=()=>{waiting=waiting===key?'':key;refresh()}
 node('defaultKeys').onclick=()=>{waiting='';config.keys=defaults();refresh();save()}
 menu.addEventListener('focusout',e=>{
  if(waiting&&e.target===node('bind'+waiting)){waiting='';refresh()}
 })
 device.onchange=refresh
 page('ridePage')
 return {
  get value(){return config},
  open(){check('silent').checked=audio.muted;page('ridePage')},
  capture(e:KeyboardEvent){
   if(!waiting||e.ctrlKey||e.metaKey||e.altKey||e.code==='Tab')return false
   e.preventDefault()
   if(e.repeat)return true
   if(e.code==='Escape')waiting=''
   else if(bind(config.keys,waiting,e.code)){waiting='';save()}
   else{node('keyStatus').textContent='Use a letter, number, Space or left Shift.';return true}
   refresh()
   return true
  }
 }
}
