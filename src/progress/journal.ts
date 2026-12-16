import type {Profile} from './profile.ts'
import {levels} from './bond.ts'
import type {Result} from '../race/race.ts'

export const ribbons=['Poppy','Kingfisher','Sunflower','Heather','Wild mint','Rosewater','Moonrise']
export const thread=[0xf15638,0x37bdee,0xffbe36,0xb382ed,0x36d6ab,0xf790b0,0xffefc2]
export const dayNumber=()=>Math.floor(Date.now()/86400000)
export function featured(day=dayNumber()){
 return {course:day%3,rival:1+day%5}
}
export function newBook(){
 return {days:0,last:-1,duel:-1,duels:0,ribbon:-1,trail:0,home:0,
  rivals:[0,0,0],clean:[0,0,0],traces:['','',''],ghost:false}
}
export function validBook(b:ReturnType<typeof newBook>){
 const count=(v:number,max=999999999)=>Number.isSafeInteger(v)&&v>=0&&v<=max
 const index=(v:number,max=999999998)=>Number.isSafeInteger(v)&&v>=-1&&v<=max
 const three=(a:unknown[])=>Array.isArray(a)&&a.length===3
 return !!b&&count(b.days)&&index(b.last)&&index(b.duel)&&count(b.duels)&&count(b.home)&&count(b.trail,8)&&
  index(b.ribbon,Math.min(7,b.days)-1)&&typeof b.ghost==='boolean'&&
  three(b.clean)&&b.clean.every(v=>count(v,32))&&three(b.rivals)&&b.rivals.every(v=>count(v,62))&&
  three(b.traces)&&b.traces.every(s=>typeof s==='string'&&s.length<=8004&&/^[A-Za-z0-9+/=]*$/.test(s))
}
// The calendar advances only after play. Missed dates and clock rollback never remove awards.
export function stamp(p:Profile,day=dayNumber()){
 const b=p.book
 if(day<=b.last)return false
 b.last=day
 if(b.days<7&&(b.days===0||b.ribbon===b.days-1))b.ribbon=b.days
 b.days++
 const marks=p.bonds[p.mount]
 const slot=[14,15,16,30,31].find(n=>!marks.includes(n))
 if(slot!==undefined)marks.push(slot)
 return true
}
export function recordRace(p:Profile,id:number,result:Pick<Result,'order'|'clean'>,day=dayNumber()){
 const b=p.book,goal=featured(day)
 stamp(p,day)
 b.clean[id]=Math.max(b.clean[id],result.clean)
 const beaten=result.order.slice(result.order.indexOf(0)+1)
 for(const other of beaten)b.rivals[id]|=1<<other
 if(day>b.duel&&goal.course===id&&beaten.includes(goal.rival)){
  b.duels++;b.duel=day
 }
}
export function ribbonNews(before:Profile,p:Profile){
 const b=p.book
 if(b.days===before.book.days)return ''
 const earned=b.days<=7?ribbons[b.days-1]+' ribbon':'Ride day '+b.days
 const oldMarks=before.bonds[p.mount].length
 const grew=p.bonds[p.mount].length>oldMarks&&oldMarks<levels.at(-1)!
 return earned+(grew?' · Bond grew':'')
}
