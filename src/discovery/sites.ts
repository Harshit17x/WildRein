import layout from '../../content/valley/sites.json' with {type:'json'}
import {B} from '../world/surface.ts'
export const {paths,stable,bank,island}=layout
export const sites=layout.sites.map(p=>({...p,z:p.id===1?-B:p.z}))
export type Site=typeof sites[number]
export class Journal{
 seals=new Set<number>()
 events=new Set<string>()
 log:{kind:string,id:number}[]=[]
 tide=false
 get eligible(){return this.seals.has(3)&&(this.seals.size>=4||this.events.size>=3)}
 mark(id:number){
  if(this.seals.has(id)||!sites.some(s=>s.id===id)||id===10&&!(this.eligible&&this.tide))return false
  this.seals.add(id)
  this.log.push({kind:'sketch',id},{kind:'claim',id})
  return true
 }
}
export function range(p:{x:number,z:number},q:{x:number,z:number}){
 return Math.hypot(p.x-q.x,p.z-q.z)
}
export function angle(p:{x:number,z:number,yaw:number},q:{x:number,z:number}){
 const a=Math.atan2(q.x-p.x,p.z-q.z)-p.yaw
 return Math.atan2(Math.sin(a),Math.cos(a))
}
export function pathDistance(x:number,z:number){
 let best=1e6
 for(const [a,b,c,d] of paths){
  const u=c-a,v=d-b,k=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)))
  best=Math.min(best,(x-a-u*k)**2+(z-b-v*k)**2)
 }
 return Math.sqrt(best)
}
