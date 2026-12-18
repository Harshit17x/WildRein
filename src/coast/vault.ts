import * as T from 'three'
import {Batch} from '../view/geometry.ts'
import {glow} from '../jungle/gorge.ts'
import {bed} from './bay.ts'
import type {Voyage} from './voyage.ts'

export function fort(scene:T.Scene,map:T.Texture,v:Voyage){
 if(v.watch||v.save.p.sun?.step!==5)return
 const y=bed(14,54),b=new Batch(),stone=0xb08865,trim=0x194357,gold=0xfac258
 for(const x of [9,19]){
  b.box(x,y+3,-55,4.8,8,5,stone)
  b.box(x,y+6.6,-55,5.1,.42,5.36,trim)
  b.box(x,y+3.9,-52.46,.7,2.27,.18,trim)
  for(let j=-1;j<=1;j++)b.box(x+1.84*j,y+7.42,-53,1.16,1.08,1.27,stone)
  v.ground.wall(x,55,5,5)
 }
 b.box(14,y+5.87,-55,6,2,5,stone)
 b.box(14,y+2.56,-57,5.1,5.2,1,trim)
 v.ground.wall(14,57,5.1,1)
 b.add(new T.CylinderGeometry(1.38,1.38,.27,36),trim,14,y+5.75,-52.34,1.57)
 b.add(new T.TorusGeometry(1.32,.09,6,34),gold,14,y+5.75,-52.12)
 for(const k of [-1,0,1])b.box(14+Math.sin(.8*k),y+5.75+Math.cos(.8*k),-52.11,.29,.29,.12,gold,0,0,.785)
 b.beam([14,y+5.75,-52.04],[14.74,y+6.43,-52.04],.072,gold)
 b.box(14,y+.6,-54,3,1.22,1.45,0x783c24)
 v.ground.wall(14,54,3,1.45)
 for(const k of [-1,1])b.box(14+k,y+.58,-53.25,.22,1.16,.09,gold)
 for(const side of [-1,1]){
  const x=14+side*3.52
  b.box(x,y+3.74,-52.4,1.13,4.05,.16,trim)
  for(let j=0;j<4;j++)b.box(x,y+2.63+j*.76,-52.26,.38,.38,.15,gold,0,0,.785)
  b.beam([x,y+.18,-50],[x,y+2.05,-50],.156,stone)
  b.rock(.29,.51,.29,gold,x,y+2.09,-50)
  glow(scene,map,x,y+2.1,-49.76,0xffac46,4)
  v.ground.wall(x,50,.34,.34)
 }
 b.box(14,y+.05,-49,4,.09,8,0x9d4231)
 for(const sign of [-1,1])b.box(14+sign*1.82,y+.11,-49,.14,.04,8,gold)
 b.finish(scene)
 const lid=new T.Group();scene.add(lid);lid.position.set(14,y+1.17,-54.72)
 b.box(0,.16,.7,3.2,.32,1.52,trim)
 b.box(0,.07,1.5,.37,.37,.09,gold,0,0,.785)
 b.finish(lid)
 const aura=glow(scene,map,14,y+1.37,-53.5,0xffcf58,5)
 return (t:number)=>{
  const open=v.save.p.sun?.vault
  lid.rotation.x+=((open?-1.17:0)-lid.rotation.x)*.11
  aura.material.opacity=(open?.88:.29)+.1*Math.sin(t*3)
 }
}
