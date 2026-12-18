import * as T from 'three'
import {mount} from '../view/horse.ts'
import {silks} from '../view/silks.ts'
import {horse} from '../ride/horse.ts'
import {ease} from '../world/surface.ts'
import {bank,deck,gorges} from '../jungle/land.ts'
import {line,rails} from './pursuit.ts'
import {abbey,floor,pools} from './road.ts'
import type {GhostRoad} from './story.ts'

type Asset=Parameters<typeof mount>[1]
// Use a second transform above the skeleton to reflect both horse and rider.
// The pool is flat and clear of other geometry. Draw the virtual image after the bed.
function shade(scene:T.Scene,asset:Asset,mounted:boolean,mirror=false){
 const reflection=new T.Group()
 reflection.scale.y=mirror?-1:1
 scene.add(reflection)
 const rig=mount(reflection,asset,false),b=horse(),bones=new Set<T.Skeleton>()
 const rider=mounted?silks(rig.root,rig.motion.b,1):undefined
 const pale=new T.MeshLambertMaterial({color:0x87f5f5,emissive:0x46949f})
 const mane=new T.MeshLambertMaterial({color:0xe7f8ff,emissive:0xa1dbff})
 const mats=[pale,mane]
 rig.model.traverse(o=>{
  if(!(o instanceof T.SkinnedMesh))return
  bones.add(o.skeleton)
  const hair=o.material.name==='Hair'
  if(!mounted&&!hair&&o.material.name!=='Hide')o.visible=false
  o.material=hair?mane:pale
  o.castShadow=o.receiveShadow=false;o.renderOrder=mirror?6:1
 })
 if(rider){
  const mat=rider.mesh.material
  mat.vertexColors=false;mat.color.setHex(0x9fffc2);mat.emissive.setHex(0x27a487)
  rider.mesh.renderOrder=mirror?6:1
  mats.push(mat)
 }
 for(const mat of mats){
  mat.depthTest=!mirror
  mat.transparent=true;mat.depthWrite=false
 }
 function show(x:number,y:number,z:number,yaw:number,speed:number,t:number,opacity:number,size=1){
  reflection.visible=opacity>.01
  if(!reflection.visible)return
  rig.root.scale.setScalar(size)
  Object.assign(b,{x,y,z,yaw,speed,tick:Math.floor(t*60),gait:speed>5?'canter':speed>0?'walk':'rest',
   cycle:t*(speed>5?1.91:speed>0?1.12:0),listen:Math.sin(t*1.82)*.67})
  for(const mat of mats)mat.opacity=opacity*(mirror?.68:.54)
  rig.draw(b,t,1,0,false)
  if(rider){rider(b,t,undefined,undefined,false);rider.mesh.castShadow=false}
 }
 return {hide(){reflection.visible=false},show,dispose(){
  reflection.removeFromParent()
  for(const bone of bones)bone.dispose()
  pale.dispose();mane.dispose();rider?.dispose()
 }}
}

export function haunting(scene:T.Scene,w:GhostRoad,asset:Asset){
 const twin=shade(scene,asset,true,true),mother=shade(scene,asset,true),foal=shade(scene,asset,false)
 return {draw(t:number,s:number,speed:number){
  const run=w.run
  if(run){
   twin.hide();foal.hide()
   const at=Math.min(abbey,run.ghost+4),x=line(at),yaw=Math.atan2(line(at+1)-line(at-1),2)
   const fly=Math.max(0,1-(Math.min(...rails.map(d=>Math.abs(d-at)))/4.8)**2)
   mother.show(x,floor(x,at)+.17+fly,-at,yaw,run.ticks?11:0,t,run.result?0:ease((82-Math.abs(s-at))/18))
   return
  }
  const p=pools[w.fork]
  if(p&&w.hold>12){
   const span=(w.hold-12)/60%3.85
   const opacity=ease(span/.7)*ease((3.85-span)/.42)
   twin.show(p.side*(span-1.6)*1.42,0,-p.s-13,p.side*1.57,1.42,t,opacity,1.24)
  }else twin.hide()
  if(p&&w.choice===p.side&&s>p.s+13&&s<p.s+119){
   const at=s+15,x=line(at),yaw=Math.atan2(line(at+1)-line(at-1),2)
   mother.show(x,floor(x,at)+.17,-at,yaw,Math.max(0,speed),t,ease((s-p.s-13)/12)*ease((p.s+119-s)/20)*.76)
   foal.hide();return
  }
  const a=w.age/60
  if(w.book.step<3){mother.hide();foal.hide();return}
  if(w.age<0&&w.chapel>175){
   const see=ease((w.chapel-175)/125)
   mother.show(3.1,.16,-abbey-13,-2.53,0,t,.92)
   foal.show(6,.16,-abbey-10,-1.88,0,t,see*.68,.66)
   return
  }
  const forward=ease((a-1.3)/4),leave=ease((a-10)/6)
  const y=.18+.055*Math.sin(t*2.2)
  mother.show(3.1-forward*4-12*leave,y,-abbey-13+forward*5, -2.53+.92*forward,
   a>1.3&&a<5.3||a>10?1.45:0,t,.92-leave)
  foal.show(6-forward*4-11*leave,y,-abbey-10+forward*3,-1.88,forward<1||leave>0?1.5:0,t+.27,(w.book.waited&&a>=0?.68+.32*forward:forward)*(1-leave),.66)
 },dispose(){twin.dispose();mother.dispose();foal.dispose()}}
}

export function procession(scene:T.Scene,asset:Asset){
 const p=gorges[0],riders=[shade(scene,asset,true),shade(scene,asset,false)]
 return {draw(x:number,z:number,time:number){
  for(let i=0;i<2;i++){
   const delta=(time+2)%14-i*1.45,off=22-delta*5.8
   const y=bank(p)+(Math.abs(off)<16?deck(off):0)
   const opacity=ease((23-Math.abs(off))/6)*ease((53-Math.hypot(x-p.x,z-p.z))/14)
   riders[i].show(p.x+(i?-.91:.83),y+.34,p.z+off,0,5.8,time+i*.4,opacity*.87,i?.68:1)
  }
 },dispose(){for(const r of riders)r.dispose()}}
}
