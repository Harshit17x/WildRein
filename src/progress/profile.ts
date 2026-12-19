import {validCare,type CareState} from './care.ts'
import {validAtelier,type AtelierState} from './atelier.ts'
import {validPost,type PostState} from './postbox.ts'
import {validLadder,type LadderState} from './ladder.ts'
import {validSun,type SunBook} from '../sun/story.ts'
import {validWood,type Memory} from '../hollow/story.ts'
import {validCup,type Cup} from './cup.ts'
import {newBook,validBook} from './journal.ts'
import type {Access} from '../input/preferences.ts'
export const horses=[
 {name:'Sienna',breed:'Bay Mustang',trait:'Quick through tight bends. Your first trail partner.',gate:'Ready to ride',coat:'#b2653c'},
 {name:'Alba',breed:'Royal White',trait:'12% faster recovery with a gentler turn.',gate:'2 seals or 1 race',coat:'#f9ecd6'},
 {name:'Flint',breed:'Black Lightning',trait:'15% more sprint acceleration. Uses 12% more stamina.',gate:'3 seals or 2 different races',coat:'#464155'},
 {name:'Tidewalker',breed:'Tidewalker',trait:'Raises the stone road at Bellwater. Normal pace in races.',gate:'4 seals including Reed bank',coat:'#80c6c2'}
]
export const outfits=['Frontier','Trail Scout','Silk Racer']
export const dyes=['Evergreen','Mulberry','Kingfisher','Marigold']
export const pigments=[0x285a50,0x9f334a,0x2472aa,0xd79029]
export {ranks,levels,rank} from './bond.ts'
export function cleanName(text:string,id:number){
 return Array.from(text.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,18).join('')||horses[id].name
}
export function fresh(){
 return {sun:undefined as SunBook|undefined,wood:undefined as Memory|undefined,cup:undefined as Cup|undefined,coast:undefined as {high:boolean,marks:number,post:number,lit?:number,skiff?:number,beach?:number,ridge?:number,bells?:number,heard?:boolean}|undefined,
  delivery:undefined as {partner:number,won:boolean,wear?:boolean,waited:boolean,splits:number[],lens:number}|undefined,
  homeRail:undefined as {sketch:boolean,lantern?:number,gear:(null|{outfit:number,dye:number})[],songs:number[]}|undefined,
  saddle:undefined as {post:number,partner:number}|undefined,jungle:{seed:0,known:0,done:0,times:[0,0],phantom:false,rumours:0,awakened:0,explored:0,stars:0,starwake:false},book:newBook(),version:2,revision:0,xp:0,gold:0,mount:0,outfit:0,dye:0,owned:[0],dyes:[0],names:horses.map(h=>h.name),
  seals:[] as number[],bonds:horses.map(()=>[] as number[]),medals:[0,0,0],best:[0,0,0],sequence:0,recent:[] as number[],
  access:undefined as Access|undefined,posts:1,sketch:false,challenge:false,ground:'rise',settings:{mute:false,comfort:false,zoom:true,fov:62,quality:'auto',assist:true,dwell:false,camera:0},
  care:undefined as CareState|undefined,atelier:undefined as AtelierState|undefined,post:undefined as PostState|undefined,ladder:undefined as LadderState|undefined}
}
export type Profile=ReturnType<typeof fresh>
export function valid(p:Profile){
 const n=(v:number,max=999999999)=>Number.isSafeInteger(v)&&v>=0&&v<=max
 const list=(a:number[],max:number)=>Array.isArray(a)&&a.length<=max+1&&a.every(v=>n(v,max))&&new Set(a).size===a.length
 if(!p||!validCup(p)||!validWood(p)||!validSun(p)||!validCare(p)||!validAtelier(p)||!validPost(p)||!validLadder(p))return false
 const bay=p?.coast
 if(bay!==undefined&&(!bay||typeof bay.high!=='boolean'||!n(bay.marks,3)||!n(bay.post,3)||
  bay.beach!==undefined&&(!n(bay.beach)||!bay.beach)||bay.ridge!==undefined&&(!n(bay.ridge)||!bay.ridge)||
  bay.bells!==undefined&&!n(bay.bells,5)||bay.heard!==undefined&&(typeof bay.heard!=='boolean'||bay.heard&&bay.bells!==5)||
  bay.skiff!==undefined&&(!n(bay.skiff,3)||!Array.isArray(p.owned)||!p.owned.includes(bay.skiff))||
  bay.lit!==undefined&&(bay.marks!==3||!n(bay.lit,3)||!Array.isArray(p.owned)||!p.owned.includes(bay.lit))))return false
 const run=p?.delivery
 if(run!==undefined&&(!run||!n(run.partner,3)||!Array.isArray(p.owned)||!p.owned.includes(run.partner)||
  run.wear!==undefined&&(typeof run.wear!=='boolean'||run.wear&&!run.won)||typeof run.won!=='boolean'||typeof run.waited!=='boolean'||!n(run.lens)||
  !Array.isArray(run.splits)||run.splits.length!==3||!run.splits.every((t,i)=>n(t)&&t>(run.splits[i-1]??0))))return false
 const memory=p?.saddle
 if(memory!==undefined&&(!memory||!n(memory.post,3)||!n(memory.partner,3)||!Array.isArray(p.owned)||!p.owned.includes(memory.partner)))return false
 const rail=p?.homeRail
 if(rail!==undefined&&(!rail||typeof rail.sketch!=='boolean'||rail.sketch&&memory?.post!==3||
  rail.lantern!==undefined&&(!rail.sketch||!n(rail.lantern,3)||!p.owned.includes(rail.lantern))||
  !Array.isArray(rail.gear)||rail.gear.length!==horses.length||!rail.gear.every((g,i)=>g===null||
   g&&Array.isArray(p.owned)&&p.owned.includes(i)&&n(g.outfit,2)&&p.xp>=80*g.outfit&&n(g.dye,3)&&Array.isArray(p.dyes)&&p.dyes.includes(g.dye))||
  !Array.isArray(rail.songs)||rail.songs.length!==horses.length||!rail.songs.every(s=>n(s,2))))return false
 const j=p?.jungle
 if(j!==undefined&&(!j||!n(j.seed)||!n(j.known,16383)||!n(j.done,16383)||(j.done&j.known)!==j.done||
  !n(j.explored??0,4095)||!n(j.stars??0,15)||((j.stars??0)&(j.explored??0))!==(j.stars??0)||
  (j.starwake!==undefined&&(typeof j.starwake!=='boolean'||j.starwake&&j.stars!==15))||
  !n(j.rumours??0,63)||!n(j.awakened??0,63)||((j.awakened??0)&(j.rumours??0))!==(j.awakened??0)||
  !Array.isArray(j.times)||j.times.length!==2||!j.times.every(t=>n(t))||typeof j.phantom!=='boolean'))return false
 const s=p?.settings
 return !!p&&p.version===2&&(p.book===undefined||validBook(p.book))&&n(p.revision)&&n(p.xp)&&n(p.gold)&&n(p.sequence)&&n(p.outfit,Math.min(2,Math.floor(p.xp/80)))&&
  list(p.owned,3)&&p.owned.includes(0)&&p.owned.includes(p.mount)&&list(p.dyes,3)&&p.dyes.includes(0)&&p.dyes.includes(p.dye)&&
  Array.isArray(p.names)&&p.names.length===4&&p.names.every((v,i)=>typeof v==='string'&&cleanName(v,i)===v)&&
  list(p.seals,10)&&p.seals.every(i=>i>0)&&Array.isArray(p.bonds)&&p.bonds.length===4&&p.bonds.every(b=>list(b,31))&&
  Array.isArray(p.recent)&&p.recent.length<=16&&p.recent.every(i=>n(i,p.sequence))&&
  Array.isArray(p.medals)&&p.medals.length===3&&p.medals.every(i=>n(i,6))&&Array.isArray(p.best)&&p.best.length===3&&p.best.every(i=>Number.isFinite(i)&&i>=0)&&
  (p.posts===undefined||n(p.posts,7)&&!!(p.posts&1))&&[p.sketch,p.challenge].every(v=>v===undefined||typeof v==='boolean')&&
  ['rise','bridge','village','bank','island','mill'].includes(p.ground)&&!!s&&['auto','safe','balanced','high'].includes(s.quality)&&
  n(s.camera,2)&&n(s.fov,80)&&s.fov>=50&&[s.mute,s.comfort,s.zoom,s.assist,s.dwell].every(v=>typeof v==='boolean')
}
