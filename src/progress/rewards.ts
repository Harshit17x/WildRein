import type {Profile} from './profile.ts'
import {addMud,grantApple} from './care.ts'
function unlock(p:Profile){
 const seals=p.seals.length,events=p.medals.filter(Boolean).length
 for(const [id,ready] of [true,seals>=2||events>=1,seals>=3||events>=2,(seals>=4||events>=3)&&p.seals.includes(3)].entries()){
  if(ready&&!p.owned.includes(id))p.owned.push(id)
 }
}
export function bond(p:Profile,id:number){
 const marks=p.bonds[p.mount]
 if(!Number.isInteger(id)||id<0||id>31||marks.includes(id))return false
 marks.push(id);return true
}
export function claim(p:Profile,id:number){
 if(!Number.isInteger(id)||id<1||id>10||p.seals.includes(id)||id===10&&!p.owned.includes(3))return false
 p.seals.push(id);p.gold+=20;p.xp+=id===10?100:40;bond(p,16+id);grantApple(p,1)
 unlock(p);return true
}
export function settle(p:Profile,seq:number,event:number,place:number,ticks:number){
 if(seq!==p.sequence+1||![0,1,2].includes(event)||!Number.isInteger(place)||place<1||place>6||!Number.isFinite(ticks)||ticks<=0)return false
 p.sequence=seq;p.recent.push(seq)
 if(p.recent.length>16)p.recent.shift()
 p.gold+=25+(6-place)*5;p.xp+=50;grantApple(p,1);addMud(p,18)
 p.medals[event]=Math.min(p.medals[event]||6,place)
 p.best[event]=Math.min(p.best[event]||Infinity,ticks)
 bond(p,27+event);unlock(p);return true
}
export function shop(p:Profile,id:number){
 if(![0,1,2,3].includes(id))return false
 if(!p.dyes.includes(id)){
  if(p.gold<60)return false
  p.gold-=60;p.dyes.push(id)
 }
 p.dye=id;return true
}
