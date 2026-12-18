import * as T from 'three'
import {Batch} from '../view/geometry.ts'
import {ease} from '../world/surface.ts'
import {glow} from '../jungle/gorge.ts'
import {bed,trail} from './road.ts'
import type {SunRoad} from './story.ts'

function oryx(scene:T.Scene,map:T.Texture,calf:boolean){
 const root=new T.Group(),head=new T.Group(),tail=new T.Group(),b=new Batch()
 const chest=calf?0xc68a50:0xab5435,ivory=calf?0xeabb78:0xfff0d6,dark=0x382432
 root.scale.setScalar(calf?.59:1.07);scene.add(root);root.add(head,tail)
 b.rock(.31,.4,.78,ivory,0,1.04,0)
 b.rock(.284,.394,.331,chest,0,1.075,-.51)
 b.rock(.29,.355,.37,ivory,0,1.084,.47)
 b.finish(root)
 head.position.set(0,1.17,-.57)
 b.beam([0,-.01,0],[0,.47,-.32],.242,chest,.143)
 b.rock(.148,.184,.211,ivory,0,.51,-.39)
 b.beam([0,.51,-.46],[0,.355,-.692],.113,ivory,.075)
 b.rock(.092,.075,.08,dark,0,.348,-.686)
 for(const sign of [-1,1]){
  b.rock(.033,.04,.041,dark,.127*sign,.536,-.484)
  b.beam([sign*.064,.6,-.34],[sign*.232,.73,-.246],.061,chest,.013)
  b.beam([sign*.124,.511,-.5],[sign*.062,.373,-.648],.021,chest,.009)
  const p=(f:number)=>[sign*(.06+.14*f),.61+.93*f-.4*f*f,-.39+.47*f+.51*f*f]
  for(let j=0;j<(calf?2:8);j++)b.beam(p(j/8),p((j+1)/8),.034-j*.0036,dark,.03-j*.0036)
 }
 b.finish(head)
 tail.position.set(0,1.14,.71)
 b.beam([0,0,0],[0,-.5,.16],.03,ivory,.011)
 b.rock(.063,.138,.048,dark,0,-.53,.159);b.finish(tail)
 const legs=[-1,1].flatMap(k=>[-1,1].map(sign=>{
  const upper=new T.Group(),lower=new T.Group()
  upper.position.set(.15*sign,1.03,k*.49)
  lower.position.set(0,-.476,0);upper.add(lower);root.add(upper)
  b.beam([0,0,0],[0,-.48,0],.123,k<0?chest:ivory,.046);b.finish(upper)
  b.beam([0,0,0],[0,-.5,0],.048,ivory,.031)
  b.rock(.058,.06,.091,dark,0,-.51,-.02);b.finish(lower)
  return {upper,lower,k,sign}
 }))
 const shade=new T.Mesh(new T.PlaneGeometry(1.42,2.7),new T.MeshBasicMaterial({map,color:0x331227,transparent:true,depthWrite:false}))
 shade.rotation.x=-1.57;shade.position.y=.04;root.add(shade)
 return (x:number,s:number,yaw:number,phase:number,run:number,drink:number,t:number)=>{
  root.position.set(x,bed(x,s)+.05*run*Math.abs(Math.sin(phase)), -s)
  root.rotation.y=-yaw
  head.rotation.x=-1.41*drink+.05*Math.sin(t*2.1)+.06*run*Math.sin(phase)
  head.rotation.y=.28*(1-drink)*Math.sin(t*1.46)
  tail.rotation.z=.15*Math.sin(4*t)+.31*run
  for(const {upper,lower,k,sign} of legs){
   const v=phase+(sign*k>0?Math.PI:0)
   upper.rotation.x=run*Math.sin(v)*.59
   lower.rotation.x=run*Math.max(0,-Math.cos(v))*(-.79)
  }
 }
}
export function wildlife(scene:T.Scene,w:SunRoad,map:T.Texture){
 const group=new T.Group()
 const b=new Batch(),x=trail(206)+10,y=bed(x,206),stone=0xb76e44,gold=0xffb844
 for(const k of [-1,1]){
  b.beam([x+k*3,y-2,-206],[x+k*3,y+5,-206],.47,stone)
  b.box(x+k*3,y+4.94,-206,1.47,.5,1.37,gold)
  w.ground.block(x+k*3,206,.56)
 }
 b.box(x,y+5.5,-206,8,1,1.6,0x1a5361)
 for(let j=0;j<3;j++)b.box(x+1.25*(j-1),y+5.58,-205.12,.5,.5,.12,gold,0,0,.785)
 b.beam([x,y-.7,-206],[x,y+.8,-206],2.46,stone)
 b.beam([x,y+.81,-206],[x,y+.87,-206],2.52,0x442431)
 w.ground.block(x,206,2.34)
 b.finish(scene)
 const well=new Batch()
 well.beam([x,y+.88,-206],[x,y+.94,-206],2.25,0x29d8d0)
 // A flowing trough and a new patch of flowers remain at supper.
 for(const side of [-1,1]){
  const u=side*4.46
  well.box(u,.32,-1165,1.9,.71,1.4,stone)
  well.box(u,.71,-1165,1.63,.11,1.21,0x43d4ce)
  for(let i=0;i<26;i++){
   const px=u+Math.cos(i)*1.48,pz=-1165+Math.sin(i)*1.27
   well.beam([px,0,pz],[px,.34,pz],.045,0x308359)
   well.rock(.117,.172,.105,i%2?0xff6751:0xe8b0ff,px,.39,pz)
  }
 }
 well.finish(group);scene.add(group)
 const beacon=glow(scene,map,x,y+1.06,-206,0x69fffe,5.7)
 const herd=[false,false,true].map(calf=>oryx(scene,map,calf))
 return (s:number,t:number)=>{
  const revived=w.book.rain?.gift
  group.visible=!!revived
  beacon.material.opacity=.75+.18*Math.sin(t*2.75)
  herd.forEach((draw,i)=>{
   if(s>1050&&revived){
    const u=i===0?-4.5:i===1?-5.7:-3.65
    draw(u,1166.8+i*.24,Math.PI+.26*(i-1),0,0,ease(Math.sin(t*.83+i)+.3)*.62,t+i)
    return
   }
   const age=w.herd/60-.31*i
   const f=ease(age/4.25)
   const progress=20*f
   const at=201-i*2.6+2*f
   draw(trail(at)-10+progress,at,Math.PI*.5-.53*f,progress*(i===2?3.84:2.85),
    ease(age*2.5)*ease((4.25-age)*1.8),f*.42*ease(Math.sin(t*.81+i)+.36),t+i)
  })
 }
}
