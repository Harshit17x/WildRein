import * as T from 'three'
import {mount} from '../view/horse.ts'
import {Batch,randomSource} from '../view/geometry.ts'
import {horse,type RideState} from '../ride/horse.ts'
import {gaitFor} from '../ride/stride.ts'
import {glow,glowMap} from '../jungle/gorge.ts'
import {ease} from '../world/surface.ts'
import {bed,trail} from './road.ts'
import {landscape} from './land.ts'
import {wildlife} from './herd.ts'
import {gallery} from './gallery.ts'
import {supper} from './supper.ts'
import {monuments} from './stone.ts'
import type {SunRoad} from './story.ts'

function pharaoh(scene:T.Scene,w:SunRoad,asset:Parameters<typeof mount>[1]){
 const rig=mount(scene,asset,false),b=horse(),owned:T.BufferGeometry[]=[],bones=new Set<T.Skeleton>()
 b.jungle=w.ground
 rig.model.traverse(o=>{
  if(!(o instanceof T.SkinnedMesh))return
  bones.add(o.skeleton)
  const name=o.material.name
  if(!['Hide','Hair','Felt','Leather','Brass'].includes(name))return
  const g=o.geometry.clone(),a=g.attributes.color,pos=g.attributes.position,col=new T.Color()
  owned.push(g);o.geometry=g
  for(let j=0;j<a.count;j++){
   const dark=pos.getY(j)<.39||pos.getZ(j)<-1.54
   const tone=name==='Hair'?0x261424:name==='Felt'?0x088e9b:name==='Leather'?0x353054:name==='Brass'?0xffce59:dark?0x592d24:0xffad42
   col.setHex(tone).multiplyScalar(.47+Math.min(.92,2.14*a.getX(j)))
   a.setXYZ(j,Math.min(1,col.r),Math.min(1,col.g),Math.min(1,col.b))
  }
 })
 rig.root.scale.setScalar(1.066)
 return {draw(h:RideState,t:number){
  const s=w.friend
  rig.root.visible=Math.abs(s+h.z)<145
  if(!rig.root.visible)return
  b.x=trail(s)+2.7;b.z=-s;b.y=bed(b.x,s)
  const yaw=Math.atan2(trail(s+1)-trail(s-1),2)
  const look=w.done||s>1160?ease((s-1160)/5)*-1.96:w.book.step<4?-2.77:-2.77*(1-ease((w.age-22)/85))
  b.yaw=yaw+look;b.speed=w.speed;b.tick=h.tick
  b.gait=gaitFor(w.speed,b.gait);b.cycle=w.stride
  b.listen=w.askingNow?-.87:w.speed<1?Math.sin(t*1.8)*.59-.3:Math.sin(t*2.1)*.22
  b.turn=(trail(s+4)+trail(s-4)-2*trail(s))*.93
  b.braking=w.askingNow?.64:w.escort?ease((w.age-32)/24)*ease((107-w.age)/28):0
  rig.draw(b,t,.95)
 },dispose(){rig.root.removeFromParent();for(const g of owned)g.dispose();for(const s of bones)s.dispose()}}
}

export function sunWorld(w:SunRoad,asset:Parameters<typeof mount>[1]){
 const scene=new T.Scene(),map=glowMap(),r=randomSource(36)
 const sky=new T.Color(0x86ccdb),dust=new T.Color(0xd98a56),dusk=new T.Color(0x745693)
 const fog=new T.FogExp2(0xffd6ab,.0068),haze=new T.Color(0xffcf9f),pink=new T.Color(0xd7807d)
 scene.fog=fog;scene.background=new T.Color()
 const light=new T.DirectionalLight(0xffe5c1,2.32)
 light.castShadow=true;light.shadow.mapSize.setScalar(1024)
 Object.assign(light.shadow.camera,{near:.5,far:142,left:-32,right:32,top:32,bottom:-32})
 light.shadow.normalBias=.048;light.shadow.bias=-.00038
 const ambient=new T.HemisphereLight(0xfff7e7,0xecaf93,1.66)
 scene.add(ambient,light,light.target)
 const animals=wildlife(scene,w,map)
 const table=supper(scene,w,map),land=landscape(scene,w.ground),stones=monuments(scene,map,w),friend=pharaoh(scene,w,asset)
 const disc=new T.Mesh(new T.CircleGeometry(20,56),new T.MeshBasicMaterial({color:0xfff3c3,fog:false}))
 scene.add(disc)
 const halo=glow(scene,map,0,0,0,0xffd06a,188)
 halo.material.fog=false
 const grains=new T.Float32BufferAttribute(new Float32Array(1300*3),3)
 const sand=new T.Points(new T.BufferGeometry().setAttribute('position',grains),new T.PointsMaterial({size:.17,map,color:0xffeca8,transparent:true,depthWrite:false}))
 sand.frustumCulled=false;scene.add(sand)
 const gusts=Array.from({length:24},(_,i)=>{
  const m=glow(scene,map,0,0,0,0xffba67,35+r()*43,3+r()*11)
  m.material.rotation=(r()-.5)*.24
  m.material.blending=T.NormalBlending
  return {m,offset:r()*95,s:i*7.73}
 })
 const birds=Array.from({length:8},(_,i)=>{
  const body=new T.Group()
  const wings=[-1,1].map(k=>{
   const b=new Batch()
   b.beam([0,0,0],[k*.74,.17,0],.118,0x41293a,.082)
   b.beam([k*.74,.17,0],[k*1.38,.04,.22],.102,0x301933,.014)
   b.beam([0,.06,-.19],[0,0,.45],.109,0x432433,.05)
   return b.finish(body,false)
  })
  scene.add(body)
  return (t:number)=>{
   const a=t*.27+i*2.34
   body.position.set(trail(74+i*148)+22*Math.cos(a),13+Math.sin(a*3)*2,-74-i*148+22*Math.sin(a))
   body.rotation.y=-a+Math.PI;body.rotation.z=.29
   wings.forEach((m,j)=>m.rotation.z=(j?1:-1)*Math.sin(8*t+i)*ease(Math.sin(a*2))*.46)
  }
 })
 const outside=new T.Group(),inside=new T.Group()
 outside.add(...scene.children)
 scene.add(outside,inside)
 let tunnel:ReturnType<typeof gallery>|undefined
 const night=new T.HemisphereLight(0xa6d9ff,0x6377bb,1.64)
 const lantern=new T.PointLight(0xffd192,25,22,1.5)
 inside.add(night,lantern)
 function draw(h:RideState,time:number,safe:boolean,comfort:boolean){
  outside.visible=!w.below;inside.visible=!!w.below
  if(w.below){
   tunnel??=gallery(inside,map)
   fog.color.setHex(0x154259);fog.density=.016
   ;(scene.background as T.Color).copy(fog.color)
   lantern.position.set(h.x,h.y+4,h.z-2)
   tunnel(w.below,-h.z,time,comfort)
   return
  }
  const {x,y,z}=h,s=-z,storm=w.ground.storm,evening=ease((s-852)/298)
  light.position.set(x+26,y+34,z+16);light.target.position.set(x,y,z)
  light.color.setHex(0xffe5c1).lerp(pink,evening*.7)
  light.intensity=2.26-1.36*storm-.78*evening
  ambient.intensity=1.6-.35*evening
  fog.color.copy(haze).lerp(pink,evening).lerp(dust,storm)
  fog.density=.0067+.023*storm
  ;(scene.background as T.Color).copy(sky).lerp(dusk,evening).lerp(dust,storm)
  disc.position.set(x-67,y+90-48*evening,z-303);halo.position.copy(disc.position);halo.position.z+=5
  disc.visible=halo.visible=storm<.8;halo.material.opacity=.85*(1-storm)
  const t=comfort?time*.23:time
  sand.visible=storm>.02;sand.material.opacity=storm*(comfort?.24:.68)
  if(sand.visible){
   const n=safe?440:grains.count
   sand.geometry.setDrawRange(0,n)
   for(let i=0;i<n;i++){
    const u=x+(i*31.67+t*16)%54-27,v=s+(i*23.83)%61-17
    grains.setXYZ(i,u,y+(i*5.26)%12-1+.51*Math.cos(t*3+i),-v)
   }
   grains.needsUpdate=true
  }
  for(const a of gusts){
   const u=x+(a.offset+t*10)%95-47,v=s+(a.s%88)-18
   a.m.position.set(u,bed(u,v)+2,-v)
   a.m.material.opacity=.07+.34*storm
  }
  animals(s,time);table(time,s);land.draw(s,safe);stones(s,time);friend.draw(h,time)
  for(const bird of birds)bird(time)
 }
 function dispose(){
  friend.dispose();land.dispose()
  const resources=new Set<T.BufferGeometry|T.Material>()
  scene.traverse(o=>{
   if(o instanceof T.Mesh||o instanceof T.Points)resources.add(o.geometry)
   if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.Sprite)resources.add(o.material)
  })
  for(const item of resources)item.dispose()
  light.shadow.dispose();map.dispose()
 }
 return {scene,draw,dispose}
}
