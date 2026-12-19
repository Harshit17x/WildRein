import type {Profile} from './profile.ts'

export type AtelierSlot='bridle'|'charm'|'braid'|'decor'

export interface AtelierItem {
 id:number
 slot:AtelierSlot
 index:number
 name:string
 cost:number
 color:number
 desc:string
}

export const ATELIER_ITEMS:AtelierItem[]=[
 {id:0,slot:'bridle',index:1,name:'Braided Brass Bridle',cost:120,color:0xf2c162,desc:'Double-stitched leather with sunlit brass browband.'},
 {id:1,slot:'bridle',index:2,name:'Sea-Glass Cord',cost:200,color:0x63d6ce,desc:'Harbor twine braided from Saltwind beachglass.'},
 {id:2,slot:'bridle',index:3,name:'Moonlit Silver Bridle',cost:320,color:0xdde7f7,desc:'Pale Hollowwood trim that catches dusk lanterns.'},
 {id:3,slot:'charm',index:1,name:'Acorn Bell Charm',cost:90,color:0xd79b4e,desc:'Tiny orchard bell clipped near the saddle pommel.'},
 {id:4,slot:'charm',index:2,name:'Saltwind Sea-Glass',cost:160,color:0x5fd9d2,desc:'Polished green glass pendant from the Daybreak bay.'},
 {id:5,slot:'charm',index:3,name:'Brass Sun Medallion',cost:220,color:0xffca5c,desc:'Caravan charm echoing the Oak Bridge sun.'},
 {id:6,slot:'charm',index:4,name:'Hollowwood Moth Pin',cost:280,color:0xc9a9ff,desc:'Night-wing enamel charm carried by post riders.'},
 {id:7,slot:'braid',index:1,name:'Crimson Ribbon Braid',cost:110,color:0xc83e2b,desc:'Woven scarlet crest ribbon visible from the saddle.'},
 {id:8,slot:'braid',index:2,name:'Emerald Twine Braid',cost:150,color:0x3fa986,desc:'Forest canopy silk woven along the forelock.'},
 {id:9,slot:'braid',index:3,name:'Sunburst Silk Braid',cost:240,color:0xffc34d,desc:'Festival gold weave spun for champion rides.'},
 {id:10,slot:'decor',index:1,name:'Barn Lantern String',cost:180,color:0xffd98a,desc:'Warm paper lanterns strung across Stable Rise rafters.'},
 {id:11,slot:'decor',index:2,name:'Orchard Blossom Arch',cost:260,color:0xf2a79e,desc:'Pressed wildflowers framing your horse’s stall.'},
 {id:12,slot:'decor',index:3,name:'Hearth Brass Garland',cost:380,color:0xf6be60,desc:'Glowing brass garland hung above the keepsake rail.'}
]

export const totalAtelierCost=ATELIER_ITEMS.reduce((sum,it)=>sum+it.cost,0)

export interface AtelierState {
 mask:number
 bridle:number
 charm:number
 braid:number
 decor:number
}

export const freshAtelier=():AtelierState=>({mask:0,bridle:0,charm:0,braid:0,decor:0})

export function ensureAtelier(p:Profile):AtelierState{
 return p.atelier??=freshAtelier()
}

export function validAtelier(p:Profile){
 const a=p.atelier
 if(a===undefined)return true
 const int=(v:number,max:number)=>Number.isSafeInteger(v)&&v>=0&&v<=max
 return !!a&&int(a.mask,(1<<ATELIER_ITEMS.length)-1)&&int(a.bridle,3)&&int(a.charm,4)&&int(a.braid,3)&&int(a.decor,3)
}

export function ownsItem(p:Profile,id:number){
 if(!p.atelier)return false
 return !!(p.atelier.mask&(1<<id))
}

export function buyAtelier(p:Profile,id:number){
 const item=ATELIER_ITEMS.find(x=>x.id===id)
 if(!item)return {ok:false,msg:'Item unavailable.'}
 const a=ensureAtelier(p)
 const owned=!!(a.mask&(1<<id))
 if(!owned){
  if(p.gold<item.cost)return {ok:false,msg:'Need '+(item.cost-p.gold)+' more gold.'}
  p.gold-=item.cost
  a.mask|=1<<id
 }
 a[item.slot]=item.index
 return {ok:true,purchased:!owned,msg:(owned?'Equipped ':'Crafted & equipped ')+item.name+'.'}
}

export function unequipAtelier(p:Profile,slot:AtelierSlot){
 const a=ensureAtelier(p)
 a[slot]=0
 return 'Removed '+slot+'.'
}
