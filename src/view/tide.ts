import * as T from 'three'
import type {mount} from './horse.ts'
import {Batch} from './geometry.ts'

export function tideCoat(mare:ReturnType<typeof mount>){
 const parts:{mesh:T.SkinnedMesh,base:T.BufferGeometry,pearl:T.BufferGeometry}[]=[]
 mare.model.traverse(mesh=>{
  if(!(mesh instanceof T.SkinnedMesh))return
  const name=mesh.material.name
  if(!['Hide','Hair','Felt','Leather'].includes(name))return
  const base=mesh.geometry,pearl=new T.BufferGeometry(),p=base.attributes.position,c=base.attributes.color
  pearl.setIndex(base.index)
  for(const key of Object.keys(base.attributes))pearl.setAttribute(key,base.attributes[key])
  const col=new T.Color(),warm=new T.Color(0xfff0df)
  const tone=new T.Float32BufferAttribute(new Float32Array(c.count*3),3)
  for(let i=0;i<c.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const shine=Math.sin(54*x+5*Math.sin(14*y))+Math.cos(48*z+31*y)+Math.sin(y*55+x*6)
   const brightness=c.getX(i)*.61+c.getY(i)*.31+c.getZ(i)*.08
   if(name==='Hide')col.setHex(0xaacada).lerp(warm,Math.max(0,shine-.75)*.43).multiplyScalar(.34+brightness*1.32)
   else if(name==='Hair')col.setHex(shine>1.45?0x8fe6dd:0x173750).multiplyScalar(.71+brightness*5)
   else col.setHex(name==='Felt'?0x26818c:0x223451).multiplyScalar(.43+brightness*2.5)
   tone.setXYZ(i,col.r,col.g,col.b)
  }
  pearl.setAttribute('color',tone)
  parts.push({mesh,base,pearl})
 })
 const b=new Batch()
 for(let i=0;i<9;i++){
  const a=i*.24-.96
  b.beam([0,0,0],[Math.sin(a)*.04,Math.cos(a)*.049,0],.003,i%2?0xe4a648:0xffeccc,.009)
 }
 for(let k=0;k<6;k++)b.add(new T.IcosahedronGeometry(.01),k%2?0xf4ac43:0x6aeddf,.017*Math.sin(k*1.1),-.014*k,.009)
 const shell=b.finish(mare.motion.b.ManeB,false)
 return (on:boolean,answer:boolean)=>{
  for(const part of parts)part.mesh.geometry=on?part.pearl:part.base
  shell.visible=on
  if(on){
   shell.position.set(.058,.065,0)
   shell.rotation.set(-.86,0,0)
   shell.scale.setScalar(answer?1.4:1)
  }
 }
}
