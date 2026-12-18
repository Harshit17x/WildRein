import * as T from 'three'
import {Batch,randomSource,meshGeometry} from '../view/geometry.ts'
import {glow} from '../jungle/gorge.ts'
import {channel,depth,hurdles,lock,pool,order,type RainRide} from './rain.ts'
import {current,falls} from './flow.ts'
import {ease} from '../world/surface.ts'

const lapis=0x103151,blue=0x28566a,slate=0x47627b,brass=0xde8a34,pearl=0xffdb94,teal=0x13b6ba
const water=0x098797
function wheel(root:T.Group,x:number,y:number,z:number){
 const b=new Batch()
 for(const k of [-1,1])b.add(new T.TorusGeometry(4,.21,5,32),brass,k*.86,0,0,0,1.57)
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,u=Math.sin(a),v=Math.cos(a)
  b.beam([0,0,0],[0,4*u,4*v],.125,brass)
  b.box(0,u*4,v*4,2,.17,1.1,i%2?0xa15432:0xd18e4e,-a)
 }
 b.beam([-1.45,0,0],[1.45,0,0],.57,brass)
 const m=b.finish(root,false);m.position.set(x,y,z)
 return m
}
function sign(b:Batch,i:number,x:number,y:number,z:number){
 if(!i){
  for(let j=0;j<13;j++){
   const a=j*.284-1.7
   b.box(x-.64*Math.cos(a),y+.64*Math.sin(a),z,.33-.013*Math.abs(j-6),.23,.15,pearl,0,0,-a)
  }
 }else if(i===1){
  for(let k=0;k<4;k++)b.box(x,y,z,.27,1.76,.15,pearl,0,0,k*.785)
 }else{
  b.add(new T.CylinderGeometry(.48,.48,.18,20),pearl,x,y,z,1.57)
  for(let k=0;k<10;k++)b.box(x+.78*Math.sin(k*.628),y+.78*Math.cos(k*.628),z,.095,.34,.12,pearl,0,0,-k*.628)
 }
}

export function gallery(root:T.Group,map:T.Texture){
 const r=randomSource(891),b=new Batch(),lit=new Batch(),wheels:T.Mesh[]=[],lamps:T.Sprite[]=[]
 const marks:T.Sprite[]=[],river=current(root,map),spray=falls(root,map)
 const props:T.Mesh[]=[]
 const rays:T.Sprite[]=[]
 // Join each section to the next at the same surveyed edge.
 const points:number[]=[],colors:number[]=[],indices:number[]=[]
 function strip(left:number,right:number,height:number,c:number,drop=0){
  const shade=new T.Color(c)
  for(let n=-24;n<=548;n+=2){
   const x=channel(n),y=depth(n)+height,j=points.length/3
   const value=.9+.1*Math.cos(Math.floor(n/4)*4)
   points.push(x+left,y,-n,x+right,y-drop,-n)
   for(let k=0;k<2;k++)colors.push(shade.r*value,shade.g*value,shade.b*value)
   if(n!==-24)indices.push(j-2,j-1,j,j-1,j+1,j)
  }
 }
 strip(-5.3,5.3,0,0x80574d)
 for(const k of [-1,1]){
  const edge=k*4.74
  strip(edge-.077,edge+.077,.024,brass)
  strip(k*8-3,k*8+3,-.54,water)
  strip(k*5.3,k*5.3,0,slate,1.2)
  for(let j=-20;j<535;j+=4){
   const x=channel(j),y=depth(j)
   b.box(x+k*12,y+6,-j,3.4,16,4.14,j%12?blue:lapis)
   b.box(x+k*4.23,y+.027,-j,.32,.04,.32,brass,0,.785)
   b.box(x+k*2.16,y,-j,4.2,.016,.048,0x432835)
   for(let q=0;q<4;q++)b.box(x+k*(5.7+r()*4.2),y-.47,-j+r()*3-1.5,.11,.07,.35+r(),teal)
  }
 }
 for(const a of [-1,0,1])strip(a*2.33-.018,a*2.33+.018,.013,0x422a38)
 root.add(new T.Mesh(meshGeometry(points,colors,indices),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
 for(let s=-12;s<=530;s+=16){
  const x=channel(s),y=depth(s),z=-s
  for(const k of [-1,1]){
   const u=x+k*6.24
   b.beam([u,y-1,z],[u,y+7,z],.85,slate,.67)
   for(const h of [.16,.91,5.9,6.64])b.beam([u,y+h,z],[u,y+h+.24,z],.99,h===.91?brass:lapis)
   for(let j=0;j<12;j++){
    const p=(n:number)=>[x+k*6.24*Math.cos(n*.131),y+6.9+5.88*Math.sin(n*.131),z]
    b.beam(p(j),p(j+1),.69,j%3?blue:slate)
    lit.beam(p(j).map((a,i)=>i===2?a+.66:a),p(j+1).map((a,i)=>i===2?a+.66:a),.038,teal)
   }
   b.beam([u,y+3.35,z],[u-k*.82,y+3.72,z],.088,brass)
   lit.rock(.24,.54,.24,pearl,u-k*.82,y+4,z)
   lamps.push(glow(root,map,u-k*.84,y+4,z+.17,0xff9f3b,5))
   for(let j=0;j<8;j++){
    const a=u+k*(.5+3*r()),v=z+4*r(),h=1+4*r()
    b.beam([a,y+11,v],[a-.4,y+11-h,v+.12],.08,0x216466,.014)
    for(let q=0;q<5;q++)b.rock(.21,.33,.08,0x237768,a-.4+Math.sin(q)*.18,y+11-h+.36*q,v+.18,0,0,.57*Math.sin(q))
   }
   if((s+12)%64===0)wheels.push(wheel(root,x+8*k,y+3,z-4))
  }
  const ray=glow(root,map,x+2.6,y+6.8,z-3,0x81edff,4.6,20)
  ray.material.rotation=-.46;ray.material.opacity=.28;rays.push(ray)
  for(let i=0;i<14;i++)lit.rock(.047,.047,.047,0x8cece1,x+r()*10-5,y+r()*2.4+10.5,z-r()*16)
 }
 // The sluice is a counterweighted shutter. Three enamel plaques travel with it.
 const g=new Batch(),y=depth(lock+14)
 g.box(0,4.86,0,10.34,10,1,lapis)
 for(let j=-4;j<=4;j++)g.box(j,4.62,.53,.094,9.46,.1,blue)
 for(const h of [.51,1.14,6.66,7.21])g.box(0,h,.54,10.4,.2,.26,brass)
 for(let i=0;i<3;i++){
  const u=(i-1)*3.19
  g.add(new T.TorusGeometry(1.27,.081,6,36),brass,u,4,.78)
  sign(g,i,u,4,.82)
  marks.push(glow(root,map,u,y+4,-lock-12.91,0x67ffef,5.77))
 }
 const door=g.finish(root,false)
 door.position.set(0,y,-lock-14)
 for(const s of [lock,pool]){
  b.add(new T.TorusGeometry(3.64,.085,6,52),brass,0,depth(s)+.075,-s,1.545)
 }
 for(const [i,s] of hurdles.entries()){
  const x=channel(s),y=depth(s),z=-s
  const h=i%2?2.27:.45
  for(const k of [-1,1]){
   const u=x+k*5
   b.beam([u,y,z],[u,y+3.38,z],.14,brass)
   lit.rock(.18,.32,.18,pearl,u,y+3.4,z)
   for(let j=0;j<3;j++)lit.box(x+k*(1.6-j*.37),y+.18,z+5.8+j*2.8,.52,.05,.12,pearl,0,k*.43)
  }
  const p=new Batch()
  if(i%2){
   p.box(0,.39,0,10,.94,.1,0xb3332f)
   for(let j=-9;j<=9;j++)p.add(new T.ConeGeometry(.3,.44,4),j%2?pearl:brass,j*.51,-.24,0,3.14)
  }else{
   for(let j=0;j<3;j++)p.beam([-5,j*.13,0],[5,j*.13,0],.119,j===2?pearl:brass)
   for(let j=-4;j<=4;j++)p.box(j,.13,0,.154,.62,.24,lapis)
  }
  const bar=p.finish(root,false);bar.position.set(x,y+h,z);props.push(bar)
 }
 for(const s of [128,478])lit.box(channel(s),depth(s)+.084,-s,10,.055,.38,teal)
 // A shallow crown of spillways marks the end of the race.
 for(let i=-4;i<=4;i++){
  const x=i*1.85,z=-524+.087*x*x,y=depth(-z),h=8-.44*Math.abs(x)
  b.box(x,y+h/2,z,1.92,h,2,blue)
  b.box(x,y+h,z,1.97,.36,2.25,brass)
  lit.box(x,y+(h-.6)*.5,z+1.11,1.16,h-.6,.12,0x33abb7)
  const splash=glow(root,map,x,y+.67,z+1.7,0x79e8ff,4.68,2.6);splash.material.opacity=.64
  b.box(x,y+.27,z+2,1.94,.62,.54,slate)
 }
 b.add(new T.TorusGeometry(1.64,.14,8,48),brass,0,depth(524)+3.68,-522.6)
 sign(b,1,0,depth(524)+3.68,-522.39)
 b.finish(root,false)
 lit.finish(root,false,new T.MeshBasicMaterial({vertexColors:true}))
 return (ride:RainRide,s:number,t:number,comfort:boolean)=>{
  const lift=ease(ride.release/84)*10
  door.position.y=y+lift
  marks.forEach((m,i)=>{
   m.position.y=y+4+lift
   m.material.opacity=ride.flash===i?1:ride.note>0&&order.indexOf(i)<ride.note?.49:.05
   m.scale.setScalar(ride.flash===i?6.4:4)
  })
  for(const wheel of wheels)wheel.rotation.x=t*(comfort?.09:.33)
  for(const m of lamps)m.visible=Math.abs(s+m.position.z)<96
  for(const m of rays)m.visible=Math.abs(s+m.position.z)<82
  props.forEach((bar,i)=>{
   const a=i<ride.next?ease((s-hurdles[i])/2.8):0
   bar.position.y=depth(hurdles[i])+(i%2?2.27+2*a:.45-1.2*a)
  })
  river(s,ride.flow,comfort?t*.37:t)
  spray(s,comfort?t*.45:t)
 }
}
