import * as T from 'three'
import {Batch} from '../view/geometry.ts'
import {land,paths,distance} from './land.ts'
import type {Site} from './expedition.ts'
import {glow} from './gorge.ts'

// Cats carved around the upstream shrines. The eyes catch light from the braziers.
export function guardian(root:T.Group,b:Batch,map:T.Texture,x:number,y:number,z:number,s:number){
 const eyes:T.Sprite[]=[]
 const stone=0x53584a,lip=0x817452,gold=0xdfac55
 const block=(u:number,v:number,d:number,w:number,h:number,l:number,color:number,roll=0)=>
  b.box(x+u*s,y+v*s,z+d*s,w*s,h*s,l*s,color,0,0,roll)
 block(0,.22,0,3.25,1.4,3.5,stone)
 block(0,1,0,3.5,.34,3.7,lip)
 block(0,2.32,0,2.64,2.42,2.5,stone)
 block(0,1.42,1.34,1.85,.46,.71,lip)
 block(0,1.84,1.51,1.26,.38,.65,0x1a2421)
 block(0,2.38,1.88,.8,.43,.46,0x353529)
 block(0,3.54,0,2.88,.33,2.8,lip)
 block(0,3.26,1.39,.56,.56,.14,gold,.785)
 for(const sign of [-1,1]){
  block(sign*1.09,3.87,.38,.83,.87,.83,stone,sign*.38)
  block(sign*.57,2.13,1.46,1.03,.6,.91,lip)
  block(sign*.69,1.88,1.77,.25,.68,.24,0xe0ca96,sign*.12)
  block(sign*.74,2.76,1.28,.97,.53,.21,0x19271f)
  block(sign*.74,2.71,1.44,.51,.17,.12,gold)
  block(sign*.77,3.04,1.4,1.22,.24,.55,lip,sign*.29)
  eyes.push(glow(root,map,x+sign*.72*s,y+2.71*s,z+1.6*s,0xffb742,1.32*s))
  for(let k=0;k<4;k++){
   const u=sign*(1.25-k*.59)
   b.rock(.56*s,.26*s,.66*s,k%2?0x35592f:0x526431,x+u*s,y+3.76*s,z+.85*s)
   const len=(.44+.35*Math.sin(k*4))*s
   b.beam([x+u*s,y+3.8*s,z+1.41*s],[x+u*s+.23,y+3.5*s-len,z+1.46*s],.05*s,0x334b29,.016*s)
  }
 }
 return eyes
}

// A cloud travels from a bend in the clay path into an unmarked clearing.
// Its flight is a visual clue only. The journal still needs a close approach.
export function moths(parent:T.Group,site:Site,map:T.Texture,blue:boolean){
 let near=paths[0][0]
 for(const line of paths)for(const p of line)if(distance(site,p)<distance(site,near))near=p
 const swarm=new T.Group();parent.add(swarm)
 const wings=new T.BufferGeometry()
 const vertices=new T.Float32BufferAttribute(new Float32Array(12),3)
 wings.setAttribute('position',vertices);wings.setIndex([0,1,2,0,2,3])
 const color=blue?0x7efaff:0xffb052
 const silk=new T.MeshBasicMaterial({color,side:T.DoubleSide})
 const dots=Array.from({length:20},(_,i)=>{
  const m=new T.Mesh(wings,silk)
  m.frustumCulled=false
  swarm.add(m)
  const halo=glow(m,map,0,0,0,color,1.6);halo.material.opacity=.54
  m.rotation.y=i*2.41
  return m
 })
 return (time:number)=>{
  const beat=Math.cos(time*18)*.16
  vertices.setXYZ(0,0,0,-.14);vertices.setXYZ(1,.17,beat,-.14)
  vertices.setXYZ(2,0,0,.11);vertices.setXYZ(3,-.17,beat,-.14)
  vertices.needsUpdate=true
  dots.forEach((m,i)=>{
   const v=(time*.064+i/20)%1
   const x=(near.x-site.x)*(1-v)+1.66*Math.sin(i*36+time)
   const z=(near.z-site.z)*(1-v)+1.32*Math.cos(i*3+time)
   m.position.set(x,land(site.x+x,site.z+z)+1.61+.61*Math.sin(i+2*time),z)
   m.scale.setScalar(Math.min(1,v*15,(1-v)*15))
  })
 }
}
