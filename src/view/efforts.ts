import * as T from 'three'
import {Batch,meshData,randomSource} from './geometry.ts'
import {pool,overhead,terrain,clamp} from '../world/surface.ts'
import type {RideEvent,RideState} from '../ride/horse.ts'

function rainwater(scene:T.Scene,objects:Batch){
 const {x,s,width,depth}=pool
 const p:number[]=[],colors:number[]=[],indices:number[]=[]
 const rand=randomSource(467)
 const rings=[0,.53,.89,.97,1,1.06,1.14,1.26]
 const palette=[0x96caca,0x76b3c1,0x5b9eab,0x437582,0xc7dfd9,0x764a2c,0x94653e,0xc99561]
 for(let i=0;i<64;i++){
  const a=i/64*2*Math.PI,irregular=1+.038*Math.sin(a*5)+.03*Math.sin(a*9.5)
  for(let j=0;j<rings.length;j++){
   const r=irregular*rings[j]
   const px=x+Math.cos(a)*width*r,pz=-s+Math.sin(a)*depth*r
   const c=new T.Color(palette[j]).multiplyScalar(.91+.17*rand())
   if(!j&&i)continue
   p.push(px,terrain(px,pz)+(j>4?.022:.034),pz)
   colors.push(c.r,c.g,c.b)
   if(j){
    const k=i*(rings.length-1)+j,n=(i+1)%64*(rings.length-1)+j
    if(j===1)indices.push(0,n,k)
    else indices.push(k-1,n,k,n,n-1,k-1)
   }
  }
 }
 const surface=meshData(p,colors,indices,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 scene.add(surface)
 for(let i=0;i<34;i++){
  const angle=rand()*6.28,r=.98+rand()*.27
  const px=x+width*r*Math.sin(angle),pz=-s+depth*r*Math.cos(angle)
  objects.add(new T.DodecahedronGeometry(.035+rand()*.079).scale(1.4,.63,1),i%3?0x66432e:0x9e876b,px,terrain(px,pz)+.026,pz,0,angle)
 }
 const ripples=new Batch()
 for(let i=0;i<35;i++){
  const a=rand()*6.28,r=rand()**.5
  const px=x+width*.87*r*Math.sin(a),pz=-s+depth*.87*r*Math.cos(a)
  ripples.box(px,terrain(px,pz)+.047,pz,.08+rand()*.46,.006,.014+rand()*.016,0xfff8d3,0,rand()*.09)
 }
 const shine=ripples.finish(scene,false,new T.MeshBasicMaterial({vertexColors:true}))
 return (time:number)=>{shine.position.x=Math.sin(time*1.9)*.06}
}

function bough(scene:T.Scene,objects:Batch){
 const {x,s,width}=overhead[0],z=-s,y=terrain(x,z)
 const rand=randomSource(719)
 const trunk=0x593820,leaf=[0x536720,0x73862c,0x34461e,0x889d36,0x9da942]
 objects.beam([x-5.95,y-.25,z],[x-6.32,y+5.3,z],.63,trunk,.38)
 objects.beam([x-6.3,y+4.7,z],[x-4.85,y+8.4,z+.13],.47,trunk,.22)
 objects.beam([x-6.28,y+4.2,z],[x-2.8,y+3.72,z],.37,trunk,.245)
 objects.beam([x-2.9,y+3.72,z],[x+.75,y+3.62,z-.03],.25,trunk,.17)
 objects.beam([x+.63,y+3.62,z],[x+4.3,y+4.31,z+.09],.18,trunk,.044)
 const fringe=new Batch()
 for(let i=0;i<31;i++){
  const dx=-width+2*width*i/30
  const top=3.85+Math.max(0,dx)*.12,bottom=2.20+rand()*.24
  fringe.beam([dx,top,0],[dx+.16,bottom+.09,.11],.023,0x6f6921,.012)
  for(let j=0;j<9;j++){
   const t=j/8
   fringe.add(new T.OctahedronGeometry(.17).scale(.64,1.35,.32),leaf[(j+i)%5],
      dx+.16*t+(j%2?.1:-.1),top+(bottom-top)*t,.11*t+rand()*.16,rand()*.9,rand(),j%2?.83:-.83)
  }
 }
 const leaves=fringe.finish(scene)
 leaves.position.set(x,y,z)
 return (time:number,lift:number)=>{
  // Keep the branch attached. Only bend its hanging tips.
  const scale=1-lift*.28
  leaves.scale.y=scale
  leaves.position.y=y+3.85*(1-scale)
  leaves.rotation.z=.017*Math.sin(time*2)
  leaves.position.x=x+3.85*Math.sin(leaves.rotation.z)
 }
}

function dryingLine(scene:T.Scene,objects:Batch){
 const {x,s,width}=overhead[1],z=-s,y=terrain(x,z)
 for(const side of [-1,1]){
  const dx=x+side*5.95
  objects.beam([dx,y-.27,z],[dx,y+4.85,z],.15,0x653920,.10)
  objects.beam([dx,y+4.37,z],[dx,y+4.55,z],.13,0xd99d38)
  objects.beam([dx,y+4.26,z],[x,y+3.8,z],.026,0x592e1a)
  objects.add(new T.SphereGeometry(.14,7,5),0xd79b3b,dx,y+4.84,z)
 }
 const p:number[]=[],colors:number[]=[],indices:number[]=[]
 const heights=[0,.055,.105,.65,.73,.79,.87,.92,1]
 for(let i=0;i<7;i++){
  const start=-width+2*width*i/7,w=width*2/7-.04
  for(let k=0;k<=8;k++){
   const dx=start+k*w/8,top=3.8+Math.abs(dx)*.077
   const hem=2.105+Math.abs(k-4)*.054+.043*Math.cos(i*4)
   for(let j=0;j<heights.length;j++){
    const t=heights[j],a=p.length/3
    p.push(dx,top+(hem-top)*t,Math.sin(k*1.59)*.05+t*.063)
    const band=(j===1||j===2||j===6||j===7)
    const col=new T.Color(band?0xf2b455:i%2?0xffebc0:0xad2816).multiplyScalar(.88+Math.cos(k*1.59)*.12)
    colors.push(col.r,col.g,col.b)
    if(k&&j)indices.push(a-10,a-9,a,a-10,a,a-1)
   }
  }
 }
 const fabric=meshData(p,colors,indices,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 fabric.castShadow=true
 fabric.position.set(x,y,z);scene.add(fabric)
 const attr=fabric.geometry.attributes.position as T.BufferAttribute
 attr.setUsage(T.DynamicDrawUsage)
 return (time:number,lift:number)=>{
  // Only update this small cloth batch within sight of the approach.
  for(let i=0;i<attr.count;i+=heights.length){
   const wave=Math.sin(time*3.7+p[i*3]*1.5)*.15+.23
   for(let k=0;k<heights.length;k++){
    const t=heights[k]
    attr.setY(i+k,p[(i+k)*3+1]+t*t*lift*.86)
    attr.setZ(i+k,p[(i+k)*3+2]+t*t*(wave+lift*.43))
   }
  }
  attr.needsUpdate=true
  fabric.geometry.computeVertexNormals()
 }
}

export function obstacles(scene:T.Scene){
 const objects=new Batch(),poolTick=rainwater(scene,objects),oak=bough(scene,objects),canvas=dryingLine(scene,objects)
 objects.finish(scene)
 const bits=new T.InstancedMesh(new T.OctahedronGeometry(.047),new T.MeshBasicMaterial(),30)
 bits.frustumCulled=false;bits.visible=false;scene.add(bits)
 const scratch=new T.Object3D(),tint=new T.Color()
 let start=-1,water=false,x=0,y=0,z=0,yaw=0
 function burst(e:RideEvent,h:RideState){
  if(e.type!=='brush'&&e.type!=='splash')return
  start=h.tick;water=e.type==='splash';x=h.x;y=h.y;z=h.z;yaw=h.yaw
  for(let j=0;j<bits.count;j++){
   const c=water?[0x7dcce5,0xc2edff,0xfcffff]:e.foot==='oak'?[0x567524,0x8ba32b,0xcfbe53]:[0xffda8f,0xd26232,0xfff4d2]
   bits.setColorAt(j,tint.setHex(c[j%3]))
  }
  bits.instanceColor!.needsUpdate=true
 }
 function update(h:RideState,time:number){
  if(Math.abs(h.z+pool.s)<75)poolTick(time)
  for(const o of overhead){
   const d=Math.abs(h.z+o.s)
   if(d>95)continue
   const dy=Math.max(0,h.y-terrain(h.x,h.z))
   const lift=clamp(1-d/2.5,0,1)*(.54*(1-h.duck)+dy)
   if(o.id==='oak')oak(time,lift)
   else canvas(time,lift)
  }
  const age=(h.tick-start)/60
  bits.visible=start>=0&&age>=0&&age<.59
  if(!bits.visible){start=-1;return}
  for(let i=0;i<bits.count;i++){
   const side=(i%2?1:-1)*(.38+age*(1+i%7*.29)),fwd=1.15+i%6*.33+age*(i%5)
   const dy=water?.15+age*(2.7+i%6*.56)-7*age*age:2.35+Math.cos(i*31)*.47-2.8*age*age
   scratch.position.set(x+Math.sin(yaw)*fwd+Math.cos(yaw)*side,y+dy,z-Math.cos(yaw)*fwd+Math.sin(yaw)*side)
   scratch.rotation.set(i+age*9,i*4+age*7,side)
   scratch.scale.set(.7,water?1.48:1.9,.44).multiplyScalar(1-age/.59)
   scratch.updateMatrix();bits.setMatrixAt(i,scratch.matrix)
  }
  bits.instanceMatrix.needsUpdate=true
 }
 return {burst,update,reset(){start=-1}}
}
