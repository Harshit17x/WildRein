import {pathDistance,island} from './sites.ts'
import {ease,type Surface} from '../world/surface.ts'
export const buildings=[[-69,83,4,4],[-68,97,5,4],[-56,66,4,4],[21,9,4,5],[75,49,5,4]]
export function ground(x:number,z:number){
 if(z<=0)return 0
 return ease(z/25)*(1.4+.77*Math.sin(x*.074)+.76*Math.cos(z*.085))+
  ease(Math.max((Math.abs(x)-78)/68,(z-111)/63))*(15+6*Math.sin(z*.065+x*.04))
}
export class Ford{
 ready=false
 active=false
 raised=0
 private entered=false
 private fromIsland=false
 wake(x:number,z:number,eligible:boolean,classic:boolean){
  if(classic||!eligible||!this.ready||this.active||Math.abs(x)>5||Math.min(Math.abs(z),Math.abs(z-island.z))>8)return false
  this.active=true;this.fromIsland=z< -50;return true
 }
 step(z:number){
  if(!this.active)return
  this.raised=Math.min(120,this.raised+1)
  if(z<0&&z>island.z)this.entered=true
  else if(this.entered||(this.fromIsland?z< -112:z>12))this.close()
 }
 close(){this.active=false;this.entered=false;this.raised=0}
 restore(z:number){return z<island.z/2?{x:0,z:-101,yaw:Math.PI}:{x:0,z:3,yaw:0}}
 sampleSupport(x:number,z:number){
  const water=z<0&&z>island.z
  const valid=water?this.active&&this.raised===120&&Math.abs(x)<2.55:
   z<=island.z?Math.hypot(x,z+111)<13&&Math.abs(x)<10&&z>=-106.5:
   z<128&&Math.abs(x)<85&&!buildings.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)
  const material:Surface=water?'wood':pathDistance(x,z)<3||z<3?'dirt':'grass'
  return {height:ground(x,z),material,valid,layer:'land',normal:{x:ground(x-.5,z)-ground(x+.5,z),y:1,z:ground(x,z-.5)-ground(x,z+.5)}}
 }
 sweep(){return null}
}
