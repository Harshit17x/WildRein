import * as T from 'three'
import {Batch,randomSource} from '../view/geometry.ts'
import {ease} from '../world/surface.ts'
import type {RideState} from '../ride/horse.ts'
import {glow} from './gorge.ts'
import {land,road,distance,mangroves} from './land.ts'
import {course,fenLevel,quarters} from './rim.ts'
import type {Expedition} from './expedition.ts'

function heron(group:T.Group,map:T.Texture){
 const b=new Batch(),white=0xfffcec
 b.rock(.22,.25,.61,white,0,0,0)
 b.rock(.17,.16,.43,0xa4d4dd,0,0,.37)
 b.beam([0,0,-.34],[0,.48,-.6],.17,white,.102)
 b.beam([0,.48,-.6],[0,.78,-.37],.11,white,.097)
 b.beam([0,.78,-.37],[0,1.1,-.59],.094,white,.08)
 b.rock(.109,.116,.108,white,0,.48,-.6)
 b.rock(.104,.111,.106,white,0,.78,-.37)
 b.rock(.129,.132,.21,white,0,1.12,-.65)
 b.beam([0,1.1,-.75],[0,1.064,-1.24],.076,0xffb044,.004)
 for(const s of [-1,1]){
  b.rock(.029,.029,.029,0x18252c,.113*s,1.14,-.69)
  b.beam([s*.05,1.18,-.55],[s*.08,1.04,-.08],.046,white,.01)
 }
 const bird=b.finish(group,false)
 const wings=[-1,1].map(s=>{
  b.rock(.64,.076,.3,white,s*.53,0,0)
  for(let k=0;k<8;k++)b.rock(.54,.048,.116,k>4?0x9dccdc:0xe1f2ed,s*(1.1-k*.09),-.015,k*.085,0,-s*(.12+k*.14))
  const wing=b.finish(bird,false)
  b.beam([0,0,0],[0,-.5,-.05],.029,0x385060,.021)
  b.beam([0,-.5,-.05],[0,-1,.03],.024,0x385060,.015)
  const leg=b.finish(bird,false);leg.position.set(.1*s,-.07,.05)
  return {s,wing,leg}
 })
 const aura=glow(bird,map,0,.42,0,0x83fff5,3.6);aura.material.opacity=.5
 bird.scale.setScalar(1.48)
 const nodes=course[0]
 let step=-1,start=0
 return (t:number,n:number)=>{
  if(n!==step){start=n>step&&step>=0?t:t-4;step=n}
  const u=Math.min(1,Math.max(0,(t-start)/2.72))
  const flight=Math.sin(u*Math.PI),spread=ease(flight*3)
  const a=nodes[Math.max(0,n-1)],z=nodes[n]
  bird.position.set(T.MathUtils.lerp(a.x,z.x,ease(u)),1.5+flight*5+.065*Math.sin(t*3),T.MathUtils.lerp(a.z,z.z,ease(u))-1260)
  bird.rotation.y=Math.PI+Math.atan2(z.x-a.x,z.z-a.z)*spread+(1.23+.3*Math.sin(t*.81))*(1-spread)
  bird.rotation.x=-.16*flight
  for(const {s,wing,leg} of wings){
   wing.rotation.y=-s*1.39*(1-spread)
   wing.rotation.z=s*(.93*Math.sin(t*9)*spread-.1*(1-spread))
   leg.rotation.x=-1.35*spread
  }
 }
}

export function moonfen(scene:T.Scene,j:Expedition,map:T.Texture){
 const root=new T.Group(),r=randomSource(782),b=new Batch()
 root.position.set(0,fenLevel,1260);scene.add(root)
 const pool=new T.PlaneGeometry(183,154,96,86),a=pool.attributes.position
 const pond=new T.Mesh(pool,new T.MeshPhongMaterial({color:0x167177,specular:0x8edacb,shininess:16,transparent:true,opacity:.79,depthWrite:false}))
 pond.rotation.x=-Math.PI/2;root.add(pond)
 // Keep a clear wading channel through each cluster of stilt roots.
 for(const {x,z,h} of mangroves){
  const y=land(x,z+1260)-fenLevel
  j.ground.block(x,z+1260,1.3)
  b.beam([x,y+2,z],[x+.8,h,z-.6],1.08,0x4c4337,.35)
  for(let n=0;n<9;n++){
   const u=Math.cos(n*2.4),v=Math.sin(n*2.4),dx=2+r()*2.5
   const knee=[x+u*dx*.74,y+1.7+r(),z+v*dx*.74]
   b.beam([x,y+3.5+r()*2,z],knee,.36,0x524738,.29)
   b.beam(knee,[x+u*dx,y-1,z+v*dx],.29,0x4a3b2d,.104)
   b.beam([x+.5,h-5,z],[x+4*u,h,z+4*v],.26,0x463d34,.12)
  }
 }
 for(let k=0;k<185;k++){
  const x=(r()-.5)*150,z=(r()-.5)*128
  if(Math.hypot(x*.84,z)>65||road(x,z+1260)<3)continue
  for(let n=0;n<6;n++){
   const u=x+r()*3,v=z+r()*3
   b.rock(.22+r()*.47,.035,.41,n%2?0x49905a:0x2b7058,u,.061,v,0,r()*6)
  }
  for(let n=0;n<7;n++){
   const theta=n*2.4
   b.rock(.064,.35+r()*.63,.13,0x44805b,x+.5*Math.cos(theta),.25,z+.5*Math.sin(theta),.36,theta)
  }
  flower(b,x,z,.23)
 }
 for(const [k,p] of course[0].entries()){
  if(k===3){
   for(let n=0;n<34;n++){
    const t=n*2.4,x=1.35*Math.cos(t),z=p.z-1260+1.35*Math.sin(t)
    b.rock(.28,.26,.88,0x975f31,x,.26+r()*.3,z,0,-t)
   }
   for(let n=0;n<3;n++)b.rock(.31,.49,.32,0xd7fff2,Math.sin(n*2.1)*.45,.57,29+.47*Math.cos(n*2.1))
  }else for(let n=0;n<12;n++)flower(b,p.x+3.65*Math.cos(n*.524),p.z-1260+3.65*Math.sin(n*.524),.47)
 }
 b.finish(root,false)
 const bird=heron(root,map)
 const light=glow(root,map,0,1,0,0x6bfff8,6)
 const wakes=Array.from({length:9},()=>{
  const ring=new T.Mesh(new T.RingGeometry(.93,1,32),new T.MeshBasicMaterial({color:0xb7fff7,transparent:true,depthWrite:false}))
  ring.rotation.x=-Math.PI/2;root.add(ring)
  return {ring,at:-10}
 })
 let last=-1,index=0
 return (h:RideState,t:number)=>{
  root.visible=distance(h,quarters[0])<185
  if(!root.visible)return
  const n=j.book.stars&1?3:j.voyage.index===0?j.voyage.step:0
  bird(t,n)
  const q=course[0][n]
  light.position.set(q.x,1,q.z-1260);light.material.opacity=.34+.16*Math.cos(3*t)
  for(let k=0;k<a.count;k++){
   const x=a.getX(k),z=a.getY(k)
   a.setZ(k,.03*Math.sin(x*1.32+z*.6+2*t)+.019*Math.cos(z*3.3-1.7*t))
  }
  a.needsUpdate=true;pool.computeVertexNormals()
  if(t<last){last=-1;for(const w of wakes)w.at=-10}
  if(h.surface==='water'&&h.grounded&&Math.abs(h.speed)>.3&&t-last>.146){
   last=t
   const w=wakes[index++%wakes.length];w.at=t
   const side=index%2?.32:-.32
   w.ring.position.set(h.x+side*Math.cos(h.yaw),.066,h.z-1260+side*Math.sin(h.yaw))
  }
  for(const {ring,at} of wakes){
   const age=t-at
   ring.visible=age>=0&&age<1.2
   ring.scale.setScalar(.22+age*1.39);ring.material.opacity=.46*(1-age/1.2)
  }
 }
}
function flower(b:Batch,x:number,z:number,s:number){
 for(let j=0;j<8;j++){
  const a=j*Math.PI/4
  b.rock(.35*s,s,.37*s,j%2?0xf5829c:0xffd3c5,x+Math.sin(a)*s*.68,.11+s*.41,z+Math.cos(a)*s*.68,.85,a)
 }
 b.rock(.56*s,s,.56*s,0xffd46e,x,.11+.51*s,z)
}
