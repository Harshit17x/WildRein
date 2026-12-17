import * as T from 'three'
import {Batch,randomSource} from '../view/geometry.ts'
import {glow} from '../jungle/gorge.ts'
import {ease} from '../world/surface.ts'
import {bellX,reef} from './bay.ts'
import type {Voyage} from './voyage.ts'
import type {RideState} from '../ride/horse.ts'

const gold=0xffc158,green=0x52ffdf,slate=0x314555,limestone=0xc19b72
function ring(scene:T.Scene,x:number,y:number,z:number,r:number,c:number){
 const m=new T.Mesh(new T.RingGeometry(r-.145,r,60),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.84,depthWrite:false,side:T.DoubleSide}))
 m.rotation.x=-Math.PI/2;m.position.set(x,y,z);scene.add(m)
 return m
}
export function signals(scene:T.Scene,v:Voyage,map:T.Texture){
 const w=v.watch
 if(!w)return
 const b=new Batch(),random=randomSource(327)
 if(!w.trail){
  const flags=w.road.gates.map(({x,z,yaw},i)=>{
   const lamps=[]
   for(const side of [-1,1]){
    const u=x+Math.cos(yaw)*side*4.65,p=z+Math.sin(yaw)*side*4.65
    const y=v.ground.sampleSupport(u,p).height
    b.beam([u,y-.3,p],[u,y+3.65,p],.083,slate)
    for(let j=0;j<4;j++)b.beam([u,y+1+j*.5,p],[u,y+1.2+j*.5,p],.092,gold)
    const finish=i===w.road.gates.length-1
    b.box(u-side*.58*Math.cos(yaw),y+3.23,p-side*.58*Math.sin(yaw),1.14,.74,.06,finish?gold:side===1?0xd32d32:0xfff2da,0,-yaw)
    if(finish)for(let j=0;j<4;j++)b.box(u-side*(.15+j*.28),y+3.04+j%2*.36,p+.04,.28,.36,.05,slate)
    lamps.push(glow(scene,map,u,y+3.9,p,green,5))
   }
   return lamps
  })
  b.finish(scene,false)
  const pool=ring(scene,0,0,0,3.6,gold)
  const halo=glow(scene,map,0,0,0,gold,12)
  const ray=new T.Mesh(new T.ConeGeometry(4,1,24,1,true).translate(0,-.5,0).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:gold,transparent:true,opacity:.19,depthWrite:false,blending:T.AdditiveBlending}))
  ray.position.set(14,55.8,-654);scene.add(ray)
  return (_h:RideState,t:number)=>{
   const p=w.spot,y=v.ground.sampleSupport(p.x,p.z).height
   pool.position.set(p.x,y+.12,p.z);halo.position.set(p.x,y+.55,p.z)
   pool.scale.setScalar(1+.08*Math.sin(4*t))
   ray.lookAt(pool.position);ray.scale.z=-ray.position.distanceTo(pool.position)
   flags.forEach((pair,i)=>pair.forEach(m=>{
    m.visible=i===w.next||i===w.next-1
    m.material.opacity=i===w.next?.88:.24
   }))
  }
 }
 // The road can be read in the reflections even with the music muted.
 const sea=v.ground.sea
 for(let s=132;s<=388;s+=2){
  const x=bellX(s),a=Math.atan((bellX(s-1)-bellX(s+1))*.5)
  const y=reef(x,s)
  for(const sign of [-1,1]){
   const u=x+sign*3.65
   b.box(u,y+.015,-s,1.2,.10,1.78,0x3e9390,0,a)
   b.box(u,y+.075,-s,.21,.06,.82,0x96f2d4,0,a)
   if(s%8===0)glow(scene,map,u,y+.23,-s,green,2.4)
  }
 }
 for(let j=0;j<144;j++){
  const s=144+random()*262,sign=j%2?1:-1
  const x=bellX(s)+sign*(14+random()*26),h=1+random()*6
  b.rock(h*.8,h*1.29,h,0x414455,x,sea-1,-s,.31,random(),.17)
  for(let k=0;k<4;k++)b.rock(.34,.34,.48,k%2?0xe08755:0xd39f94,x+h*.5,sea+random(),-s+k*.35)
 }
 const stations=w.road.gates.map(({x,z},i)=>{
  const end=i===4,y=reef(x,-z),size=end?10:7.6
  for(const sign of [-1,1]){
   const u=x+sign*size
   b.beam([u,0,z],[u,y+5,z],1.3,slate,.84)
   for(const offset of [-.2,3.6,4.3,5])b.beam([u,y+offset,z],[u,y+offset+.25,z],1.14,offset===3.6?gold:limestone)
   b.rock(1.3,1.8,1.3,slate,u,y+6,z)
   glow(scene,map,u,y+5.4,z+.7,green,7)
   if(end||i%2===1){
    for(let j=0;j<10;j++){
     const a=(j+.5)*Math.PI/20
     b.box(x+sign*size*Math.cos(a),y+5+size*Math.sin(a),z,1.58,size*.153,2,j%4?slate:limestone,0,0,sign*a)
     if(j%2===0)b.beam([x+sign*size*Math.cos(a),y+5+size*Math.sin(a),z+1],[x+sign*size*Math.cos(a),y+1+random()*3,z+1],.1,0x21544c,.03)
    }
   }
  }
  const bell=new T.Group(),metal=new Batch()
  scene.add(bell);bell.position.set(x+2.9,y,z-2.6)
  metal.beam([0,.16,0],[0,.41,0],1.12,gold,.87)
  metal.beam([0,.41,0],[0,1.46,0],.88,0xab6026,.48)
  metal.beam([0,1.46,0],[0,1.62,0],.51,gold,.25)
  for(let j=0;j<2;j++)metal.add(new T.TorusGeometry(.79-j*.37,.048,5,20),gold,0,.57+j*.88,0,Math.PI/2)
  metal.add(new T.TorusGeometry(.26,.08,6,18),0x9b603a,0,1.8,0)
  metal.rock(.18,.24,.18,gold,0,.045,0)
  for(let j=0;j<=i;j++)metal.box((j-i*.5)*.21,.91,.714,.134,.134,.046,0xfff9c1,0,0,.785)
  metal.finish(bell,false)
  if(end){
   bell.visible=false
   const peg=[x+2.2,y,z-1.1]
   b.beam(peg,[peg[0],y+1.92,peg[2]],.13,0x6d4533)
   b.add(new T.TorusGeometry(.41,.056,8,24),0x129157,peg[0],y+1.28,peg[2]+.14)
   b.add(new T.TorusGeometry(.24,.046,8,24),0x21a16d,peg[0],y+.73,peg[2]+.18,1.12)
   for(const d of [-1,1]){
    b.beam([peg[0]+d*.39,y+1.18,peg[2]+.14],[peg[0]+d*.23,y+.76,peg[2]+.21],.047,0x12845c)
    b.add(new T.TorusGeometry(.085,.019,6,14),gold,peg[0]+d*.23,y+.76,peg[2]+.25)
   }
  }
  const lamp=glow(scene,map,x+2.9,y+.48,z-2.6,green,6)
  return {bell,lamp,y,ring:ring(scene,x,Math.max(y+.16,sea+.045),z,4.85,green)}
 })
 // A second shore, beyond the reach of the causeway.
 for(let i=0;i<19;i++){
  const x=74+random()*43,z=-436-random()*13
  b.rock(6,4+random()*14,8,slate,x,6,z,.17,random(),.12)
 }
 b.beam([95,1,-421],[95,8.4,-421],15,slate,9)
 b.beam([95,8.4,-421],[95,8.8,-421],9,limestone)
 for(let j=0;j<30;j++){
  const s=347+1.26*j,x=bellX(s)+(j%2?.28:-.28)
  b.add(new T.TorusGeometry(.13,.034,5,10,4.7),0x453023,x,reef(x,s)+.06,-s,1.35,0,-.76)
 }
 for(const side of [-1,1]){
  const x=95+side*7
  for(let i=0;i<14;i++){
   const u=x+random()*5-2,z=-420+random()*9-4
   b.rock(1.6,1.3,1.35,0x3b644c,u,8.7,z)
  }
  b.beam([x,8,-423],[x+side*2,15,-423],.55,0x553225,.26)
  for(let k=0;k<10;k++){
   const a=k*2.4
   b.rock(2.55,1.33,2.26,k%2?0x246656:0x467042,x+side*2+2*Math.cos(a),15+random()*2,-423+2*Math.sin(a))
  }
  glow(scene,map,x,10,-418,green,8)
 }
 for(let j=0;j<480;j++){
  const s=149+random()*211,sign=j%2?1:-1,x=bellX(s)+sign*(5.8+random()*3)
  const y=sea-.62+random()*.58
  b.rock(.46,.34,.47,0x384f5a,x,y,-s)
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3
   b.beam([x,y,-s],[x+Math.sin(a)*.34,y+.3+random()*.66,-s+Math.cos(a)*.34],.098,j%3?0x348e80:0xd55e49,.018)
  }
 }
 b.finish(scene,false)
 const motes=new T.BufferGeometry(),pos=new Float32Array(240*3)
 motes.setAttribute('position',new T.BufferAttribute(pos,3))
 const dots=new T.Points(motes,new T.PointsMaterial({size:.23,map,color:green,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 dots.frustumCulled=false;scene.add(dots)
 return (h:RideState,t:number)=>{
  stations.forEach(({bell,lamp,y,ring},i)=>{
   const reached=i<w.next,active=i===w.next
   const rise=reached?1:active?ease(1-Math.hypot(bell.position.x-h.x,bell.position.z-h.z)/26):0
   bell.position.y=y+(i===4?0:-1.85+rise*2.05)
   bell.rotation.z=reached?.13*Math.sin(t*3+i):0
   lamp.position.y=bell.position.y+1.2
   if(i===4)lamp.position.set(bell.position.x-.7,y+1.3,bell.position.z+1.8)
   lamp.material.color.set(reached?gold:green);lamp.material.opacity=active?1:.39
   ring.visible=active;ring.scale.setScalar(1-w.wait/98)
  })
  for(let i=0;i<240;i++){
   const f=(i*.371+t*.26)%1
   const s=-h.z+(i*13.71%48)-8
   pos[i*3]=bellX(s)+Math.sin(i*314.5+t)*4.1
   pos[i*3+1]=reef(bellX(s),s)+f*1.7
   pos[i*3+2]=-s
  }
  motes.attributes.position.needsUpdate=true
 }
}
