import {extent,paths,gorges,land,noise,start} from './land.ts'
import {quarters} from './rim.ts'
import {clamp} from '../world/surface.ts'

export const xy=(n:number)=>360+339*n/extent
export const coord=(u:number)=>clamp((u*720-360)*extent/339,-extent+2,extent-2)
let terrain:HTMLCanvasElement|undefined
// One ink wash per elevation band. Bake the static relief once, overlay only
// charted landmarks and the rider on subsequent visits.
export function chart(){
 if(terrain)return terrain
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=720
 const c=sheet.getContext('2d')!
 c.fillStyle='#0d2327';c.fillRect(0,0,720,720)
 const palette=[[27,81,83],[96,72,43],[74,52,69],[46,56,86]]
 for(let v=20;v<700;v+=2){
  let last=0
  for(let u=20;u<700;u+=2){
   const x=coord(u/720),z=coord(v/720),y=land(x,z)
   const edge=Math.max(Math.abs(x),Math.abs(z))
   const s=clamp((edge-710)/600,0,1)
   const mix=clamp(.5+(Math.abs(x)-Math.abs(z))/460,0,1)
   const [r,g,b]=palette[z<0?3:0].map((a,i)=>a+mix*(palette[x<0?2:1][i]-a))
   const level=Math.floor(y/7)
   const lit=clamp(1+.006*y+.05*(y-last)+noise(u,v,7)*.13,.61,1.45)
   const light=lit*(level!==Math.floor(last/7)?1.24:1)
   c.fillStyle='rgb('+[(22+(r-22)*s)*light,(61+(g-61)*s)*light,(51+(b-51)*s)*light].join(',')+')'
   c.fillRect(u,v,2,2);last=y
  }
 }
 c.strokeStyle='#fee1a324';c.lineWidth=1
 for(let i=60;i<720;i+=60){c.beginPath();c.moveTo(i,20);c.lineTo(i,700);c.moveTo(20,i);c.lineTo(700,i);c.stroke()}
 c.lineJoin='round';c.lineCap='round'
 for(const path of paths){
  c.beginPath();for(const p of path)c.lineTo(xy(p.x),xy(p.z))
  c.strokeStyle='#091d18';c.lineWidth=7;c.stroke()
  c.strokeStyle='#d8b87a';c.lineWidth=3;c.stroke()
 }
 c.fillStyle='#70e6db'
 for(const p of gorges)c.fillRect(xy(p.x)-12,xy(p.z)-3,24,6)
 c.beginPath();c.ellipse(xy(0),xy(1260),18,15,0,0,Math.PI*2);c.fill()
 c.strokeStyle='#b59259';c.lineWidth=2;c.strokeRect(13,13,694,694)
 c.save()
 c.font='bold 21px Georgia';c.fillStyle='#ffe5ad';c.lineWidth=5;c.strokeStyle='#0d2327'
 const ink=(s:string,x:number,z:number)=>{c.strokeText(s,x,z);c.fillText(s,x,z)}
 ink('↑ N',29,48);ink('Gate',xy(start.x)+15,xy(start.z))
 ink('200 m',30,672);c.fillRect(31,682,xy(200)-360,3)
 c.textAlign='center'
 for(const [i,q] of quarters.entries()){
  const x=xy(q.x)+(i===1?-49:i===2?55:0)
  ink(q.name,x,xy(q.z)+(i===0?41:i===3?-28:-35))
 }
 c.restore()
 terrain=sheet
 return sheet
}
