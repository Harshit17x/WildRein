import {distance,paths} from './land.ts'
import {outposts,quarters} from './rim.ts'
import {clamp,type Point} from '../world/surface.ts'

// Follow the actual sampled rim in reverse, stopping just past the Saltwind yard.
// Keep the seeded expedition paths immutable. Distances are metres from Moonfen.
const fen=quarters[0],yard=outposts.find(p=>p.name==='Saltwind')!
const rim=paths.find(path=>distance(path[0],fen)===0&&distance(path.at(-1)!,fen)===0)!
const points=rim.slice(rim.findIndex(p=>distance(p,yard)===0)-2).reverse()
const along=[0]
for(let i=1;i<points.length;i++)along.push(along[i-1]+distance(points[i-1],points[i]))

export const clearing=142,scarf=416,home=944
function centre(s:number){
 let a=0,b=along.length-1
 while(b-a>1){
  const i=(a+b)>>1
  if(along[i]<s)a=i
  else b=i
 }
 const k=clamp((s-along[a])/(along[b]-along[a]),0,1)
 return {x:points[a].x+(points[b].x-points[a].x)*k,z:points[a].z+(points[b].z-points[a].z)*k}
}
export function postRoad(s:number,side=0){
 const p=centre(s),a=centre(s-5),b=centre(s+5)
 const yaw=Math.atan2(b.x-a.x,a.z-b.z)
 return {x:p.x+side*Math.cos(yaw),z:p.z+side*Math.sin(yaw),yaw}
}
export function onRoad(p:Point){
 let s=0,nearest=Infinity
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z
  const t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz),0,1)
  const squared=(p.x-a.x-t*dx)**2+(p.z-a.z-t*dz)**2
  if(squared<nearest){s=along[i-1]+t*(along[i]-along[i-1]);nearest=squared}
 }
 return {s,off:Math.sqrt(nearest)}
}
