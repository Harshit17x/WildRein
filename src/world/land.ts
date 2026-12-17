import survey from '../../assets-src/valley/survey.json' with {type:'json'}
import {B,F,M,roadDistance,terrain,terrainRow,ease,halfDeck,trailX,trailWidth,millX,millZ} from './surface.ts'
export {survey}
export const chunk=64
export const cellIds=[-1,0,1,2,3,4,5]
// Indexed terrain strips require identical row widths. The loop needs extra
// samples only on the west side, up to 46 metres from the main track.
const offsets=[-330,-240,-180,-140,-115,-99,-86,-76,-67,
 ...Array.from({length:26},(_,i)=>-62+i*2),-10,-9,-8,-7,-6,-5,-4,-3,-2,-1,
 0,1,2,3,4,5,6,7,8,9,10,12,14,16,19,22,25,29,34,39,44,49,54,60,67,76,86,99,115,140,180,240,330]
export function columns(s:number){
 const c=trailX(s),height=terrainRow(s)
 return offsets.map(offset=>{
  const x=c+offset
  return [x,height(x),-s] as const
 })
}
export function bypass(s:number){
 const t=ease(1-Math.abs(s-F)/34)
 return 2.1+5.84*t
}
export function verge(x:number,s:number){
 const d=roadDistance(x,s)
 return Math.min(d-trailWidth(s),Math.abs(s-F)<32?Math.abs(d-bypass(s))-1.66:Infinity)
}
export function allowed(x:number,s:number,r:number){
 return verge(x,s)>r+.12&&Math.abs(s-B)>halfDeck+.45+r&&Math.hypot(x-millX,s+millZ)>4.55+r
}
export function landmarkClear(x:number,s:number,r:number){
 for(const [tx,ts] of [[survey.arch.x,survey.arch.s],[millX,-millZ]]){
  for(const start of [0,B,F]){
   if(s<=start||s>=ts)continue
   const u=(s-start)/(ts-start)
   if(Math.abs(x-(trailX(start)*(1-u)+tx*u))<r+u*9)return false
  }
 }
 return true
}
export const millHeight=terrain(millX,millZ)+survey.mill.hub
export const archHeight=terrain(survey.arch.x,-survey.arch.s)+survey.arch.height*.62
export function sight(s:number,tx:number,ts:number,y:number){
 const sx=trailX(s),sy=terrain(sx,-s)+2.35+(s===B?3.2:0)
 let min=Infinity
 for(let i=1;i<100;i++){
  const t=i/100
  min=Math.min(min,sy+(y-sy)*t-terrain(sx+(tx-sx)*t,-s-(ts-s)*t))
 }
 return {min,angle:Math.atan2(tx-sx,ts-s)*180/Math.PI}
}
export const stages=[0,B,F,M]
