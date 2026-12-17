import {horses,type Profile} from './profile.ts'

function rail(p:Profile):NonNullable<Profile['homeRail']>{
 return p.homeRail??={sketch:false,gear:horses.map(()=>null),songs:horses.map(()=>0)}
}
export function rememberFit(p:Profile){
 rail(p).gear[p.mount]={outfit:p.outfit,dye:p.dye}
}
export function saddleUp(p:Profile,id:number){
 if(!p.owned.includes(id)||p.mount===id)return false
 rememberFit(p)
 const set=rail(p).gear[id]
 p.mount=id
 if(set){p.outfit=set.outfit;p.dye=set.dye}
}
export const songs=['Daybreak','Rainfall','Homeward']
export function chooseCall(p:Profile,id:number,song:number){
 if(!p.owned.includes(id)||p.bonds[id].length<9||!songs[song])return false
 rail(p).songs[id]=song
}
export function openSketch(p:Profile){
 if(p.saddle?.post!==3)return false
 rail(p).sketch=true
}
export function lightBridge(p:Profile){
 const r=p.homeRail
 if(!r?.sketch||r.lantern!==undefined)return false
 r.lantern=p.mount
 p.gold+=25;p.xp+=40
}
export const seeking=(p:Profile)=>!!p.homeRail?.sketch&&p.homeRail.lantern===undefined
export const hooks=(p:Profile)=>[true,p.saddle?.post===3,!!p.delivery||p.medals.some(Boolean)]
