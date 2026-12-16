import * as T from 'three'
import {mount} from './horse.ts'
import {silks} from './silks.ts'
import {horse} from '../ride/horse.ts'
import {gaitFor} from '../ride/stride.ts'
import {readTrace} from '../race/trace.ts'
import {point,finish} from '../race/course.ts'
import type {Sprint} from '../race/race.ts'
import {ease} from '../world/surface.ts'

// A visual reference only. No entrant, collision, shadow, sounds or dust.
export function paceHorse(parent:T.Group,asset:Parameters<typeof mount>[1],geometry:T.BufferGeometry){
 const m=mount(parent,asset,false),pieces:T.SkinnedMesh[]=[]
 m.root.name='Personal best'
 m.model.traverse(o=>{if(o instanceof T.SkinnedMesh)pieces.push(o)})
 const body=pieces[0]
 for(const part of pieces.slice(1))part.removeFromParent()
 body.geometry=geometry
 const silk=silks(m.root,m.motion.b,0,true)
 silk.mesh.name='Pace rider';silk.mesh.visible=true
 const shade=new T.MeshLambertMaterial()
 body.material=shade;body.castShadow=body.receiveShadow=false
 for(const mat of [shade,silk.mesh.material]){
  mat.transparent=true;mat.depthWrite=false;mat.side=T.FrontSide
  mat.color.setHex(0x79e2dd);mat.emissive.setHex(0x227678);mat.vertexColors=false
 }
 const h=horse()
 h.racing=true
 let sample:ReturnType<typeof readTrace>
 function load(trace:string){
  sample=readTrace(trace);m.root.visible=false
 }
 function draw(r:Sprint,alpha:number,safe:boolean){
  m.root.visible=false
  if(!sample||r.tick<1)return
  const tick=r.tick-1+alpha
  const f=sample(tick)
  if(!f||f.s>finish)return
  const gap=f.s-r.player.s
  r.paceGap=gap
  // Fade out before entering the camera or covering the player, including in chase.
  const range=safe?28:66
  if(gap<2||gap>range)return
  const p=point(f.s,f.d)
  h.x=p.x;h.z=p.z;h.yaw=p.yaw+f.turn
  h.y=p.y+(f.air?Math.max(0,(4.5**2-f.vy**2)/22):0)
  h.speed=f.speed;h.gait=gaitFor(h.speed,h.gait);h.cycle=f.cycle
  h.grounded=!f.air;h.vy=f.air?f.vy:0;h.duck=f.duck
  m.root.visible=true
  shade.opacity=silk.mesh.material.opacity=.34*ease((gap-2)/4)*ease((range-gap)/10)
  m.draw(h,tick/60,1,0,false)
  silk(h,tick/60,undefined,undefined,true)
 }
 return {draw,load}
}
