import * as T from 'three'
import {Batch} from './geometry.ts'
import type {RideState} from '../ride/horse.ts'

function glove(side:number,style=0){
 const b=new Batch(),grip=new T.Group()
 const sleeve=[0x263f3d,0x8e4930,0x263265][style],hide=[0x613923,0x754426,0x402838][style]
 b.beam([side*.255,-.236,.423],[side*.043,-.049,.062],.098,sleeve,.064)
 for(let i=0;i<3;i++)b.beam([side*(.089+.012*i),-.093-.012*i,.134+.021*i],
    [side*(.069+.012*i),-.066-.012*i,.108+.021*i],.076,i%2?[0x486059,0xd8994e,0xf8dcaa][style]:sleeve,.065)
 b.beam([side*.058,-.062,.086],[side*.024,-.03,.019],.071,hide,.063)
 b.beam([side*.05,-.057,.077],[side*.042,-.048,.062],.073,0x371c14,.07)
 b.beam([side*.043,-.05,.063],[side*.04,-.047,.06],.072,0xca9056)
 b.add(new T.SphereGeometry(.063,14,9).scale(.9,1.08,1.36),hide,0,0,0)
 for(let i=0;i<4;i++){
  b.add(new T.SphereGeometry(.018,10,7).scale(1.75,1,1.53),0x704329,-side*.021,.034-i*.023,-.048)
  b.beam([side*.02,.051-i*.026,-.04],[side*.042,.036-i*.019,.008],.0025,0xab7546)
 }
 b.add(new T.SphereGeometry(.023,11,7).scale(1,1,1.95),0x804928,-side*.035,.043,-.011,.22)
 b.finish(grip)
 return grip
}
export function reins(root:T.Group,b:Record<string,T.Bone>){
 const end=new T.Vector3(),hand=new T.Vector3(),inv=new T.Matrix4()
 const leather=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.57})
 const links=[-1,1].map(side=>{
  const name=side<0?'L':'R',grip=glove(side)
  const g=new T.PlaneGeometry(1,1,3,18)
  const c=[]
  for(let i=0;i<19;i++)for(const color of [0x331810,0xb1804e,0x4d2719,0x2b1610])c.push(...new T.Color(color).toArray())
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  const ribbon=new T.Mesh(g,leather)
  ribbon.castShadow=true;ribbon.frustumCulled=false
  root.add(grip,ribbon)
  return {grip,ribbon,g,side,bit:b['Bit'+name],socket:b['Hand'+name],attribute:g.getAttribute('position') as T.BufferAttribute}
 })
 function pose(h:RideState,time:number,motion:number,low:number){
  if(!links[0].grip.visible)return
  inv.copy(root.matrixWorld).invert()
  for(const {side,grip,bit,socket,g,attribute} of links){
   const tug=Math.max(0,h.turn*side),speed=Math.min(1,Math.abs(h.speed)/12)
   const wave=motion*(.014*speed*Math.sin(h.cycle*Math.PI*2+.45*side)+.004*Math.sin(time*2+side))
   const tuck=h.duck*h.duck*(3-2*h.duck)
   hand.setFromMatrixPosition(socket.matrixWorld).applyMatrix4(inv)
   grip.position.set(side*(.281+.044*tug),1.788+wave+.026*tug-.15*low-.292*tuck+.24*(hand.y-1.762),-.81+.064*tug-.126*tuck+.062*h.braking)
   grip.rotation.set(wave*1.4,side*(.08+.065*tug),side*.105)
   hand.copy(grip.position)
   end.setFromMatrixPosition(bit.matrixWorld).applyMatrix4(inv)
   const slack=.004+.025*(1-speed)-.032*tug+.013*Math.sin(time*6)*motion*speed
   for(let i=0;i<=18;i++){
    const t=i/18,q=4*t*(1-t)
    const x=hand.x+(end.x-hand.x)*t+side*.107*q
    const y=hand.y+(end.y-hand.y)*t-slack*q
    const z=hand.z+(end.z-hand.z)*t
    for(let j=0;j<4;j++){
     const width=[-.013,-.010,-.008,.013][j]
     attribute.setXYZ(i*4+j,x+width*side*.5,y+width,z)
    }
   }
   attribute.needsUpdate=true;g.computeVertexNormals()
  }
 }
 let style=0
 function dress(outfit:number,trim:number){
  for(const link of links){
   if(outfit!==style){
    const mesh=link.grip.children[0] as T.Mesh
    mesh.geometry.dispose()
    const next=glove(link.side,outfit).children[0] as T.Mesh
    mesh.geometry=next.geometry
    ;(next.material as T.Material).dispose()
   }
   const a=link.g.attributes.color,col=new T.Color(trim)
   for(let i=1;i<a.count;i+=4)a.setXYZ(i,col.r,col.g,col.b)
   a.needsUpdate=true
  }
  style=outfit
 }
 return {links,pose,dress}
}
