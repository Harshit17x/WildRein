import * as T from 'three'
import {courierRig} from '../jungle/nell.ts'
import {Batch} from '../view/geometry.ts'
import {glow} from '../jungle/gorge.ts'
import {ease} from '../world/surface.ts'
import type {SunRoad} from './story.ts'

export function supper(scene:T.Scene,w:SunRoad,map:T.Texture){
 const nell=courierRig(scene,map),kit=courierRig(scene,map,true)
 kit.root.scale.setScalar(1.08)
 const b=new Batch(),gold=0xfbb349,wood=0x612937
 const lights:T.Sprite[]=[]
 for(const k of [-1,1]){
  // A row of thin awnings behind the mess. The gap frames the sunset.
  for(let j=0;j<3;j++){
   const x=k*(5.8+j*7),z=-1174-j*2
   b.add(new T.ConeGeometry(5,2.9,8),j%2?0x0b6564:0xa12224,x,5,z)
   b.beam([x,0,z],[x,6.9,z],.104,wood)
   b.rock(.23,.32,.23,gold,x,6.8,z)
   for(let n=-3;n<=3;n++)b.add(new T.ConeGeometry(.48,.76,4),n%2?gold:0xa52426,x+n,3.38,z+3.62-.15*n*n,Math.PI)
   for(const sign of [-1,1]){
    b.beam([x+3*sign,-1,z+2.7],[x+3*sign,3.63,z+2.7],.113,wood)
    w.ground.block(x+3*sign,-z-2.7,.14)
   }
   w.ground.block(x,-z,.15)
  }
  for(let i=0;i<8;i++){
   const x=k*(.55+i),y=4.12+.049*i*i,z=-1169
   b.beam([x-k,y-.098*i+.049,z],[x,y,z],.022,wood)
   b.beam([x,y,z],[x,y-.44,z],.018,wood)
   b.rock(.187,.32,.19,gold,x,y-.63,z)
   lights.push(glow(scene,map,x,y-.6,z+.16,0xff8d2e,2.44))
  }
  for(let i=0;i<5;i++){
   b.rock(.185,.164,.16,i%2?0xaa2924:0xff9b2e,k*(.98+i*.104),.58+i%2*.085,-1167+Math.cos(i)*.21)
  }
 }
 for(let i=0;i<10;i++)b.box(0,.151,-1168.2+i*.26,5.6,.01,.04,i%2?gold:wood)
 b.finish(scene)
 const lamp=new Batch()
 lamp.beam([0,-.58,.07],[0,-.72,.07],.014,wood)
 lamp.rock(.103,.162,.103,gold,0,-.83,.07)
 lamp.finish(kit.arms[1])
 const spark=glow(kit.arms[1],map,0,-.83,.14,0xffb74a,1.47)
 // Four lanterns recall the hour. Each recovered letter adds three lights.
 const balloons=Array.from({length:13},(_,i)=>{
  const paper=new T.Group()
  scene.add(paper)
  const color=[0xff9539,0xffcc60,0xff613e][i%3]
  b.add(new T.CylinderGeometry(.29,.21,.71,8),color,0,0,0)
  for(const y of [-.36,.35])b.beam([0,y,0],[0,y+.04,0],y>0?.29:.23,0x913223)
  b.box(0,0,.264,.16,.16,.026,0xffed99,0,0,.785)
  b.finish(paper,false,new T.MeshBasicMaterial({vertexColors:true}))
  glow(paper,map,0,0,.32,color,2.4)
  paper.visible=false
  return paper
 })
 const north=glow(scene,map,0,6.9,-1191,0x9befff,11)
 const fire=new T.PointLight(0xffad60,9,11,1.6)
 fire.position.set(0,1.56,-1165.7);scene.add(fire)
 return (t:number,s:number)=>{
  const elapsed=w.lights/60
  north.visible=w.book.letters===7&&elapsed>11
  north.material.opacity=ease((elapsed-11)/1.4)*ease(16.8-elapsed)
  balloons.forEach((m,i)=>{
   const a=elapsed-i*.71,k=i%2?-1:1
   m.visible=w.lights>0&&i<w.lanternCount&&a>0&&a<10&&s>1060
   if(!m.visible)return
   const drift=Math.sin(i*2.1+a*.86)
   m.position.set(k*(1.59+.91*Math.sin(i*1.72)+.56*drift+.29*a),1.21+.63*a+.055*a*a+.17*drift,-1167.6-a*1.67-i*.19)
   m.scale.setScalar(ease(a/.57)*ease((10-a)/2)*ease(16.8-elapsed))
   m.rotation.z=.11*drift
  })
  fire.intensity=s>1100?11+Math.sin(t*4):0
  const age=w.supper/60,approach=ease((s-1138)/17)
  const response=w.done&&!w.replay?ease(age/2.5):0,pass=w.book.guest==='nell'
  const walk=approach,step=Math.sin(6*Math.PI*walk)
  nell.root.position.set(-4.5+walk*3.25,.036*Math.abs(step),-1169+walk*.55)
  nell.root.rotation.y=.91-.62*walk+.52*response
  nell.head.rotation.x=.06*Math.cos(t*1.86)+.28*response-.74*ease(elapsed/4)*ease(16.8-elapsed)
  nell.head.rotation.y=.13*Math.sin(t*1.61)+.42*response
  nell.coat.position.y=.012*Math.sin(t*2.3)
  nell.coat.rotation.x=response*(pass?.34:.09)
  nell.legs[0].rotation.x=.41*step;nell.legs[1].rotation.x=-.41*step
  nell.arms[0].rotation.x=-step*.31-.19-.67*response
  nell.arms[1].rotation.x=step*.31-.25-(pass?.79:1.36)*response
  kit.root.position.set(1.23,0,-1168.49)
  kit.root.rotation.y=-.48-.26*response
  kit.head.rotation.y=.17*Math.sin(1.44*t)-.49*response
  kit.head.rotation.x=.06*Math.cos(t*2.12)
  kit.arms[0].rotation.x=-.34-response*.55
  kit.arms[1].rotation.x=-.24-(pass?.19:1.14)*response+.02*Math.sin(2*t)
  spark.material.opacity=.81+.08*Math.cos(t*7)
  lights.forEach((l,i)=>l.material.opacity=.7+.17*Math.cos(t*3+i))
 }
}
