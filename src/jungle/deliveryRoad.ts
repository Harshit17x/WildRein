import {paths,distance} from './land.ts'
import {posts} from './rim.ts'
import {clamp,type Point} from '../world/surface.ts'
import type {RideState} from '../ride/horse.ts'

// Use the surveyed clay itself, including a run-out at both ends.
const rim=paths.find(line=>line.some(p=>distance(p,posts[0])<.01))!
const first=rim.findIndex(p=>distance(p,posts[0])<.01)
const last=rim.findIndex(p=>distance(p,posts[1])<.01)
const nodes=rim.slice(first-5,last+6)
const arc=[0]
for(let i=1;i<nodes.length;i++)arc.push(arc[i-1]+distance(nodes[i-1],nodes[i]))
export const length=arc[last-first+5]-arc[5]
export function station(s:number,lane=0,reverse=false){
 const u=arc[5]+(reverse?length-s:s)
 let lo=0,hi=arc.length-1
 while(hi-lo>1){
  const mid=(hi+lo)>>1
  if(arc[mid]<=u)lo=mid
  else hi=mid
 }
 const a=nodes[lo],b=nodes[hi],ds=arc[hi]-arc[lo]
 const f=(u-arc[lo])/ds,sign=reverse?-1:1
 const dx=(b.x-a.x)/ds*sign,dz=(b.z-a.z)/ds*sign
 return {x:a.x+dx*f*ds*sign-dz*lane,z:a.z+dz*f*ds*sign+dx*lane,yaw:Math.atan2(dx,-dz),dx,dz}
}
export const bends=[0,316,694]
export const checkpoints=[84,172,248,316,408,507,604,694,782,872,971,length]
export function locate(h:Point,s:number,reverse:boolean){
 const a=station(s,0,reverse)
 const next=clamp(s+(h.x-a.x)*a.dx+(h.z-a.z)*a.dz,-20,length+30)
 const p=station(next,0,reverse)
 return {s:next,lane:(h.z-p.z)*p.dx-(h.x-p.x)*p.dz,away:distance(h,p)}
}
export function through(prev:Point,h:Point,s:number,reverse:boolean){
 const p=station(s,0,reverse)
 const start=(prev.x-p.x)*p.dx+(prev.z-p.z)*p.dz
 const end=(h.x-p.x)*p.dx+(h.z-p.z)*p.dz
 if(start>=0||end<0||distance(prev,h)>.5)return false
 const f=-start/(end-start)
 return Math.abs((prev.z+(h.z-prev.z)*f-p.z)*p.dx-(prev.x+(h.x-prev.x)*f-p.x)*p.dz)<=4.55
}
export function steering(h:RideState,s:number,lane:number,reverse:boolean){
 const p=station(s+6+h.speed*.49,lane,reverse)
 const a=Math.atan2(p.x-h.x,h.z-p.z)-h.yaw
 const turn=Math.atan2(Math.sin(a),Math.cos(a))
 return clamp((turn*1.72-.16*h.turn)/Math.min(1.48,8/Math.max(h.speed,1)),-1,1)
}

// The east road joins the same ford as Wren’s west road. Only an explicit
// trail pin enables this guidance. Off the trail it remains a normal compass pin.
export const eastRoad=[...Array.from({length:54},(_,i)=>({x:0,z:712+10*i})),...rim.slice(0,first+1)]
export function approach(h:Point){
 let best=Infinity,index=0
 for(let i=0;i<eastRoad.length;i++){
  const d=distance(h,eastRoad[i])
  if(d<best){best=d;index=i}
 }
 return best<22?eastRoad[Math.min(eastRoad.length-1,index+2)]:undefined
}
export function leadEast(h:RideState){
 const target=approach(h)
 if(!target)return 0
 const a=Math.atan2(target.x-h.x,h.z-target.z)-h.yaw
 return clamp(Math.atan2(Math.sin(a),Math.cos(a))*1.7-.14*h.turn,-1,1)
}
