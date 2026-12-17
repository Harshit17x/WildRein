import * as T from 'three'
import {Batch} from '../view/geometry.ts'
import {ease,clamp,type Point} from '../world/surface.ts'
import {distance,gorges,land} from './land.ts'
import type {RideState} from '../ride/horse.ts'

const yawDelta=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export function herdAnimal(home:Point,small:boolean){
 const x0=home.x+(small?5:3),z0=home.z+(small?-3:0)
 let x=x0,z=z0,yaw=-1.36,speed=0,alert=0,flee=0,stride=0,last=-1
 return (h:Pick<RideState,'x'|'z'|'speed'>,t:number)=>{
  const dt=t-last
  last=t
  if(dt<0||dt>.4){
   x=x0;z=z0;yaw=-1.36;speed=alert=flee=stride=0
  }
  const step=dt<0||dt>.4?0:dt,d=Math.hypot(x-h.x,z-h.z)
  if(d<2.8||d<11&&Math.abs(h.speed)>6)flee=1.55
  flee=Math.max(0,flee-step)
  const wary=d<16||flee>0
  alert+=((wary?1:0)-alert)*(1-Math.exp(-(wary?8:1.35)*step))
  const phase=t*.49+(small?1.5:0)
  const escape=Math.atan2(x-h.x,h.z-z)
  let dx=x0+Math.sin(phase)*1.6-x,dz=z0+Math.cos(phase*.69)*1.1-z
  if(flee>0){
   dx=clamp(x+Math.sin(escape)*6-home.x,-8,8)+home.x-x
   dz=clamp(z-Math.cos(escape)*6-home.z,-8,8)+home.z-z
  }
  const range=Math.hypot(dx,dz)
  const move=flee>0||(!wary||d>6&&Math.abs(h.speed)<.5)&&range>1.22
  const delta=yawDelta(yaw,Math.atan2(dx,-dz))
  if(move)yaw+=clamp(delta,-step*4,step*4)
  const goal=move?(flee>0?4.9:.64)*ease(range/1.27)*Math.max(0,Math.cos(delta)):0
  speed+=(goal-speed)*(1-Math.exp(-step*7))
  x+=Math.sin(yaw)*speed*step;z-=Math.cos(yaw)*speed*step
  stride+=step*speed*Math.PI*2/(speed>1.5?2.65:1.32)
  const gaze=clamp(yawDelta(yaw,Math.atan2(h.x-x,z-h.z)),-.91,.91)
  return {x,z,yaw,alert,speed,stride,gaze}
 }
}

export function deer(root:T.Group,home:Point,small:boolean){
 const b=new Batch(),hide=small?0xd18a47:0xa95829,cream=0xf7d698
 const pivot=new T.Group();root.add(pivot)
 const size=small?.72:1
 pivot.scale.setScalar(size)
 b.rock(.316,.402,.72,hide,0,1,0)
 b.rock(.272,.265,.47,cream,0,.87,.05)
 b.rock(.273,.337,.36,hide,0,1.06,-.35)
 b.rock(.294,.33,.332,hide,0,1.02,.39)
 for(const s of [-1,1])for(let k=0;k<10;k++){
  const v=.075*k-.21
  b.rock(.037,.035,.048,cream,s*(.284-.072*v*v),1.13+.085*Math.sin(k*4),v)
 }
 const body=b.finish(pivot)
 const legs=[-1,1].flatMap(s=>[-1,1].map(end=>{
  b.beam([0,0,0],[0,-.49,end*.06],end>0?.125:.092,hide,.047)
  const upper=b.finish(pivot);upper.position.set(.167*s,1,.409*end)
  b.beam([0,0,0],[0,-.443,-end*.055],.049,0x764329,.036)
  b.rock(.063,.066,.09,0x241d1b,0,-.466,-end*.055-.028)
  const lower=b.finish(upper);lower.position.set(0,-.49,end*.06)
  return {upper,lower,s,end}
 }))
 b.beam([0,0,0],[0,.51,-.38],.228,hide,.14)
 b.rock(.145,.26,.12,cream,0,.25,-.336,-.6)
 const neck=b.finish(body);neck.position.set(0,1.05,-.36)
 b.rock(.173,.196,.263,hide,0,0,0)
 b.rock(.128,.13,.17,cream,0,-.06,-.16)
 b.rock(.104,.081,.084,0x37221c,0,-.092,-.287)
 for(const s of [-1,1]){
  b.rock(.043,.05,.042,0x1d1512,.151*s,.037,-.089)
  b.rock(.014,.014,.014,0xffeeca,.172*s,.056,-.113)
  if(small)continue
  b.beam([s*.09,.14,.03],[s*.37,.72,.16],.039,0xffdaa1,.014)
  for(let i=0;i<3;i++)b.beam([s*(.16+i*.063),.29+i*.137,.06],[s*(.14+i*.16),.5+i*.155,-.09],.025,0xffdaa1,.006)
 }
 const head=b.finish(neck);head.position.set(0,.51,-.38)
 const ears=[-1,1].map(s=>{
  b.rock(.071,.171,.051,hide,0,.135,0)
  b.rock(.046,.131,.019,cream,0,.15,-.033)
  const ear=b.finish(head,false)
  ear.position.set(s*.134,.096,.077);ear.rotation.z=-s*.88
  return ear
 })
 b.rock(.077,.157,.086,cream,0,-.095,0)
 const tail=b.finish(body);tail.position.set(0,1.14,.701)
 const update=herdAnimal(home,small)
 return (h:RideState,t:number)=>{
  const {x,z,yaw,alert,speed,stride,gaze}=update(h,t)
  const y=land(x,z),s=Math.sin(yaw),c=Math.cos(yaw),walk=ease(speed/.63),run=ease((speed-1)/2)
  pivot.position.set(x-home.x,y,z-home.z);pivot.rotation.y=-yaw
  body.position.y=.015*Math.sin(t*2)+walk*(.022+.079*run)*Math.cos(stride*2)
  for(const {upper,lower,s:side,end} of legs){
   const phase=stride+(side<0?Math.PI:0)+(end<0?Math.PI*.58:0)
   const bend=Math.max(0,Math.cos(phase))*walk
   upper.rotation.x=walk*(.34+run*.36)*Math.sin(phase)-.15*bend
   lower.rotation.x=.72*bend
   const px=x+size*(c*side*.167-s*end*.41),pz=z+size*(s*side*.167+c*end*.41)
   upper.position.y=1+clamp((land(px,pz)-y)/size,-.2,.2)+body.position.y*.4
  }
  const graze=(1-alert)*(1-walk)*ease(.69+.58*Math.sin(t*.82+(small?2:0)))
  neck.rotation.x=-1.77*graze-.38*run+.043*Math.sin(stride*2)*walk
  neck.rotation.y=-gaze*.53*alert
  head.rotation.x=-.26*graze+.085*Math.sin(t*3.6)
  head.rotation.y=-gaze*.44*alert+.1*Math.sin(t*.89)
  ears.forEach((ear,i)=>ear.rotation.x=.19*alert+.42*Math.max(0,Math.sin(t*3+i*3))**29)
  tail.rotation.x=-run*1.83-.32*Math.max(0,Math.cos(t*2))**8
 }
}

export function macaw(scene:T.Scene|T.Group,index:number){
 const b=new Batch(),red=index%4<2?0xf24823:0x1c8da5,belly=index%4<2?0xe63a24:0xffbe21
 b.rock(.095,.114,.23,red,0,0,0)
 b.rock(.078,.082,.16,belly,0,-.043,-.052)
 b.rock(.093,.106,.113,red,0,.079,-.163)
 b.rock(.068,.078,.085,0xffdb98,0,.056,-.254)
 b.rock(.049,.062,.056,0x281f1e,0,.02,-.278)
 for(const s of [-1,1]){
  b.rock(.03,.048,.063,0xffedb7,s*.079,.084,-.179)
  b.rock(.018,.018,.019,0x13211f,s*.099,.09,-.199)
  b.beam([s*.037,0,.12],[s*.062,-.07,.59],.045,red,.009)
 }
 const bird=b.finish(scene,false)
 const wings=[-1,1].map(s=>{
  b.rock(.23,.037,.17,red,s*.155,0,0)
  b.rock(.18,.032,.106,0xf1bc2a,s*.226,-.005,.084)
  for(let n=0;n<6;n++){
   const a=n/6
   b.rock(.251-.024*a,.021,.052,0x1768a5,s*(.36-.16*a),-.034,.022+a*.178,0,-s*(.11+.68*a))
  }
  const wing=b.finish(bird,false);wing.position.set(s*.047,.021,-.027)
  return wing
 })
 bird.scale.setScalar(1.27)
 return {bird,wings}
}

// Birds nest on fixed perches. A pair leaves in sequence and circles back
// when the disturbance passes. This avoids snapping a flock to the camera.
export function macaws(scene:T.Scene){
 const pairs=gorges.flatMap((p,i)=>[-1,1].map((s,k)=>{
  const {bird,wings}=macaw(scene,i*2+k)
  const origin={x:p.x+2.46*s,z:p.z+16}
  const y=land(origin.x,origin.z)+3.86
  let elapsed=0,orbit=0,last=-1
  return (h:RideState,t:number)=>{
   const dt=t-last;last=t
   const d=distance(h,origin)
   bird.visible=d<92
   if(!bird.visible){elapsed=orbit=0;return}
   if(!elapsed&&d<10.5-k*1.4)elapsed=.001
   if(elapsed>0&&dt<.5&&dt>0){elapsed+=dt;orbit+=dt}
   if(elapsed>=12&&d<=14)elapsed=12
   if(elapsed>15)elapsed=orbit=0
   const a=orbit*.96,air=ease(elapsed/.45),lift=ease(elapsed/1.6)
   const away=1-ease((elapsed-12)/3)
   const spread=away*(air*.55+lift*.45)
   const x=origin.x+spread*(13*Math.sin(a)+s*1.63),z=origin.z+spread*(9*Math.cos(a)-14)
   bird.position.set(x,y+away*(air*.59+lift*(3.2+.98*Math.sin(a*1.7+k*.32)))+.029*Math.cos(t*4+k),z)
   const perch=-Math.PI/2+.55*s+.29*Math.sin(t*2)
   const heading=-Math.atan2(13*Math.cos(a),9*Math.sin(a))
   const target=perch+yawDelta(perch,heading)*spread
   bird.rotation.y+=yawDelta(bird.rotation.y,target)*(dt<0||dt>.5?1:1-Math.exp(-dt*10))
   bird.rotation.x=.46*(1-spread)+.12*Math.sin(a)*spread
   bird.rotation.z=.36*spread*Math.cos(a)
   const flap=(.33+.67*ease((1.56-elapsed)*2)+.57*Math.max(0,Math.sin(a*1.93)))*Math.sin(t*23+k*1.57)
   wings.forEach((w,j)=>{
    const sign=j?1:-1
    w.rotation.y=-sign*1.29*(1-spread)
    w.rotation.z=sign*(flap*spread-.53*(1-spread))
   })
  }
 }))
 return (h:RideState,t:number)=>{for(const pair of pairs)pair(h,t)}
}
