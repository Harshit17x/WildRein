import layout from '../../content/valley/sprint.json' with {type:'json'}
import {clamp,type Point,type Surface} from '../world/surface.ts'
const anchors=layout.anchors.map(([name,x,z,y],i)=>({name:String(name),x:+x-621,z:+z-472,y:+y,w:layout.widths[i],s:0}))
export {anchors}
export const grid=layout.grid
export const hazards=layout.efforts.map(([s,type,label])=>({s:+s,duck:type==='duck',label:String(label)}))
const raw:typeof anchors=[]
function curve(a:number,b:number,c:number,d:number,t:number){
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
}
let length=0
for(let i=0;i<6;i++){
 const b=anchors[i],c=anchors[i+1]
 const extend=(u:typeof b,v:typeof b)=>({...u,x:2*u.x-v.x,z:2*u.z-v.z,y:u.y})
 const a=anchors[i-1]??extend(b,c),d=anchors[i+2]??extend(c,b)
 for(let j=0;j<=400;j++){
  if(i&&j===0)continue
  const t=j/400
  const f=(k:'x'|'y'|'z'|'w')=>curve(a[k],b[k],c[k],d[k],t)
  const x=f('x'),z=f('z'),prev=raw.at(-1)
  if(prev)length+=Math.hypot(x-prev.x,z-prev.z)
  raw.push({x,z,y:f('y'),w:f('w'),name:b.name,s:length})
  if(j===400)c.s=length
 }
}
export const finish=length
let cursor=1
const samples=Array.from({length:Math.ceil(length)+1},(_,i)=>{
 const s=Math.min(length,i)
 while(raw[cursor].s<s)cursor++
 const p=raw[cursor-1],q=raw[cursor],t=(s-p.s)/(q.s-p.s)
 return {x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t,y:p.y+(q.y-p.y)*t,w:p.w+(q.w-p.w)*t,s}
})
function at(i:number){return samples[clamp(i,0,samples.length-1)]}
function direction(i:number){
 i=clamp(i,0,samples.length-1)
 const a=at(i-2),b=at(i+2)
 return Math.atan2(b.x-a.x,a.z-b.z)
}
export function wrap(angle:number){return Math.atan2(Math.sin(angle),Math.cos(angle))}
const path=samples.map((p,i)=>{
 const yaw=direction(i),dx=Math.sin(yaw),dz=-Math.cos(yaw)
 const bend=wrap(direction(i+5)-direction(i-5))/10
 const slope=(at(i+1).y-at(i-1).y)*.5
 return {...p,yaw,dx,dz,bend,slope,limit:Math.min(18.06,Math.sqrt(6.2/Math.max(.0001,Math.abs(bend))))}
})
export function station(s:number){return path[clamp(Math.round(s),0,path.length-1)]}
export function point(s:number,d=0){
 const a=station(s),k=s-a.s
 const yaw=a.yaw+wrap(station(a.s+Math.sign(k)).yaw-a.yaw)*Math.min(1,Math.abs(k))
 return {x:a.x+k*a.dx+d*Math.cos(yaw),z:a.z+k*a.dz+d*Math.sin(yaw),y:a.y+k*a.slope,yaw}
}
// Bucket the centreline into local runs. Include both launch and run-out extensions.
const bins=new Map<number,number[]>()
const key=(x:number,z:number)=>Math.floor(x/24)*1000+Math.floor(z/24)
for(let i=0;i<path.length;i+=6){
 const {x,z}=path[i]
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
  const k=key(x,z)+1000*a+b
  if(!bins.has(k))bins.set(k,[])
  bins.get(k)!.push(i)
 }
}
const all=path.map((_,i)=>i).filter(i=>!(i%6))
export function locate(x:number,z:number){
 const run=bins.get(key(x,z))??all
 let best=Infinity,id=0
 for(let j=0;j<run.length;j++){
  const i=run[j],p=path[i],r=(x-p.x)**2+(z-p.z)**2
  if(r<best){best=r;id=i}
 }
 let a=path[id]
 for(let i=Math.max(id-4,0);i<=Math.min(path.length-1,id+6);i++){
  const p=path[i],r=(x-p.x)**2+(z-p.z)**2
  if(r<best){best=r;a=p}
 }
 const k=(x-a.x)*a.dx+(z-a.z)*a.dz
 return {s:a.s+k,d:(z-a.z)*a.dx-(x-a.x)*a.dz,a,k}
}
export const circuit={
 race:true,
 sampleSupport(x:number,z:number){
  const {s,d,a,k}=locate(x,z)
  const wide=Math.abs(d)>a.w-1.15&&hazards.some(o=>Math.abs(o.s-s)<12)
  const material:Surface=wide||Math.abs(d)>a.w?'grass':'dirt'
  return {height:a.y+k*a.slope,material,normal:{x:-a.dx*a.slope,y:1,z:-a.dz*a.slope},valid:s>=-24&&s<=finish+48&&Math.abs(d)<=a.w+2,layer:'land'}
 },
 sweep(){return null}
}
export const gates=[{...station(0),name:anchors[0].name,major:true}]
for(let i=1;i<anchors.length;i++){
 const a=anchors[i-1],b=anchors[i],n=Math.ceil((b.s-a.s)/83)
 for(let j=1;j<=n;j++){
  const end=j===n&&i===6
  gates.push({...end?path.at(-1)!:station(a.s+(b.s-a.s)*j/n),name:b.name,major:j===n})
 }
}
export type Gate=typeof gates[number]
export function crossing(g:Gate,a:Point,b:Point){
 const u=(a.x-g.x)*g.dx+(a.z-g.z)*g.dz,v=(b.x-g.x)*g.dx+(b.z-g.z)*g.dz
 if(u>=0||v<0)return -1
 const t=-u/(v-u)
 const side=(a.z+(b.z-a.z)*t-g.z)*g.dx-(a.x+(b.x-a.x)*t-g.x)*g.dz
 return Math.abs(side)<=g.w+1.65?t:-1
}
export const obstacles=hazards.map(o=>({...o,gate:{...station(o.s),name:o.label,major:false}}))
