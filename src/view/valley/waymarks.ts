import {pack,unpack} from '../generation/buffers.ts'
import * as T from 'three'
import {Batch,randomSource} from '../geometry.ts'
import {trailX,terrain,loop,roadDistance,M,orchardFence} from '../../world/surface.ts'
import {homeWidth} from '../../ride/trail.ts'

const wood=0x613721,green=0x104036,cream=0xfff1c1,gold=0xffbc42
export function waymarks(b:Batch){
 const rand=randomSource(662),apple=new T.BufferGeometry().copy(new T.IcosahedronGeometry(.14))
 const points=loop.points
 function local(x:number,s:number,a:number){
  const c=Math.cos(a),v=Math.sin(a),y=terrain(x,-s)
  return (u:number,h:number,d=0)=>[x+u*c-v*d,y+h,-s+u*v+c*d] as const
 }
 function chevron(x:number,s:number,a:number,dir:number){
  const p=local(x,s,a)
  b.box(...p(0,1),.19,2.6,.18,wood,0,-a)
  b.box(...p(0,1.95),1.94,1.29,.17,wood,0,-a)
  b.box(...p(0,1.95,.092),1.83,1.18,.04,gold,0,-a)
  b.box(...p(0,1.95,.12),1.72,1.07,.04,green,0,-a)
  for(const u of [-.35,.35])for(const k of [-1,1])
   b.box(...p(u,1.95+k*.19,.166),.68,.19,.052,cream,0,-a,-k*dir*.72)
 }
 // The face is on the approach side only. No opposing arrows at a jump.
 chevron(trailX(202)-6,202,.28,1)
 chevron(trailX(231)+5.7,231,Math.PI+.46,-1)
 chevron(trailX(299)+5.8,299,.08,-1)
 chevron(51.8,263,2.45,1)
 let prev:number[]|undefined
 let last=-4
 for(const {i,x,s,a,side} of orchardFence){
  if(i!==last+4)prev=undefined
  last=i
  const y=terrain(x,-s)
  if([12,28,44,60,76,100,132,152,168].includes(i))chevron(x,s,a+side*.45,-side)
  b.box(x,y+.52,-s,.18,1.56,.18,wood,0,-a)
  b.box(x,y+1.23,-s,.2,.18,.2,gold,0,-a)
  if(prev&&i!==124)for(const h of [.49,.99])b.beam([prev[0],prev[1]+h,prev[2]],[x,y+h,-s],.083,0x99592e)
  prev=[x,y,-s]
 }
 // One atlas contains the two timber gate inscriptions and the mill marker.
 const labels:string[]=[]
 const glyphs=new Batch(),positions:number[]=[],uv:number[]=[],indices:number[]=[]
 function gate(x:number,s:number,a:number,width:number,name:string,row:number){
  const p=local(x,s,a)
  const top=5.55
  for(const k of [-1,1]){
   const u=k*width
   b.box(...p(u,2.45),.32,7.8,.32,wood,0,-a)
   for(const h of [1.05,4.4,5.99])b.box(...p(u,h),.44,.21,.44,gold,0,-a)
   b.beam([...p(u,3.56)],[...p(u-k*1.54,5.23)],.133,wood)
   b.add(new T.SphereGeometry(.22,8,6),gold,...p(u,6.48))
   for(let i=0;i<5;i++)b.box(...p(u,2.1+i*.4),.34,.4,.34,i%2?green:cream,0,-a)
  }
  b.box(...p(0,top),width*2+.9,1.04,.32,wood,0,-a)
  for(const k of [-1,1]){
   b.box(...p(k*width,.33),.58,.91,.61,0x90795c,0,-a)
   b.box(...p(k*width,.81),.61,.13,.66,0xc8aa7c,0,-a)
   for(const h of [3.56,4.4,5.99])glyphs.add(new T.IcosahedronGeometry(.059),0x513623,...p(k*width,h,.224))
  }
  b.box(...p(0,top+.57),width*2+1.3,.15,.52,0x8f462b,0,-a)
  if(row===0)for(const k of [-1,1])for(let i=0;i<3;i++)for(let j=0;j<2;j++)
   glyphs.box(...p(k*(width-.24+i*.33),top-.24+.48*j,.183),.33,.48,.04,(i+j)%2?cream:green,0,-a)
  const w=width*.84
  labels[row]=name
  const j=positions.length/3
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   positions.push(...p((2*u-1)*w,top+(v-.5)*.99,.18))
   uv.push(u,1-(row+.995-v*.99)/3)
  }
  indices.push(j,j+1,j+2,j,j+2,j+3)
  b.box(...p(0,5.016),width*1.9,.062,.085,0x593725,0,-a)
  for(let i=0;i<15;i++){
   const u=(i-7)*width/8
   glyphs.box(...p(u,4.84),width/15,.36,.065,i%2?gold:green,0,-a,Math.PI/4)
  }
 }
 // The approach ends in a paddock behind the finish instead of a false road.
 for(let j=-4;j<=4;j++){
  const x=j*2,y=terrain(x,14)
  b.box(x,y+.62,14,.21,1.65,.21,wood)
  b.box(x,y+1.41,14,.25,.15,.25,gold)
  if(j===4)continue
  for(const v of [.46,1.12])b.beam([x,y+v,14],[x+2,terrain(x+2,14)+v,14],.09,wood)
  if(j===-2||j===0||j===2)for(const k of [-1,1])
   b.beam([x,y+.79+k*.35,14],[x+2,terrain(x+2,14)+.79-k*.35,14],.066,0xb47c46)
 }
 gate(0,0,Math.PI,homeWidth+.17,'STABLE RISE',0)
 gate(trailX(M),M,0,5.45,'RED SAIL MILL',1)
 const orchard=points[96]
 gate(orchard.x,orchard.s,Math.atan2(points[97].x-orchard.x,points[97].s-orchard.s),5.28,'HOMEWARD',2)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices)
 for(let j=0;j<24;j++)for(let k=0;k<2;k++){
  const x=homeWidth*((j+.5)/12-1),z=.2-k*.4
  glyphs.box(x,terrain(x,z)+.024,z,homeWidth/12,.035,.4,(j+k)%2?cream:green)
 }
 // Orchard rows frame the ridge. Keep branches and the road shoulder separate.
 for(const [x,s] of [[20,325],[31,324],[41,322],[17,312],[26,304],[37,300],[42,309],[-4,316],[-2,301],[5,288],[16,282]]){
  if(roadDistance(x,s)<8)continue
  const y=terrain(x,-s)
  b.beam([x,y-.6,-s],[x+.25,y+3,-s],.36,wood,.19)
  for(let i=0;i<5;i++){
   const a=i*2.4,xx=x+1.6*Math.cos(a),zz=-s+1.6*Math.sin(a),h=y+3.5+rand()*1.55
   b.beam([x,y+1.95,-s],[xx,h,zz],.14,wood,.07)
   b.rock(2.2,1.8,2.1,[0x91ac37,0x618731,0x54752e,0x728e28,0x97ae42][i],xx,h,zz,a,.43)
   for(let k=0;k<7;k++){
    const v=rand()*6.28
    b.add(apple.clone(),k%2?0xff9335:0xdb3a1f,xx+1.73*Math.sin(v),h-.9-rand()*.32,zz+1.73*Math.cos(v))
   }
  }
 }
 return {labels,sign:pack(geo),glyphs:pack(glyphs.bake())}
}

export function signs(scene:T.Scene,data:ReturnType<typeof waymarks>){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=384
 const ctx=canvas.getContext('2d')!
 data.labels.forEach((name,row)=>{
  ctx.fillStyle='#123f35';ctx.fillRect(0,row*128,1024,128)
  ctx.fillStyle='#ffd68a';ctx.fillRect(0,row*128+4,1024,6);ctx.fillRect(0,row*128+118,1024,6)
  ctx.fillStyle='#fff4cb';ctx.font='bold 87px Georgia';ctx.textAlign='center'
  ctx.fillText(name,512,row*128+93,942)
 })
 const ink=new T.CanvasTexture(canvas);ink.colorSpace=T.SRGBColorSpace;ink.anisotropy=4
 scene.add(new T.Mesh(unpack(data.sign),new T.MeshBasicMaterial({map:ink})))
 scene.add(new T.Mesh(unpack(data.glyphs),new T.MeshLambertMaterial({vertexColors:true})))
}
