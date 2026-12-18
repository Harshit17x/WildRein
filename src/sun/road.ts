import {Course,ease,type Point,type Obstacle} from '../world/surface.ts'

export const posts=[
 {s:96,x:0,name:'The Brass Hour',mark:'Feather',side:-1},
 {s:380,x:-106,name:'Palm Well',mark:'Sun',side:0},
 {s:650,x:96,name:'The Singing Cut',mark:'Wing',side:1},
 {s:846,x:46,name:'Windbreak',mark:'Call',side:0},
 {s:1160,x:0,name:'Table of Stars',mark:'Supper',side:0}
]
export const stops=[
 {s:211,side:1,text:'A milk tooth wrapped in blue thread. “I was six when I learnt to mend a rein.”'},
 {s:493,side:-1,text:'A recipe in two hands. “Mum wrote dates. I added lots.”'},
 {s:755,side:1,text:'A little brass punch. “The star under the tin is mine. I hit my thumb.”'}
]
const bends=[posts[0],posts[1],posts[2],posts[3],{x:-76,s:1000},posts[4]]
export function trail(s:number){
 for(let i=1;i<bends.length;i++){
  const a=bends[i-1],b=bends[i]
  if(s<=b.s)return a.x+(b.x-a.x)*ease((s-a.s-14)/(b.s-a.s-28))
 }
 return 0
}
export function sideRoad(s:number,i:number){
 const p=stops[i],u=(s-p.s)/89
 return trail(s)+p.side*48*(Math.abs(u)<1?Math.cos(u*Math.PI/2)**2:0)
}
export function distance(x:number,s:number){
 let d=Math.abs(x-trail(s))
 for(let i=0;i<3;i++)if(Math.abs(stops[i].s-s)<89)d=Math.min(d,Math.abs(x-sideRoad(s,i)))
 return d
}
export const wells=[[27,88],[-141,380],[82,845],[-38,1156]]
export function bed(x:number,s:number){
 for(const [u,v] of wells){
  const d=Math.hypot(x-u,(s-v)*.64)
  if(d<22)return -1.8+1.8*ease((d-10)/12)
 }
 const bank=ease((distance(x,s)-8)/36)
 const rise=posts.reduce((f,p)=>Math.min(f,ease((Math.abs(p.s-s)-26)/64)),1)
 return rise*(3.8+3.6*Math.sin(s*.044))+bank*(5+3.3*Math.sin(.073*x+.027*s)+2.5*Math.cos(.054*s-.045*x))
}
export class Desert extends Course{
 readonly jungle=true
 storm=0
 private walls:Obstacle[]=[]
 constructor(){
  super()
  for(const sign of [-1,1])this.block(sign*226,600,2,700)
  this.block(0,-48,239,2);this.block(0,1225,239,2)
 }
 block(x:number,s:number,w:number,d=w){
  this.walls.push({kind:'trunk',x1:x-w,x2:x+w,z1:-s-d,z2:-s+d})
 }
 override sweep(a:Point,b:Point,r:number,j=false){return super.sweep(a,b,r,j,this.walls)}
 override sampleSupport(x:number,z:number){
  const s=-z,height=bed(x,s)
  const nx=(bed(x-.2,s)-bed(x+.2,s))*2.5,nz=(bed(x,s+.2)-bed(x,s-.2))*2.5
  const n=1/Math.hypot(nx,1,nz)
  return {height,normal:{x:nx*n,y:n,z:nz*n},material:height<-.74?'water' as const:'dirt' as const,valid:true,layer:'land'}
 }
}
