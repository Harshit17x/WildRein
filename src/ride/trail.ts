import {B,F,M,trailX,efforts,loop,clamp,terrain} from '../world/surface.ts'
import {bend,merge} from '../world/orchard.ts'
import {horse,type RideState,type RideEvent} from './horse.ts'
import type {RideCommand} from '../input/actions.ts'

export const homeWidth=4.8
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
const path:{x:number,s:number,d:number}[]=[]
function add(x:number,s:number){
 const last=path.at(-1)
 path.push({x,s,d:last?last.d+Math.hypot(x-last.x,s-last.s):0})
}
for(let s=0;s<bend;s++)add(trailX(s),s)
for(const p of loop.points)add(p.x,p.s)
const join=path.length-1
for(let s=merge-1;s>=0;s--)add(trailX(s),s)
const end=path.length-1
export const length=path[end].d
// Keep the six existing bond IDs. The orchard has its own two directional gates.
const checkpoints=[0,Math.round(B),Math.round(F),Math.round(M),bend+45,bend+96,end-Math.round(F),end-Math.round(B),end]
const gateWidths=[4.5,11,8,9,9,11,4.5,homeWidth]
const planes=[B,F,M,loop.points[45].s,loop.points[96].s,F,B,0]
const names=['Oak Bridge','Split Rail','Red Sail Mill','Orchard Bend','Orchard gate','Split Rail','Oak Bridge','Stable Rise']
function at(i:number){return path[clamp(i,0,end)]}
function face(i:number){const a=at(i-2),b=at(i+2);return Math.atan2(b.x-a.x,b.s-a.s)}
export class Trail {
 next=0
 orchard=0
 complete=false
 railStops=0
 stopped=false
 guided=false
 private clears=new Set<string>()
 get clean(){return this.clears.size}
 get leg(){return this.next<3?this.next:this.next===3?3+this.orchard:this.next+2}
 reset(){this.next=this.orchard=0;this.complete=false;this.clears.clear();this.clearRetry()}
 private clearRetry(){this.railStops=0;this.stopped=this.guided=false}
 credit(e:RideEvent,h:RideState){
  if(e.type==='refuse'&&e.foot==='jump'&&!this.stopped&&(this.leg===1||this.leg===5)){
   this.railStops++;this.stopped=true
  }
  if(this.complete||e.type!=='clear'||h.speed<=0)return
  const leg=this.next>=3?1:0
  if(Math.cos(h.yaw)*(leg?-1:1)<=0)return
  const stage=efforts.findIndex(o=>o.id===e.foot)
  const expected=leg?[5,4,4,3]:[0,1,2,2]
  if(this.next!==expected[stage])return
  this.clears.add(leg+'-'+e.foot)
 }
 private nearest(h:RideState){
  const leg=this.leg
  let best=Infinity,index=0
  for(let i=Math.max(0,checkpoints[leg]-48);i<=checkpoints[leg+1];i++){
   const p=path[i],d=(p.x-h.x)**2+(p.s+h.z)**2
   if(d<best){best=d;index=i}
  }
  return index
 }
 guidance(h:RideState){
  const index=this.nearest(h),p=at(index),leg=this.leg
  const gap=Math.hypot(p.x-h.x,p.s+h.z)
  const limit=checkpoints[leg+1]
  const aim=at(Math.min(index+14,limit+2))
  const delta=wrap(Math.atan2(aim.x-h.x,aim.s+h.z)-h.yaw)
  const distance=Math.max(0,at(limit).d-p.d+gap)
  let turn=''
  if(gap>11||Math.abs(delta)>1.45)turn=gap>11?'Off trail':Math.abs(delta)>2.45?'Turn around':delta<0?'↰  Return left':'↱  Return right'
  else if(index>=272&&index<bend-5)turn='↰  Left after the mill · '+Math.round(at(bend).d-p.d)+' m'
  else if(index>=bend-5&&leg<5)turn='↶  Follow the left bend'
  else if(leg===5&&index<join-7)turn=index<bend+130?'Right bend ahead':'↱  Bear right for home'
  else if(index>181&&index<213)turn='↱  Follow the bend right'
  else if(index>=join&&index<end-220)turn='↰  Follow the trail left'
  else if(index>=end-38)turn='Finish under the arch'
  else if(Math.abs(delta)>.32)turn=delta<0?'↰  Steer left':'↱  Steer right'
  return {turn,name:names[leg],distance,lost:gap>11,delta}
 }
 guide(h:RideState,c:RideCommand){
  if(c.steer||!c.drive||c.drive<0||h.speed<.5||!h.grounded)return c
  const i=this.nearest(h),p=at(i)
  if(i>end-6)return c
  if(Math.hypot(h.x-p.x,h.z+p.s)>6||Math.abs(wrap(face(i)-h.yaw))>1.15)return c
  const q=at(i+Math.round(5+h.speed*.45)),dx=q.x-h.x,ds=q.s+h.z
  const angle=wrap(Math.atan2(dx,ds)-h.yaw)
  const rate=2*h.speed*Math.sin(angle)/Math.max(2,Math.hypot(dx,ds))
  const steer=clamp(rate/Math.min(1.484,8/h.speed),-1,1)
  if(this.guided)return {...c,steer,drive:Math.min(c.drive,.92),sprint:false}
  const curve=i>=bend-16&&i<join
  const pace=i>=bend+85?8.8:11.6
  return {...c,steer,drive:curve?Math.min(c.drive,pace/12.5):c.drive,sprint:curve?false:c.sprint}
 }
 advance(h:RideState,prev:Pick<RideState,'x'|'z'>){
  if(this.stopped&&Math.abs(-h.z-F)>2.5)this.stopped=false
  if(this.complete||h.speed<0)return ''
  const leg=this.leg
  const p=loop.points[leg===3?45:96]
  const s=planes[leg]
  const dir=leg<3?1:-1
  const side=leg===3
  const before=side?prev.x-p.x:(prev.z+s)*dir
  const after=side?h.x-p.x:(h.z+s)*dir
  if(before<=0||after>0)return ''
  const t=before/(before-after)
  const x=prev.x+(h.x-prev.x)*t,z=prev.z+(h.z-prev.z)*t
  const gap=side?Math.abs(z+s):Math.abs(x-(leg===4?p.x:trailX(s)))
  if(gap>gateWidths[leg])return ''
  this.clearRetry()
  if(leg===7){
   this.complete=true
   h.distance=Math.max(0,h.distance-Math.hypot(h.x-x,h.z-z))
   h.x=x;h.z=0;h.speed=h.turn=0;h.sprinting=false
   if(h.grounded)h.y=terrain(x,0)
   return 'Home'
  }
  if(leg===3||leg===4){this.orchard++;return leg===4?'Homeward · Stable Rise':''}
  this.next++
  return ''
 }
 recover(guided=false){
  this.guided=guided&&this.stopped&&this.railStops>=2
  this.stopped=false
  const i=[0,Math.round(F)-43,Math.round(F)+24,Math.round(M)+1,bend+49,bend+102,end-Math.round(B)-41,end-Math.round(B)+22][this.leg]
  const p=at(i)
  return horse(p.x,-p.s,face(i))
 }
}
