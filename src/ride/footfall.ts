import {beats,strideLength,type Gait} from './stride.ts'
export const feet=['LF','RF','LH','RH'] as const
export type Foot=typeof feet[number]
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const smooth=(v:number)=>v*v*(3-2*v)
const phaseMap=Object.fromEntries(Object.entries(beats).map(([gait,contacts])=>{
 const phase:Record<string,number>={}
 for(const [at,pair] of contacts)for(const foot of pair.split('+'))phase[foot]=at
 return [gait,phase]
}))
export function sampleFoot(foot:Foot,gait:Gait,speed:number,lead:number,cycle:number){
 if(gait==='rest')return {f:0,y:0,fold:0,planted:true,load:0}
 const fore=foot[1]==='F'
 const id=lead>=0?foot:(foot[0]==='L'?'R':'L')+foot[1]
 const phase=cycle-phaseMap[gait][id]
 const u=phase-Math.floor(phase)
 const length=strideLength(Math.abs(speed),gait)
 const duty=Math.min(1.204/length,gait==='walk'?.625:gait==='trot'?.415:gait==='canter'?.33:.275)
 const span=length*duty
 const sign=speed<0?-1:1
 if(u<duty)return {f:sign*span*(.5-u/duty),y:0,fold:0,planted:true,load:Math.sin(Math.PI*u/duty)}
 const t=(u-duty)/(1-duty),arc=Math.sin(Math.PI*t)
 const a=clamp(Math.abs(speed)/13),lift=fore?.108+.24*a:.113+.203*a
 // Continue travelling aft at breakover, fold under the body, reach beyond the plant.
 const stretch=length*(1-duty)*.026
 const f=span*(smooth(t)-.5)-stretch*Math.sin(2*Math.PI*t)-arc*arc*(fore?.075:.027)
 const foldBias=fore&&gait==='gallop'?.22:.42
 return {f:sign*f,y:lift*arc**1.28*(1+.3*Math.cos(Math.PI*t)),fold:arc*arc*(1+foldBias*Math.cos(Math.PI*t)),planted:false,load:0}
}
