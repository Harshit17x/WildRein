import {rimRoutes,fenLevel,fenRadius,segmentDistance,quarters,posts} from './rim.ts'
import {secrets} from './secrets.ts'
import {Course,clamp,ease,type Point,type Obstacle} from '../world/surface.ts'

export const extent=1536
export const start={x:0,z:712}
export const gorges=[{x:0,z:682},{x:-720,z:0},{x:560,z:-500}]
export const vaults=[{x:-480,z:-600},{x:828,z:300}]
export const runs=[{x:300,z:320},{x:-860,z:-540}]
export const gates=[28,65,102,139]
export const clearings=[
 [[0,578]], [[-780,816],[-510,940]], [[310,-930],[20,-840]], [[940,-112],[862,-510]],
 [[234,474],[204,639]], [[-659,-160],[-414,-290]], [[-210,877],[-445,649]],
 [[552,-28],[731,175]], [[-312,-110],[-61,64]], [[-637,-847],[-248,-958]]
]
const clear=clearings.flat().concat(secrets.map(s=>[s.x,s.z]))
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
export function noise(x:number,z:number,i=0){
 let h=Math.imul(x,73856093)^Math.imul(z,19349663)^Math.imul(i,83492791)
 h=Math.imul(h^(h>>>16),0x7feb352d)
 h=Math.imul(h^(h>>>15),0x846ca68b)
 return ((h^(h>>>16))>>>0)/4294967296
}

// Hand-laid loops with lateral links. Survey coordinates are shared with the field map.
const routes=[
 [[0,840],[0,720],[0,655],[0,578],[-122,430],[-360,350],[-640,408],[-720,152],[-720,46],[-720,-50],[-720,-103],[-672,-220],[-470,-310],[-220,-420],[8,-336],[238,-392],[560,-390],[560,-421],[560,-460],[560,-550],[560,-610],[494,-770],[310,-930],[20,-840],[-280,-920],[-620,-898],[-860,-746],[-860,-674],[-860,-540],[-860,-486],[-970,-238],[-890,125],[-955,480],[-780,816],[-510,940],[-210,834],[0,840],[315,956],[660,862],[944,574],[828,388],[790,162],[940,-112],[862,-510],[706,-875],[494,-770]],
 [[0,578],[182,456],[300,362],[300,320],[300,160],[300,85],[248,-76],[238,-392],[20,-840]],
 [[-860,-486],[-672,-220],[-348,-80],[-96,16],[96,8],[300,85],[508,8],[790,162]],
 [[-280,-920],[-380,-724],[-426,-606],[-480,-526],[-470,-310],[-348,-80],[-360,350],[-476,590],[-510,940]],
 [[8,-336],[-96,16],[-122,430],[-210,834]],
 [[560,-390],[508,8],[540,340],[660,862]],
 [[-955,480],[-640,408],[-476,590],[-134,685],[0,720],[254,658],[540,340],[828,388]],
 [[315,956],[254,658],[182,456]],
 [[862,-510],[560,-390]],
 [[-480,-526],[-480,-598] ],[[828,388],[828,302]],...rimRoutes
]
type Segment={x:number,z:number,dx:number,dz:number,inv:number}
const bin=(x:number,z:number)=>Math.floor(x/48)*128+Math.floor(z/48)
const segments=new Map<number,Segment[]>()
function indexPath(points:Point[]){
 for(let i=1;i<points.length;i++){
  const {x,z}=points[i-1],dx=points[i].x-x,dz=points[i].z-z
  const seg={x,z,dx,dz,inv:1/(dx*dx+dz*dz)}
  for(let a=Math.floor((x+Math.min(0,dx)-12)/48);a<=Math.floor((x+Math.max(0,dx)+12)/48);a++){
   for(let b=Math.floor((z+Math.min(0,dz)-12)/48);b<=Math.floor((z+Math.max(0,dz)+12)/48);b++){
    const k=a*128+b
    if(!segments.has(k))segments.set(k,[])
    segments.get(k)!.push(seg)
   }
  }
 }
}
export const paths=routes.map(nodes=>{
 const path:Point[]=[]
 for(let j=1;j<nodes.length;j++){
  const a=nodes[j-2]??nodes[j-1],b=nodes[j-1],c=nodes[j],d=nodes[j+1]??c
  const count=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/10)
  for(let i=0;i<count;i++){
   const t=i/count
   const coord=(k:number)=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k])))
   path.push({x:coord(0),z:coord(1)})
  }
 }
 path.push({x:nodes.at(-1)![0],z:nodes.at(-1)![1]})
 indexPath(path)
 return path
})
export function road(x:number,z:number){
 let d=144
 const list=segments.get(bin(x,z))
 if(list)for(const s of list){
  const a=x-s.x,b=z-s.z,k=clamp((a*s.dx+b*s.dz)*s.inv,0,1)
  d=Math.min(d,(a-k*s.dx)**2+(b-k*s.dz)**2)
 }
 return Math.sqrt(d)
}
// Both the streamed crowns and the permanent stilt roots use this survey.
export const mangroves=Array.from({length:65},(_,k)=>{
 const a=k*2.4,d=32+noise(k,127,3)*40
 return {x:Math.cos(a)*d*1.14,z:Math.sin(a)*d,h:8+noise(k,127,4)*9,k}
}).filter(({x,z})=>road(x,z+1260)>9&&(Math.abs(x)>21||Math.abs(z)>47))

const base=(x:number,z:number)=>15*Math.sin(x*.009+z*.003)+9*Math.cos(z*.014-x*.004)+3*Math.sin((x+z)*.024)+2*Math.cos(z*.056-x*.02)
export function land(x:number,z:number){
 let y=base(x,z)
 // A 0.92 m jump needs a level approach and landing. Smooth the slope
 // locally so the same takeoff window works on both trial courses.
 for(const p of runs){
  const u=Math.abs(x-p.x)
  if(u>=29)continue
  for(const d of gates){
   const v=Math.abs(z-p.z+d)
   if(v<18)y+=(base(p.x,p.z-d)-y)*ease((29-u)/23)*ease((18-v)/9)
  }
 }
 for(const p of gorges){
  const u=Math.abs(x-p.x),v=Math.abs(z-p.z)
  if(u>106||v>70)continue
  const weight=ease((106-u)/38)*ease((70-v)/52)
  const drop=10*ease((16-v)/6)*ease((68-u)/14)
  return y+(base(p.x,p.z)-y)*weight-drop
 }
 for(const p of vaults){
  const u=Math.abs(x-p.x),v=z-p.z
  if(u>68||v>108||v< -64)continue
  const trench=ease((25-u)/12)*ease((v+32)/16)*ease((84-v)/54)
  return y+(base(p.x,p.z)-y)*ease((68-u)/38)*ease((v+64)/32)*ease((108-v)/60)-trench*9
 }
 const edge=Math.max(Math.abs(x),Math.abs(z))
 if(edge>980){
  if(z>1050&&Math.abs(x)<235){
   const r=fenRadius(x,z)
   y+=(fenLevel-.24+.045*Math.sin(x*.3+z*.14)+4*ease((r-68)/22)-y)*ease((183-r)/94)
  }
  if(z< -980)y+=53*ease((-z-980)/275)+10*Math.cos(x*.021)*ease((-z-980)/300)
  for(let i=1;i<quarters.length;i++){
   const q=quarters[i],d=Math.hypot(x-q.x,z-q.z)
   const height=base(q.x,q.z)+(i===3?63:0)
   y+=(height-y)*ease(((i===1?186:195)-d)/(i===1?95:156))
  }
 }
 return y+ease((edge-1460)/95)*49
}
export function deck(z:number){return -1.55*(1-(z/16)**2)}
export const water=(p:Point)=>base(p.x,p.z)-6.8
export const bank=(p:Point)=>base(p.x,p.z)
export function reserved(x:number,z:number){
 return (z>1160&&Math.abs(x)<110&&fenRadius(x,z)<79)||
  (Math.abs(x-1300)<15&&Math.abs(z)<86)||
  (Math.abs(x+1300)<29&&Math.abs(z)<29)||
  (Math.abs(x)<31&&Math.abs(z+1300)<33)||
  posts.some(p=>Math.abs(x-p.x)<16&&Math.abs(z-p.z)<16)||
  gorges.some(p=>Math.abs(x-p.x)<57&&Math.abs(z-p.z)<20)||
  vaults.some(p=>Math.abs(x-p.x)<18&&z>p.z-20&&z<p.z+39)||
  runs.some(p=>Math.abs(x-p.x)<9&&z>p.z-165&&z<p.z+8)
}
// One deterministic candidate per grid cell. Collision and rendering use the same trees.
export function tree(i:number,j:number){
 const x=(i+.1+.8*noise(i,j,1))*9,z=(j+.1+.8*noise(i,j,2))*9
 const size=.58+noise(i,j,3)*.92
 if(road(x,z)<5.4+size||reserved(x,z)||clear.some(([u,v])=>Math.abs(x-u)<11&&Math.abs(z-v)<12))return
 if(secrets.some(p=>Math.abs(x-p.x)<37&&Math.abs(z-p.z)<37&&segmentDistance(x,z,p.x,p.z,p.fromX,p.fromZ)<3.1))return
 return {x,z,size,angle:noise(i,j,4)*6.28}
}
const wall=(x:number,z:number,w:number,d:number,kind:Obstacle['kind']='wall')=>({x1:x-w,x2:x+w,z1:z-d,z2:z+d,kind})
export class JungleLand extends Course{
 readonly jungle=true
 waterfall(h:Point){
  const p=gorges.find(p=>distance(p,h)<106)
  if(p)return {x:p.x-20-h.x,z:p.z-9-h.z}
 }
 solids:Obstacle[]=[]
 private cells=new Map<number,Obstacle[]>()
 constructor(){
  super()
  for(const s of [-1,1]){
   this.solids.push(wall(s*(extent+1),0,1,extent+2,'edge'),wall(0,s*(extent+1),extent+2,1,'edge'))
   for(const p of gorges)this.solids.push(wall(p.x+34*s,p.z,31.62,15.95,'bank'))
   for(const p of vaults)this.solids.push(wall(p.x+s*9,p.z+8,2,21))
  }
  for(const p of vaults)this.solids.push(wall(p.x,p.z-12,9,1))
  for(const p of gorges){
   this.block(p.x-24,p.z-17,17,5)
   for(const s of [-1,1])for(const d of [-1,1])this.block(p.x+s*8.5,p.z+d*24,1.38)
  }
 }
 block(x:number,z:number,w:number,d=w){this.solids.push(wall(x,z,w,d,'trunk'))}
 nearby(x:number,z:number){
  const k=bin(x,z)
  if(!this.cells.has(k)){
   const list:Obstacle[]=[]
   const a=Math.floor(x/48)*48,b=Math.floor(z/48)*48
   for(let i=Math.floor((a-16)/9);i<=(a+64)/9;i++)for(let j=Math.floor((b-16)/9);j<=(b+64)/9;j++){
    const t=tree(i,j)
    if(t)list.push(wall(t.x,t.z,t.size*.77,t.size*.77,'trunk'))
   }
   this.cells.set(k,list)
  }
  return this.cells.get(k)!
 }
 override sweep(a:Point,b:Point,r:number,jump=false){
  const solid=super.sweep(a,b,r,jump,this.solids),trees=super.sweep(a,b,r,jump,this.nearby(a.x,a.z))
  return solid&&(!trees||solid.time<trees.time)?solid:trees
 }
 override sampleSupport(x:number,z:number){
  const bridge=gorges.find(p=>Math.abs(z-p.z)<=16&&Math.abs(x-p.x)<2.4)
  const height=bridge?bank(bridge)+deck(z-bridge.z):land(x,z)
  const dx=bridge?0:land(x-.5,z)-land(x+.5,z),dz=bridge?-3.1*(z-bridge.z)/256:land(x,z-.5)-land(x,z+.5)
  const inv=1/Math.hypot(dx,1,dz)
  const material=bridge?'wood':z>1180&&fenRadius(x,z)<79&&height<fenLevel?'water':road(x,z)<3.6?'dirt':'grass'
  return {height,normal:{x:inv*dx,y:inv,z:inv*dz},material:material as 'wood'|'dirt'|'grass'|'water',valid:true,layer:bridge?'deck':'land'}
 }
}
