import {Course,clamp,ease,type Obstacle,type Point,type Surface} from '../world/surface.ts'

// Distances run north from the harbour. Both water states use the same bed.
export const ridge=(s:number)=>-242*Math.sin(Math.PI*clamp((s-65)/433,0,1))**2
export const beach=(s:number)=>28*ease((s-65)/98)*ease((510-s)/80)
export const spur=(s:number)=>s<134?ridge(s):ridge(134)-9*ease((s-134)/26)
export const shutters:[number,number][]=[[0,514],[-9,545],[-9,576]]
export const skiff={x:48,s:137}
export const deck=6.4
export function bed(x:number,s:number){
 const edge=1-ease((Math.abs(s-316)-352)/32)
 const shore=8+4*ease((s-454)/65)
 const head=Math.max(ease((175-s)/63),ease((s-373)/68))
 const apron=1-ease((Math.abs(x)-60)/45)
 const bank=ease((-x-19)/37)*(1-ease((-x-262)/45))
 const slope=ease((s-95)/100)*ease((477-s)/100)
 const crest=bank*(8+19*slope*ease((-x-70)/120)-1.6*ease((x+85)/25))
 const shoal=(1-ease((Math.abs(x-beach(s))-12)/26))*(2.85+.14*Math.sin(.12*s+.23*x))
 const coast=Math.max(shoal,(shore+2)*head*apron,crest+2*bank)
 return -2+edge*coast
}
export function path(x:number,s:number){
 return Math.min(Math.abs(x-ridge(s)),Math.hypot(x-spur(s),Math.max(0,s-298)),Math.abs(x-beach(s)))
}
export const bellX=(s:number)=>58+34*ease((s-116)/78)+11*Math.sin((s-190)*.036)*ease((s-148)/48)
export const bells=[166,222,278,338,390]
// The bells hang below the surface. Tidewalker's shallow causeway is confined to this ride.
export function reef(x:number,s:number){
 const gap=Math.hypot(x-bellX(s),Math.max(0,116-s,s-395))
 const rise=ease((s-342)/47)
 const lane=5.1+rise*5.2-7.1*ease((gap-5.8-6*rise)/3)
 return Math.max(bed(x,s),lane)
}
export class Bay extends Course{
 readonly jungle=true
 solids:Obstacle[]=[]
 readonly high:boolean
 readonly trail:boolean
 constructor(high:boolean,trail=false){
  super();this.high=high;this.trail=trail
  for(const side of [22,34]){
   if(high&&side===22){
    this.wall(side,282,.7,27);this.wall(side,318,.7,27)
   }else this.wall(side,300,.7,63)
  }
  if(high){
   for(const s of [269,331])this.wall(28,s,12,.7)
   for(const s of [295.6,304.4])this.wall(-15,s,74,.27)
   this.wall(28,314,10,1)
  }else this.wall(32,309,2,4)
  this.wall(34,200,8,.45,'jump')
  this.wall(skiff.x,skiff.s,6.4,2.1)
  this.wall(skiff.x+4,skiff.s-8,.4,.4)
  this.wall(14,654,18,18)
  for(const [x,s] of shutters)for(const sign of [-1,1])this.wall(x+sign*4.8,s,.48,.55)
 }
 wall(x:number,s:number,w:number,d:number,kind:Obstacle['kind']='wall'){
  this.solids.push({x1:x-w/2,x2:x+w/2,z1:-s-d/2,z2:-s+d/2,kind})
 }
 get sea(){return this.high?5.25:0}
 wood(x:number,s:number){
  return this.high&&(x>=22&&x<=34&&s>=269&&s<=331||x>=-56&&x<=22&&Math.abs(s-300)<=4.5)
 }
 sampleSupport(x:number,z:number){
  const heightAt=this.trail?reef:bed
  const s=-z,wood=this.wood(x,s),height=wood?deck:heightAt(x,s)
  const dx=wood?0:(heightAt(x-.1,s)-heightAt(x+.1,s))*5
  const dz=wood?0:(heightAt(x,s+.1)-heightAt(x,s-.1))*5
  const l=1/Math.hypot(dx,1,dz)
  const material:Surface=wood?'wood':height<this.sea?'water':height<6||path(x,s)<5?'dirt':'grass'
  return {height,normal:{x:dx*l,y:l,z:dz*l},material,valid:height>=this.sea-.25,layer:wood?'deck':'land'}
 }
 sweep(a:Point,b:Point,r:number,jump=false){return super.sweep(a,b,r,jump,this.solids)}
}

