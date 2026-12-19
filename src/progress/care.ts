import type {Profile} from './profile.ts'
import {dayNumber} from './journal.ts'

export interface CareState {
 apples:number
 mud:number
 brushDay:number
 feedDay:number
 pats:number
}

export const freshCare=():CareState=>({apples:2,mud:0,brushDay:-1,feedDay:-1,pats:0})

export function ensureCare(p:Profile):CareState{
 return p.care??=freshCare()
}

export function validCare(p:Profile){
 const c=p.care
 if(c===undefined)return true
 const int=(v:number,max:number)=>Number.isSafeInteger(v)&&v>=0&&v<=max
 const day=(v:number)=>Number.isSafeInteger(v)&&v>=-1&&v<=999999999
 return !!c&&int(c.apples,20)&&int(c.mud,100)&&day(c.brushDay)&&day(c.feedDay)&&int(c.pats,999999999)
}

export function grantApple(p:Profile,amount=1){
 const c=ensureCare(p)
 const next=Math.min(20,c.apples+Math.max(0,Math.floor(amount)))
 const gained=next-c.apples
 c.apples=next
 return gained
}

export function addMud(p:Profile,amount:number){
 const c=ensureCare(p)
 c.mud=Math.min(100,Math.max(0,Math.round(c.mud+amount)))
}

function addCareBond(p:Profile,slot:number){
 const marks=p.bonds[p.mount]
 if(!marks.includes(slot)&&marks.length<14){marks.push(slot);return true}
 return false
}

export function brushHorse(p:Profile,day=dayNumber()){
 const c=ensureCare(p)
 const wasDirty=c.mud>0
 c.mud=0
 const firstToday=c.brushDay<day
 if(firstToday){
  c.brushDay=day
  addCareBond(p,day%2?15:14)
 }
 const name=p.names[p.mount]
 if(wasDirty)return name+'’s coat shines again'+(firstToday?' · Bond warmed':'')
 return firstToday?name+' leans happily into the brush':'Already gleaming clean'
}

const feedLines=[
 ' crunches the crisp orchard apple and nudges your sleeve.',
 ' sighs softly and takes a slow breath at your shoulder.',
 ' stamps an impatient hoof, then softens the moment it tastes honey.',
 ' blows cool mist across your palm, remembering Bellwater.'
]

export function feedApple(p:Profile,day=dayNumber()){
 const c=ensureCare(p)
 if(c.apples<=0)return {ok:false,msg:'Ride a trail or claim today’s post for apples.'}
 c.apples--
 const firstToday=c.feedDay<day
 if(firstToday){
  c.feedDay=day
  addCareBond(p,30)
 }
 return {ok:true,msg:p.names[p.mount]+(feedLines[p.mount]??feedLines[0])}
}

export function horseMood(p:Profile,day=dayNumber()){
 const c=p.care
 if(!c)return 'Rested & eager'
 if(c.mud>=45)return 'Mud-splashed · needs a brush'
 if(c.feedDay===day&&c.brushDay===day)return 'Glowing & devoted'
 if(c.brushDay===day)return 'Coat gleaming'
 if(c.feedDay===day)return 'Warm & fed'
 if(c.mud>0)return 'Dusty from the trail'
 return 'Eager to ride'
}

const patNotes=[
 ' flicks an ear toward the orchard and steadies her stride.',
 ' drops her head softly and breathes out warm air.',
 ' snorts eagerly beneath your palm, ready to fly.',
 ' tilts toward the wind like listening to distant water.'
]

export function patLine(breed:number,name:string,bonus=false){
 return name+(patNotes[breed]??patNotes[0])+(bonus?' · +3% calm':'')
}
