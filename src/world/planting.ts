import {B,F,trailX,trailWidth,terrain,halfDeck,trees} from './surface.ts'
import {allowed,landmarkClear,survey,chunk} from './land.ts'
export function seed(n:number){
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
}
export type Patch=[number,number,number,number,number,number] // x, along trail, tile, width, height, tint
export function woodland(){
 const rand=seed(12389),rows:Patch[]=[]
 for(let i=0;i<4000;i++){
  const s=rand()*582-135,x=rand()*458-203
  const d=Math.abs(x-trailX(s)),grove=Math.sin(x*.157+s*.089)+Math.sin(s*.223-x*.094)
  const h=(3+rand()*8)*(d>85?1.05:.85)
  if(d<17||!allowed(x,s,4)||!landmarkClear(x,s,h*.4)||grove<.28&&rand()<.81)continue
  const tile=d>70?14:rand()<.21?13:rand()<.82?2:12
  rows.push([x,s,tile,h*(tile===14?1.23:tile===13?.33:1.14),h,.67+rand()*.38])
 }
 return rows
}
export function rocks(){
 const rand=seed(1300),rows:number[][]=[]
 for(let i=0;i<510;i++){
  const s=-18+rand()*362,r=.12+rand()**3*1.56,x=trailX(s)+(rand()>.5?-1:1)*(trailWidth(s)+rand()**2*32+r+.45)
  if(allowed(x,s,r))rows.push([x,s,r])
 }
 return rows
}
export function herbs(id:number,dense:boolean){
 const rand=seed(90384+id*732+(dense?18:0)),items:Patch[]=[]
 for(let i=0;i<(dense?1960:770);i++){
  const s=id*chunk+chunk*rand(),side=rand()<.5?-1:1
  const dist=rand()**2*(dense?10:20)
  const x=trailX(s)+side*(trailWidth(s)+.38+dist)
  const w=.48+rand()*.96
  if(!allowed(x,s,w*.48))continue
  const patch=Math.sin(s*.67+x*.84)+Math.sin(s*1.46-x*.37)
  const tile=patch>1.08&&rand()<.7?7:patch<-.64&&rand()<.63?6:rand()<.18?8:rand()<.53?4:5
  const h=(.24+rand()*.51)*(tile===4||tile===5?.82:1)
  items.push([x,s,tile,w*.79,h,.79+rand()*.33])
 }
 return items
}
export function margin(){
 const rand=seed(8914),items:Patch[]=[]
 for(let i=0;i<1050;i++){
  const s=rand()*367-23,x=trailX(s)+(rand()>.5?-1:1)*(trailWidth(s)+2+rand()**1.67*24)
  const h=.47+rand()**2*2.15
  if(allowed(x,s,h)&&Math.sin(s*.74+x*.3)>.13)items.push([x,s,11,h*1.52,h,.61+rand()*.39])
 }
 for(const [s0,side] of [[6,1],[17,1],[39,-1],[55,1],[101,-1],[141,1],[156,-1],[207,1],[261,-1],[283,1],[292,-1]]){
  for(let j=0;j<25;j++){
   const s=s0+rand()*6,x=trailX(s)+side*(trailWidth(s)+.74+rand()*2.85)
   const h=.78+rand()*1.02
   if(allowed(x,s,.54))items.push([x,s,9,h*.59,h,.92+rand()*.24])
  }
 }
 for(let i=0;i<900;i++){
  const x=(rand()<.5?-1:1)*(5+rand()**2*87),s=B+(rand()<.5?-1:1)*(halfDeck-2.1+rand()*2)
  items.push([x,s,10,.72+rand(),.85+rand()*.96,.8+rand()*.25])
 }
 return items
}
export function shades(){
 const shadows=trees.map(([x,z,r])=>[x,-z,4.7*r,.58])
 for(const [x,s,,w,h] of woodland())shadows.push([x,s,Math.min(h,w)*.45,.34])
 for(const [x,s,r] of rocks())shadows.push([x,s,r,.33])
 for(const [x,s,r] of survey.houses)shadows.push([x,s,r*7,.5])
 shadows.push([-5.95,125,5.6,.53],[65,310,7,.57])
 return shadows
}
