import {orchard,bend,merge} from './orchard.ts'
import survey from '../../assets-src/valley/survey.json' with {type:'json'}
import layout from '../../content/valley/arrival.json' with {type:'json'}

export const {seed,deckHalfLength:halfDeck,deckHalfWidth:deckW,railHalfWidth:railW,railHeight}=layout
// Local north follows S to B. Rotate the survey as one rigid transform.
const [[x0,z0],[x1,z1]]=layout.anchors
const theta=Math.atan2(x1-x0,z0-z1)
const [,bridge,rail,mill]=layout.anchors.map(([x,z])=>({
 x:(x-x0)*Math.cos(theta)+(z-z0)*Math.sin(theta),
 s:(x-x0)*Math.sin(theta)-(z-z0)*Math.cos(theta)
}))
export const B=bridge.s,F=rail.s,M=mill.s
export const clamp=(a:number,b:number,c:number)=>Math.max(b,Math.min(c,a))
export function ease(x:number){
 x=clamp(x,0,1)
 return x*x*(3-2*x)
}
export function trailX(s:number){
 if(s<=B)return 0
 if(s<F)return rail.x*((s-B)/(F-B))**3
 const u=clamp((s-F)/(M-F),0,1)
 const k=3*rail.x/(F-B)*(M-F)
 return rail.x+k*u*(1-u)**2+(mill.x-rail.x)*ease(u)
}
export const loop=orchard(mill.x,trailX(merge))
export function roadDistance(x:number,s:number){
 const d=Math.abs(x-trailX(s))
 if(s<0)return Math.hypot(d,Math.max(0,-s-6))
 if(s<248)return d
 return Math.min(s>bend?Math.hypot(d,s-bend):d,loop.distance(x,s))
}
// Half widths and depths in metres. The same planes drive scenery, cues and contacts.
export const pool={...layout.pool,x:trailX(layout.pool.s),id:'pool'} as const
export const overhead=[
 {...layout.oak,x:trailX(layout.oak.s),id:'oak'},
 {...layout.canvas,x:trailX(layout.canvas.s),id:'canvas'}
] as const
export const split={s:F,x:rail.x,width:railW+.48,id:'rail'} as const
export const efforts=[pool,overhead[0],split,overhead[1]] as const
export function trailWidth(s:number){
 return 3.75+1.75*ease(1-Math.abs(s-F)/24)+1.1*ease((s-252)/26)
}
// The height field is identical for riding and rendering. While building a
// terrain strip, reuse the longitudinal terms for every sample in a row.
function slopeAt(s:number){
 return 4.5*ease((B-halfDeck-s)/82)+6*ease((s-B-halfDeck)/80)
       -2.5*ease((s-F)/48)+6*ease((s-F-46)/75)
}
function relief(x:number,s:number,center:number,slope:number,hillWeight:number,sideWeight:number,ridgeWeight:number,bank:number){
 const d=Math.abs(x-center)
 const side=d<=5?0:ease((d-5)/36)*(2.5+2*Math.sin(x*.12-s*.04)+2.2*Math.cos(-s*.09-x*.04))
 const hills=d<=21?0:ease((d-21)/85)*hillWeight*(16+7*Math.sin(.036*x+.037*s)+4*Math.cos(.07*x-.023*s))
 const ridge=ridgeWeight*ease((x+24)/24)*ease((82-x)/24)
 return slope+(hills+side*sideWeight)*(1-ridge)-bank
  +(ridge?ridge*(2.6*ease((s-286)/46)+1.35*Math.sin((x-8)*.085)):0)
}
export function terrain(x:number,z:number){
 const s=-z,edge=Math.abs(s-B)-halfDeck
 return relief(x,s,trailX(s),slopeAt(s),ease(edge/47),ease(edge/17),ease((s-252)/34),3.2*ease(-edge/6))
}
export function terrainRow(s:number){
 const edge=Math.abs(s-B)-halfDeck,center=trailX(s),slope=slopeAt(s)
 const hill=ease(edge/47),side=ease(edge/17),ridge=ease((s-252)/34),bank=3.2*ease(-edge/6)
 return (x:number)=>relief(x,s,center,slope,hill,side,ridge,bank)
}
export interface Point{x:number;z:number}
export type Surface='wood'|'grass'|'dirt'|'water'
export type Obstacle={x1:number;x2:number;z1:number;z2:number;kind:'wall'|'jump'|'bank'|'edge'|'trunk'}
export const obstacles:Obstacle[]=[]
function add(x1:number,x2:number,z1:number,z2:number,kind:Obstacle['kind']){
 obstacles.push({x1,x2,z1,z2,kind})
}
for(const sign of [-1,1]){
 const x=sign*deckW
 add(x-.09,x+.09,-B-halfDeck,-B+halfDeck,'wall')
 add(sign<0?-130:deckW,sign<0?-deckW:165,-B-halfDeck+.5,-B+halfDeck-.5,'bank')
}
add(rail.x-railW,rail.x+railW,-F-.06,-F+.06,'jump')
add(-130,165,18,20,'edge')
add(-8.18,8.18,13.85,14.15,'wall')
add(-130,165,-362,-361,'edge')
add(-75,-74,-365,20,'edge')
add(114,115,-365,20,'edge')
export const millX=mill.x+11,millZ=-M-8
add(millX-3.94,millX+3.94,millZ-3.94,millZ+3.94,'trunk')
export const trees=survey.groves.map(([x,s,r])=>[x,-s,r])
for(const [x,s,r] of survey.houses) add(x-4.3*r,x+4.3*r,-s-4*r,-s+4*r,'trunk')
export const stoneFence:number[][]=[]
for(const [x,s,r] of survey.houses){
 for(let j=0;j<17;j++){
  const u=x+5.7*r+j*.92,v=s-3+Math.sin(j*.4)
  if(roadDistance(u,v)<Math.max(13,trailWidth(v)+2)||u>113||s>326)continue
  stoneFence.push([u,v,j])
  add(u-.46,u+.46,-v-.35,-v+.35,'wall')
 }
}
const arch=survey.arch
add(arch.x-5,arch.x+5,-arch.s-2,-arch.s+2,'trunk')
for(const [x,z,r] of trees)add(x-r*.59,x+r*.59,z-r*.59,z+r*.59,'trunk')
for(const o of overhead)for(const side of [-1,1]){
 if(o.id==='oak'&&side===1)continue
 const x=o.x+side*5.95,r=o.id==='oak'?.44:.10
 add(x-r,x+r,-o.s-r,-o.s+r,'trunk')
}
// Keep the outside rail just beyond the road shoulder, with openings at both ends.
export const orchardFence=loop.points.slice(0,169).flatMap((q,i)=>{
 if(i%4)return []
 const r=loop.points[i+1],a=Math.atan2(r.x-q.x,r.s-q.s),side=i<124?1:-1
 const x=q.x+side*6.3*Math.cos(a),s=q.s-side*6.3*Math.sin(a)
 return roadDistance(x,s)<5.55?[]:[{i,x,s,a,side}]
})
const orchardWalls:Obstacle[]=[]
for(const [j,p] of orchardFence.entries()){
 const q=orchardFence[j+1]
 if(!q||q.i!==p.i+4||q.side!==p.side)continue
 for(let i=0;i<3;i++){
  const x=p.x+(q.x-p.x)*i/3,s=p.s+(q.s-p.s)*i/3
  const xx=x+(q.x-p.x)/3,ss=s+(q.s-p.s)/3
  orchardWalls.push({x1:Math.min(x,xx)-.09,x2:Math.max(x,xx)+.09,z1:-Math.max(s,ss)-.09,z2:-Math.min(s,ss)+.09,kind:'wall'})
 }
}
export const fenceRuns=[[6,29],[40,65],[103,131],[240,256]]
for(const sign of [-1,1])for(const [s1,s2] of fenceRuns)for(let i=0,n=s1>F?40:8;i<n;i++){
 const a=s1+(s2-s1)*i/n,b=s1+(s2-s1)*(i+1)/n
 const l=trailX(a)+sign*6.6,r=trailX(b)+sign*6.6
 add(Math.min(l,r)-.05,Math.max(l,r)+.05,-b,-a,'wall')
}
export function materialAt(x:number,z:number):Surface{
 if(Math.abs(z+B)<=halfDeck+1e-7)return Math.abs(x)<=deckW?'wood':'water'
 return roadDistance(x,-z)<trailWidth(-z)?'dirt':'grass'
}
const orchardObstacles=obstacles.concat(orchardWalls)
export class Course {
 sampleSupport(x:number,z:number){
  const material=materialAt(x,z)
  const height=material==='wood'?0:terrain(x,z)
  const dx=material==='wood'?0:(terrain(x-.1,z)-terrain(x+.1,z))*5
  const dz=material==='wood'?0:(terrain(x,z-.1)-terrain(x,z+.1))*5
  const l=1/Math.hypot(dx,1,dz)
  return {height,normal:{x:dx*l,y:l,z:dz*l},material,valid:material!=='water',layer:material==='wood'?'deck':'land'}
 }
 // Segment against expanded boxes. Return the first entering face, including diagonal passes.
 sweep(from:Point,to:Point,r:number,clearsRail=false,solids?:Obstacle[]){
  let best=2,nx=0,nz=0,kind:Obstacle['kind']|undefined
  const dx=to.x-from.x,dz=to.z-from.z
  for(const o of solids??(Math.min(from.z,to.z)<-250?orchardObstacles:obstacles)){
   if(o.kind==='jump'&&clearsRail)continue
   const l=o.x1-r,h=o.x2+r,b=o.z1-r,t=o.z2+r
   if(Math.max(from.x,to.x)<l||Math.min(from.x,to.x)>h||Math.max(from.z,to.z)<b||Math.min(from.z,to.z)>t)continue
   const nearX=dx?((dx>0?l:h)-from.x)/dx:-Infinity
   const nearZ=dz?((dz>0?b:t)-from.z)/dz:-Infinity
   const farX=dx?((dx>0?h:l)-from.x)/dx:Infinity
   const farZ=dz?((dz>0?t:b)-from.z)/dz:Infinity
   const entry=Math.max(nearX,nearZ)
   if(entry< -1e-7||entry>1||entry>=best||entry>Math.min(farX,farZ))continue
   best=entry;kind=o.kind
   nx=nearX>=nearZ?-Math.sign(dx):0
   nz=nearX<nearZ?-Math.sign(dz):0
  }
  return kind?{kind,nx,nz,time:best}:null
 }
}
export const world=new Course()
