import type {Profile} from './profile.ts'
import {dayNumber} from './journal.ts'
import {grantApple} from './care.ts'

export type SenderId='kit'|'nia'|'tomas'|'liv'|'idris'|'mara'|'nell'|'keeper'

export interface Postcard {
 slot:number
 season:string
 sender:SenderId
 title:string
 body:string
 favor:string
 rewardGold:number
 rewardApples:number
}

export const POSTCARDS:Postcard[]=[
 {slot:0,season:'Spring Meadow',sender:'kit',title:'Morning Oats at the Gate',body:'Left two orchard apples on the rail. Tell your horse the east wind smells like clover today.',favor:'Take a short ride and pat your horse with K',rewardGold:40,rewardApples:2},
 {slot:1,season:'Spring Meadow',sender:'nia',title:'Folded Twice',body:'Sorrel kicked a puddle into my boot before dawn. Meet me at Red Sail Sprint when you want a fast start.',favor:'Finish any Valley race cleanly',rewardGold:40,rewardApples:2},
 {slot:2,season:'Spring Meadow',sender:'tomas',title:'Spoke & Millwheel',body:'Oiled the second-lap lantern chain. Coal says the ridge bend feels faster when you keep your hands quiet.',favor:'Chain 2 clean obstacles in one run',rewardGold:45,rewardApples:2},
 {slot:3,season:'Summer Mill',sender:'liv',title:'Gap in the Wall',body:'Left fresh chalk marks on the inside line at Two Banks. Fable still looks left for a friend.',favor:'Take a race or Explore ride on Two Banks',rewardGold:45,rewardApples:2},
 {slot:4,season:'Summer Mill',sender:'keeper',title:'Glass After Rain',body:'The bay mirror calmed at sunrise. Thirteen tiny prints still show at low tide before the swell returns.',favor:'Visit Corsair’s Paradise or brush your horse',rewardGold:45,rewardApples:2},
 {slot:5,season:'Summer Mill',sender:'idris',title:'Waiting for the Foals',body:'Counted every youngster across Oak Bridge this morning. Juniper wants one late charge before supper.',favor:'Complete today’s spotlight race',rewardGold:50,rewardApples:2},
 {slot:6,season:'Autumn Orchard',sender:'mara',title:'Five Names in Silk',body:'My mother said the best trail riders leave room beside them. Come race whenever the wind settles.',favor:'Complete a race or claim a Valley seal',rewardGold:50,rewardApples:2},
 {slot:7,season:'Autumn Orchard',sender:'nell',title:'A Lantern on the Latch',body:'Wren remembers every bootstep on the gravel. If you pass Saltwind, pause a moment by the trough.',favor:'Feed an apple in Stable Rise today',rewardGold:50,rewardApples:2},
 {slot:8,season:'Autumn Orchard',sender:'kit',title:'Pressed Fern Leaf',body:'Found a cedar leaf tucked inside an old courier bag from Moonfen. The eastern rim holds more stories.',favor:'Explore The Forgotten Jungle or sketch a seal',rewardGold:55,rewardApples:2},
 {slot:9,season:'Frostpeak Post',sender:'nell',title:'An Initial in Lapis',body:'The snow flower inside Brinewick’s cloth wasn’t signed by Ada. Someone else rode north before winter.',favor:'Ride any story world or complete a daily duel',rewardGold:55,rewardApples:2},
 {slot:10,season:'Frostpeak Post',sender:'keeper',title:'Fourth Hour Chime',body:'The aqueduct carries warm spring water uphill now. Every lantern counts a foal brought safely home.',favor:'Finish any ride with zero missed efforts',rewardGold:60,rewardApples:2},
 {slot:11,season:'Frostpeak Post',sender:'kit',title:'Winter Bell Over Frostpeak',body:'High above the Valley ridge, a pale winter star keeps blinking back. One day soon, we ride north together.',favor:'Claim today’s winter courier stamp',rewardGold:75,rewardApples:3}
]

export interface PostState {
 stamps:number
 lastClaim:number
 favorDay:number
 claimedCount:number
}

export const freshPost=():PostState=>({stamps:0,lastClaim:-1,favorDay:-1,claimedCount:0})

export function ensurePost(p:Profile):PostState{
 return p.post??=freshPost()
}

export function validPost(p:Profile){
 const s=p.post
 if(s===undefined)return true
 const int=(v:number,max:number)=>Number.isSafeInteger(v)&&v>=0&&v<=max
 const day=(v:number)=>Number.isSafeInteger(v)&&v>=-1&&v<=999999999
 return !!s&&int(s.stamps,(1<<POSTCARDS.length)-1)&&day(s.lastClaim)&&day(s.favorDay)&&int(s.claimedCount,999999999)
}

export function dailyDispatch(p:Profile,day=dayNumber()){
 const count=p.post?.claimedCount??0
 const slot=count%POSTCARDS.length
 const nextSlot=(count+1)%POSTCARDS.length
 const alreadyClaimed=(p.post?.lastClaim??-1)>=day
 return {
  card:POSTCARDS[alreadyClaimed?Math.max(0,(count-1)%POSTCARDS.length):slot],
  nextCard:POSTCARDS[nextSlot],
  canClaim:!alreadyClaimed,
  totalStamps:POSTCARDS.filter((_,i)=>!!((p.post?.stamps??0)&(1<<i))).length,
  tomorrow:'Tomorrow at Stable Rise · '+POSTCARDS[nextSlot].sender[0].toUpperCase()+POSTCARDS[nextSlot].sender.slice(1)+' leaves “'+POSTCARDS[nextSlot].title+'”'
 }
}

export function claimDailyPost(p:Profile,day=dayNumber()){
 const state=ensurePost(p)
 if(day<=state.lastClaim)return {ok:false,msg:'Today’s postcard is already tucked in your journal.',gold:0,apples:0}
 const card=POSTCARDS[state.claimedCount%POSTCARDS.length]
 state.lastClaim=day
 state.stamps|=1<<card.slot
 state.claimedCount++
 p.gold+=card.rewardGold
 const apples=grantApple(p,card.rewardApples)
 return {ok:true,msg:'Claimed “'+card.title+'” · +'+card.rewardGold+' gold · +'+apples+' apples',gold:card.rewardGold,apples}
}
