import {clamp,Course,ease,type Obstacle,type Point} from '../world/surface.ts'

export const pools=[
 {name:'Widow’s Yew',s:80,width:58,side:-1,gate:'The Bellmaker',lost:'A dented lunch tin. Two spoons, one worn almost flat.'},
 {name:'The Drowned Choir',s:380,width:73,side:1,gate:'The Ferryman',lost:'A child’s drawing. A grey mare pulling the ferry by its rope.'},
 {name:'Foxfire Close',s:680,width:63,side:-1,gate:'The Seamstress',lost:'A green scarf. Nell practised her stitches on the short end.'}
]
export const abbey=986
export const station=(i:number)=>pools[i]?.s??abbey
export const loopAt=(s:number)=>clamp(Math.floor((s-80)/300),0,2)
export const sideName=(side:number)=>side<0?'left':'right'
export function lane(s:number){
 const p=pools[loopAt(s)],t=clamp((s-p.s-12)/254,0,1)
 return p.width*Math.sin(Math.PI*t)**1.65
}
export function gap(x:number,s:number){return Math.abs(Math.abs(x)-lane(s))}
export function floor(x:number,s:number){
 const i=loopAt(s),u=clamp((s-station(i)-25)/237,0,1)
 const wave=Math.sin(Math.PI*u)**2
 const base=wave*(i===1?-.8:4+2.7*Math.sin(.06*s))
 const wild=ease((gap(x,s)-6)/27)*ease((Math.abs(x)-8)/22+lane(s)/40)
 if(Math.abs(s-519)<53&&Math.abs(x)<107){
  const flood=ease((53-Math.abs(s-519))/8)*ease((107-Math.abs(x))/9)
  const bank=ease((gap(x,s)-5.8)/4)
  return base+wild*(1-flood)*4.7-bank*flood*1.12
 }
 return base+wild*(4.7+2.4*Math.cos(x*.13+s*.053)+1.7*Math.sin(s*.145-x*.042))
}
export class WoodLand extends Course{
 readonly jungle=true
 readonly hollow=true
 private blocks:Obstacle[]=[]
 constructor(){
  super()
  this.block(0,-34,175,1);this.block(0,1042,175,1)
  for(const k of [-1,1])this.block(169*k,505,1,549)
 }
 block(x:number,s:number,w:number,d=w){
  this.blocks.push({x1:x-w,x2:x+w,z1:-s-d,z2:-s+d,kind:'trunk'})
 }
 override sweep(a:Point,b:Point,r:number,clear=false){return super.sweep(a,b,r,clear,this.blocks)}
 override sampleSupport(x:number,z:number){
  const s=-z,height=floor(x,s)
  const nx=(floor(x-.2,s)-floor(x+.2,s))*2.5,nz=(floor(x,s+.2)-floor(x,s-.2))*2.5
  const n=1/Math.hypot(1,nx,nz)
  const water=height< -1.07||pools.some(p=>((s-p.s-10)/7)**2+(x/7)**2<1)
  return {height,normal:{x:nx*n,y:n,z:nz*n},material:water?'water' as const:gap(x,s)<5?'dirt' as const:'grass' as const,valid:true,layer:'land'}
 }
}
