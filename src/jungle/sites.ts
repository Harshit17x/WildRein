import * as T from 'three'
import {Batch} from '../view/geometry.ts'
import {guardian,moths} from './guardians.ts'
import {deer} from './wildlife.ts'
import type {RideState} from '../ride/horse.ts'
import {land,road} from './land.ts'
import type {Site,Expedition} from './expedition.ts'
import {torch,glow} from './gorge.ts'

const gold=0xb99349,stone=0x4b5550
function pillar(b:Batch,x:number,y:number,z:number,h:number){
 b.box(x,y+h*.5-.65,z,1.33,h+1.3,1.35,stone)
 for(const d of [0,.34,h-.57,h-.24,h])b.box(x,y+d,z,1.8,.26,1.78,d===h?0x516e32:0x606353)
 b.box(x,y+h-.79,z,1.44,.13,1.46,gold)
 for(const s of [-1,1])b.box(x,y+h*.55,z+s*.677,.55,h*.59,.04,0x2c3936)
 b.box(x,y+h*.6,z+.74,.42,.42,.12,gold,0,0,.785)
}
export function landmark(scene:T.Scene,j:Expedition,s:Site,id:number,map:T.Texture){
 const root=new T.Group(),b=new Batch(),ox=s.x,oz=s.z
 root.position.set(ox,0,oz);scene.add(root)
 const floor=(x:number,z:number)=>land(ox+x,oz+z),y=floor(0,0)
 const block=(x:number,z:number,w:number,d=w)=>j.ground.block(ox+x,oz+z,w,d)
 const herd=s.kind==='deer'?[deer(root,s,false),deer(root,s,true)]:[]
 const actions:((t:number)=>void)[]=[]
 if(s.kind==='deer'||s.kind==='ring'){
  const lead=moths(root,s,map,s.kind==='deer')
  actions.push(t=>lead(t))
 }
 if(s.kind==='camp'){
  // Place the tent on the clearest shoulder, including east-west roads.
  let x=0,z=0,best=-Infinity
  for(let k=0;k<24;k++){
   const a=k*Math.PI/12,u=8*Math.cos(a),v=8*Math.sin(a)
   if(Math.abs(u)<4&&v>0)continue
   const score=road(ox+u,oz+v)-.4*Math.abs(floor(u,v)-y)
   if(score>best){x=u;z=v;best=score}
  }
  const h=floor(x,z),fx=x*.66,fz=z*.66
  for(const a of [-1,1]){
   b.box(x+a*1.05,h+1,z,.15,3.65,4.6,0xbb8c50,0,0,a*.67)
   b.beam([x,h+2.54,z+2.4*a],[x,h-.34,z+2.4*a],.086,0x56301f)
  }
  b.box(x,h+1,z-2,2.2,2.1,.1,0x614932)
  for(let i=0;i<4;i++)b.box(x+2.6,h+.25+.58*(i%2),z+Math.floor(i/2),.9,.58,.9,0x784a28)
  block(x,z,2.2,2.2)
  actions.push(torch(root,b,map,fx,floor(fx,fz)-.92,fz))
  for(let i=0;i<12;i++)b.rock(.23,.2,.18,stone,fx+.65*Math.cos(i*.524),floor(fx,fz)+.24,fz+.65*Math.sin(i*.524))
  b.box(fx,floor(fx,fz)+.15,fz,.33,.8,.31,0x482f1d)
 }else if(s.kind==='deer'){
  for(let i=0;i<10;i++)b.rock(.37,.13,.34,0x45c3aa,5+.84*Math.sin(i),floor(5,-2)+.1,-2+.84*Math.cos(i))
 }else if(s.kind==='trial'){
  for(const [i,p] of [s,...s.points].entries()){
   const z=p.z-oz,h=floor(0,z)
   for(const sign of [-1,1]){
    b.beam([sign*4.6,h-2,z],[sign*4.6,h+4,z],.2,0x583d26)
    block(sign*4.6,z,.18)
    b.box(sign*4.6,h+3.2,z,.76,1.48,.09,i%2?0xd78430:0x118286)
    const mid=i%2?.4:2.16
    b.box(sign*2.7,h+mid,z,.17,.5,.48,0xffcc66)
   }
   if(!i)b.box(0,h+4,z,9.8,.39,.41,gold)
   else if(i%2)b.beam([-4.6,h+.32,z],[4.6,h+.32,z],.3,0x8b4a23)
   else{
    b.beam([-4.6,h+2.58,z],[4.6,h+2.58,z],.16,0x2e4830)
    for(let k=-12;k<=12;k++)b.box(k*.35,h+2.43,z,.13,.69,.09,0x588936,.23,0,k*.1)
   }
  }
 }else{
  const buried=s.kind==='vault'
  if(buried){
   for(const d of [-1,1]){
    guardian(root,b,map,d*11.6,floor(11.6*d,29),29,1.49)
    block(11.6*d,29,2.3)
   }
   for(const d of [-1,1]){
    for(let i=-2;i<=6;i++)b.box(9*d,y+3,i*4,3,12,3.98,i%2?stone:0x42514b)
    actions.push(torch(root,b,map,d*6.55,y,10),torch(root,b,map,d*5.9,y,25))
   }
   b.box(0,y+5,-13,18,11,3,0x263932)
   b.box(0,y+8,8,20,3,39,0x263832)
   for(let i=0;i<4;i++)b.box(0,y+9.7+i*1.38,6,19-3*i,1.42,36-6*i,i%2?0x47603a:stone)
   b.box(0,y+5.81,27,17,1.65,2,stone)
   for(let i=-6;i<=6;i++)b.box(i,y+5.9,28.12,.51,.51,.23,i%3?gold:0x54cfaf,0,0,.785)
   // Staggered masonry and broken root curtains mark the sunken threshold.
   for(let i=0;i<15;i++){
    const x=1.34*(i-7)
    b.box(x,y+7.72,27.8,1.31,1.48,1.1,i%3?0x525d4d:0x686e58)
    b.rock(.93,.35+.18*Math.cos(i*8),.85,0x395326,x,y+8.57,28)
    const len=.46+2.54*Math.abs(Math.sin(i*27))
    b.beam([x,y+8.55,28.3],[x+.29,y+8.55-len,28.48],.074,0x324129,.021)
    for(let k=0;k<4;k++)b.rock(.14,.25,.07,0x517336,x+.16,y+8.39-k*len*.24,28.53,0,0,k%2?-.56:.56)
   }
   for(const d of [-1,1]){
    pillar(b,7.62*d,y,28.5,8)
    for(let k=0;k<6;k++){
     const z=22-k*5
     if(d===1){
      b.box(0,y+6.39,z,15,.67,1.06,0x485143)
      b.box(0,y+6.05,z,12,.1,.47,gold)
     }
     for(let i=0;i<5;i++)b.box(6.97*d,y+2.56,z+i*.73,.19,4.6,.68,i%2?0x445046:0x50594a)
     b.box(6.75*d,y+2.63,z+1.46,.23,1.36,1.36,gold,.785)
    }
   }
  }
  for(let i=0;i<8;i++){
   const x=i%2?8:-8,z=9*Math.floor(i/2)-6
   pillar(b,x,floor(x,z),z,buried?6:3+Math.sin(i*3.3)*2)
   if(!buried)block(x,z,.8)
  }
  if(!buried){
   guardian(root,b,map,0,floor(0,-11),-11,1.12)
   block(0,-11,1.7)
  }
  const seal=new T.Mesh(new T.TorusGeometry(1.71,.14,6,24),new T.MeshBasicMaterial({color:0x6cdab9}))
  seal.position.set(0,floor(0,-10)+(buried?3:6),-10);root.add(seal)
  b.box(0,floor(0,-10)+(buried?3:6),-10,1.45,1.45,.43,gold,0,0,.785)
  block(0,-10,.9)
 }
 b.finish(root)
 const beacon=glow(root,map,0,y+3.52,0,0xffb73e,3.8)
 const mark=new T.Mesh(new T.OctahedronGeometry(.37),new T.MeshBasicMaterial({color:0xffe599}))
 root.add(mark)
 const target=new T.Mesh(new T.TorusGeometry(1.45,.072,6,30),new T.MeshBasicMaterial({color:0x78ffe3}))
 root.add(target)
 const aura=glow(root,map,0,0,0,0x66ffdc,4)
 const post=new T.Mesh(s.kind==='camp'?new T.CylinderGeometry(.22,.22,.48,6):new T.OctahedronGeometry(.35),new T.MeshBasicMaterial({color:0xeaffe9}))
 if(s.kind==='camp'){
  for(const y of [-.27,.27]){
   const cap=new T.Mesh(new T.CylinderGeometry(.23,.29,.09,6),new T.MeshBasicMaterial({color:gold}))
   cap.position.y=y;post.add(cap)
  }
 }
 root.add(post)
 return (h:RideState,t:number)=>{
  const {x,z}=h
  root.visible=Math.hypot(ox-x,oz-z)<(s.kind==='trial'?260:112)
  if(!root.visible)return
  for(const f of actions)f(t)
  for(const animate of herd)animate(h,t)
  const active=j.active===id
  mark.visible=beacon.visible=!active&&(!(j.book.done&1<<id)||s.kind==='trial')
  mark.position.set(0,y+3.52+.18*Math.sin(t*3),0);mark.rotation.y=t*1.68
  const q=active&&j.target
  target.visible=aura.visible=post.visible=!!q
  if(q){
   const wx=q.x-ox,wz=q.z-oz,h=land(q.x,q.z)
   target.position.set(wx,h+.13,wz);target.rotation.x=Math.PI/2
   post.position.set(wx,h+2.46+.19*Math.sin(t*3),wz);post.rotation.y=t*1.89
   aura.position.copy(post.position)
  }
 }
}
