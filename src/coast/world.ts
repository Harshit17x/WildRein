import * as T from 'three'
import {mount} from '../view/horse.ts'
import {horse,type RideState} from '../ride/horse.ts'
import {Batch} from '../view/geometry.ts'
import {glow,glowMap} from '../jungle/gorge.ts'
import {ease} from '../world/surface.ts'
import {shutters,bed} from './bay.ts'
import type {Voyage} from './voyage.ts'
import {fort} from './vault.ts'
import {landmarks} from './landmarks.ts'
import {signals} from './signals.ts'
import {grove,shore} from './shore.ts'

function beacon(scene:T.Scene,v:Voyage,map:T.Texture){
 const b=new Batch(),stone=0xffe5b0,red=0xb33423,brass=0xf7b246,iron=0x21333c
 function tier(y:number,h:number,w:number,u:number,c:number){
  b.add(new T.CylinderGeometry(u,w,h,24),c,14,y+h/2,-654)
 }
 tier(10,5,9.8,8,iron)
 for(let i=0;i<5;i++){
  tier(15+i*7,7,8-i*.8,7.2-i*.8,i%2?red:stone)
  tier(15+i*7,.36,8.19-i*.8,8.19-i*.8,iron)
  const a=i*1.35
  b.box(14+(7.65-i*.8)*Math.sin(a),18+i*7,-654+(7.65-i*.8)*Math.cos(a),1.17,2.44,.68,iron,0,a)
 }
 tier(50,1.8,4,6,iron);tier(51.8,.4,6,6,brass)
 tier(52.2,1,4.1,4.1,iron);tier(53.2,5,3.7,3.7,0x508988)
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8,x=Math.sin(a),z=Math.cos(a)
  b.beam([14+x*3.78,53,-654+z*3.78],[14+x*3.78,58.2,-654+z*3.78],.126,iron)
  b.beam([14+x*5.65,52,-654+z*5.65],[14+x*5.65,53.6,-654+z*5.65],.08,iron)
 }
 for(const y of [52.8,53.6])b.add(new T.TorusGeometry(5.65,.09,6,32),iron,14,y,-654,Math.PI/2)
 for(let i=0;i<10;i++)tier(53.35+i*.48,.14,3.75,3.75,0xaee6d7)
 tier(58.2,.6,4.9,4.9,iron);tier(58.8,4,4.9,.45,red);tier(62.8,3,.29,.1,brass)
 b.box(14,14.6,-645.5,3,5.2,1.1,iron)
 for(const x of [-184,-30]){
  const s=x===-30?626:300,y=bed(x,s)
  b.beam([x,y-1,-s],[x,y+17,-s],4,0x987465,2.8)
  b.beam([x,y+17,-s],[x,y+19,-s],3.7,iron)
  b.beam([x,y+19,-s],[x,y+22,-s],1.8,brass)
  b.beam([x,y+22,-s],[x,y+25,-s],3.8,red,.14)
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4
   b.beam([x+2*Math.sin(a),y+19,-s+2*Math.cos(a)],[x+2*Math.sin(a),y+22,-s+2*Math.cos(a)],.13,iron)
  }
  for(const h of [1,6,12,16]){
   const radius=4-h*.07
   b.add(new T.TorusGeometry(radius,.17,6,24),iron,x,y+h,-s,Math.PI/2)
   if(h>1)b.box(x,y+h-1.6,-s+radius+.1,1.1,2.1,.29,iron)
  }
  b.box(x,y+1.97,-s+3.88,2.27,4.17,.42,0x41252a)
  glow(scene,map,x,y+20.5,-s+2.35,0xff9a37,18)
  v.ground.wall(x,s,8,8)
 }
 const gates=shutters.map(([x,s],i)=>{
  const y=bed(x,s)
  for(const sign of [-1,1]){
   const u=x+sign*4.8
   b.beam([u,y-.3,-s],[u,y+7,-s],.34,iron)
   for(const h of [.4,3,6.6])b.beam([u,y+h,-s],[u,y+h+.35,-s],.44,brass)
   b.box(u,y+1.5,-s,1,2,1,0x9a6751)
  }
  b.box(x,y+6.3,-s,11,.71,.64,iron)
  for(let j=0;j<=i;j++)b.box(x+j*.9-i*.45,y+6.3,-s+.37,.49,.49,.15,brass,0,0,.785)
  const doors=[-1,1].map(sign=>{
   const m=new T.Group()
   m.position.set(x+sign*4.51,y+4.95,-s);scene.add(m)
   const l=new Batch()
   for(let j=0;j<6;j++)l.box(-sign*1.46,j*.31-.8,0,2.92,.25,.18,j%2?red:0x74271e)
   l.finish(m,false)
   return m
  })
  return {doors,light:glow(scene,map,x,y+5.8,-s+.6,0xffb637,10)}
 })
 b.finish(scene)
 const flare=glow(scene,map,13,55.8,-649.7,0xffd775,49),answer=glow(scene,map,-29,bed(-30,626)+20,-623,0xffdb77,34)
 const lit=new T.Mesh(new T.CylinderGeometry(3.72,3.72,4.76,24),new T.MeshBasicMaterial({color:0xffdd86}))
 scene.add(lit);lit.position.set(14,55.7,-654)
 const beam=new T.Mesh(new T.ConeGeometry(22,305,32,1,true).translate(0,-152.5,0).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0xffdb91,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.11}))
 scene.add(beam);beam.position.set(14,55.8,-654)
 return (t:number,age:number)=>{
  gates.forEach(({doors,light},i)=>{
   const fired=v.done||v.step>i
   light.visible=v.complete;light.material.color.set(fired?0x49ffc5:0xffb637)
   light.material.opacity=fired?.58:i===v.step?.84+.15*Math.sin(t*3):.06
   doors.forEach((m,j)=>m.rotation.y+=((fired?(j?1:-1)*1.48:0)-m.rotation.y)*.12)
  })
  lit.visible=flare.visible=v.done||!!v.watch&&!v.watch.trail
  beam.visible=v.done&&!v.watch
  beam.rotation.order='YXZ';beam.rotation.y=-1.34+2.36*ease(age/4);beam.rotation.x=-.48
  const flash=t%5
  flare.material.opacity=flash<.65||flash>1&&flash<1.6?1:.58
  answer.visible=v.done&&age>3;answer.material.opacity=flash>2&&flash<3.6?1:.36
 }
}

export function coastWorld(v:Voyage,asset:Parameters<typeof mount>[1]){
 const scene=new T.Scene(),map=glowMap(),high=v.ground.high
 scene.background=new T.Color(high?0xebb2a6:0xffce98)
 scene.fog=new T.Fog(scene.background,54,774)
 const sun=new T.DirectionalLight(high?0xffb595:0xffddb0,high?1.88:2.18)
 sun.castShadow=true;sun.shadow.mapSize.setScalar(1024)
 Object.assign(sun.shadow.camera,{near:.5,far:126,left:-29,right:29,top:29,bottom:-29})
 sun.shadow.normalBias=.035;sun.shadow.bias=-.00027
 scene.add(sun.target)
 scene.add(sun,new T.HemisphereLight(high?0xc2cfff:0xfff5e1,0xc89071,high?1.39:1.59))
 const vault=fort(scene,map,v)
 const sea=shore(scene,v.ground),harbour=landmarks(scene,v.ground,map),tower=beacon(scene,v,map)
 grove(scene,v.ground)
 const route=signals(scene,v,map)
 const birds=Array.from({length:16},(_,i)=>{
  const root=new T.Group();scene.add(root)
  const wings=[-1,1].map(sign=>{
   const b=new Batch()
   b.beam([0,0,0],[sign*.56,.18,0],.11,0xfff9dc,.075)
   b.beam([sign*.56,.18,0],[sign*1.08,0,.24],.084,0x374052,.008)
   return b.finish(root,false)
  })
  return (t:number)=>{
   const a=t*.24+i*2.4
   root.position.set((high?-53:51)+Math.cos(a)*(21+i),14+i*.62+Math.sin(a*2)*2,-68-(i%3)*114+Math.sin(a)*26)
   root.rotation.y=-a
   wings.forEach((m,j)=>m.rotation.z=(j?1:-1)*(.14+Math.sin(7*t+i)*.38*ease(Math.sin(a*3))))
  }
 })
 const herd=Array.from({length:4},(_,i)=>{
  const rig=mount(scene,asset,false),body=horse(0,0,-Math.PI/2)
  rig.root.visible=false
  const owned:T.BufferGeometry[]=[]
  rig.model.traverse(o=>{
   if(!(o instanceof T.SkinnedMesh))return
   if(['Leather','Felt','Brass'].includes(o.material.name))o.visible=false
   if(o.material.name!=='Hide'||i===0)return
   const geo=o.geometry.clone(),a=geo.attributes.color,c=new T.Color([0,0x3d2a29,0xf7e9d3,0xca5523][i])
   o.geometry=geo;owned.push(geo)
   for(let j=0;j<a.count;j++){
    const shade=Math.min(1,.04+a.getX(j)*2.43)
    a.setXYZ(j,c.r*shade,c.g*shade,c.b*shade)
   }
  })
  return {rig,body,owned}
 })
 function draw(h:RideState,t:number,cam:T.Camera){
  const age=v.finish<0?20:(h.tick-v.finish)/60
  sun.position.set(h.x+25,h.y+38,h.z-42)
  sun.target.position.set(h.x,h.y,h.z)
  sea(cam,t);harbour(t);vault?.(t);tower(t,age);route?.(h,t)
  for(const bird of birds)bird(t)
  herd.forEach(({rig,body},i)=>{
   if(v.watch?.trail&&i===2){
    rig.root.visible=h.z< -350
    if(!rig.root.visible)return
    const age=v.watch.answeredAt<0?(v.book.heard?12:-1):(h.tick-v.watch.answeredAt)/60
    const call=ease((age-1)/3)
    body.x=99-4*call;body.y=8.8;body.z=-421+3*call
    body.yaw=-Math.PI/2-.9*ease(age)-.84*ease((age-3.8)/1.2)
    body.speed=age>1&&age<4?1.7:0;body.gait=body.speed?'walk':'rest'
    body.cycle=call*3;body.braking=v.watch.answering?.58:body.braking*.96
    body.listen=.72*Math.sin(t*1.54)
    rig.draw(body,t,.88,0,false)
    return
   }
   const a=age-i*1.1
   rig.root.visible=v.done&&a>=0&&a<12
   rig.root.scale.setScalar((i===3?.73:1)*ease(a/.6)*ease((12-a)/.7))
   if(!rig.root.visible)return
   body.x=13-a*6;body.z=-607-i*1.7;body.y=bed(body.x,-body.z)
   body.speed=6;body.gait='canter';body.cycle=a*(i===3?2.17:1.74+i*.061);body.jungle=v.ground
   rig.draw(body,t)
  })
 }
 function dispose(){
  for(const {rig,owned} of herd){
   for(const g of owned)g.dispose()
   rig.root.removeFromParent()
   const bones=new Set<T.Skeleton>()
   rig.root.traverse(o=>{if(o instanceof T.SkinnedMesh)bones.add(o.skeleton)})
   for(const s of bones)s.dispose()
  }
  scene.traverse(o=>{
   if(o instanceof T.Mesh||o instanceof T.Sprite||o instanceof T.Points){
    if(!(o instanceof T.Sprite))o.geometry.dispose()
    o.material.dispose()
   }
  })
  map.dispose();sun.shadow.dispose()
 }
 return {scene,draw,dispose}
}
