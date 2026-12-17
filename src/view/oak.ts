import * as T from 'three'
import {Batch} from './geometry.ts'
import {post} from '../discovery/oak.ts'
import {B,halfDeck,deckW,terrain} from '../world/surface.ts'

// Beyond the western riding boundary. The coastal lens and this tower share a double flash.
export function signalHouse(scene:T.Scene){
 const b=new Batch(),x=-86,z=-158,y=terrain(x,z)
 b.beam([x,y-12,z],[x,y+24,z],6.5,0xb49272,3.7)
 for(const h of [12,19,24])b.beam([x,y+h,z],[x,y+h+1,z],5.16,0x493832)
 for(const d of [-1,1])for(const k of [-1,1])b.beam([x+d*2.6,y+24,z+k*2.6],[x+d*2.6,y+30,z+k*2.6],.32,0x39201a)
 b.beam([x,y+30,z],[x,y+35,z],6.4,0x813125,.5)
 b.finish(scene,false)
 const light=new T.Mesh(new T.CylinderGeometry(2.9,2.9,4,12),new T.MeshBasicMaterial({color:0xffec91}))
 light.position.set(x,y+27.3,z)
 scene.add(light)
 return (t:number,quiet:boolean)=>{
  const pulse=t%5
  light.material.color.set(quiet||pulse<.65||pulse>1&&pulse<1.6?0xfff4aa:0x925326)
 }
}

export function oakLights(scene:T.Scene){
 const root=new T.Group(),b=new Batch()
 scene.add(root)
 const y=terrain(post.x,post.z)
 const peg=new T.Group()
 peg.position.set(post.x,y,post.z)
 root.add(peg)
 const brass=0xfbb344,green=0x09966a
 b.box(0,1.37,0,.122,.72,.137,0x6c3821)
 b.box(0,1.74,0,.19,.068,.19,brass)
 for(const h of [.82,.87,1.39,1.5])b.box(0,h,0,.208,.036,.202,h<1?brass:green)
 b.box(-.09,1.24,.098,.29,.28,.035,0x432618,0,-.65)
 for(let i=0;i<3;i++)b.box(-.09,1.17+i*.06,.126,.19-i*.041,.021,.019,brass,0,-.65)
 b.finish(peg,false)
 const tails=[0,1].map(i=>{
  const ribbon=new T.Group()
  ribbon.position.set(-.05,1.5,.104+i*.047)
  peg.add(ribbon)
  b.box(-.36,0,0,.72,.135,.013,green)
  for(const side of [-1,1])b.box(-.36,.052*side,.008,.715,.011,.008,0xffdc85)
  b.box(-.61,0,.013,.056,.056,.007,0xffcf6f,0,0,.785)
  b.finish(ribbon,false)
  return ribbon
 })
 const dots=new T.BufferGeometry()
 dots.setAttribute('position',new T.Float32BufferAttribute([0,0,0],3))
 const glow=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(1800./-p.z,1.,225.);gl_Position=projectionMatrix*p;}',
  fragmentShader:'void main(){float d=distance(gl_PointCoord,vec2(.5));gl_FragColor=vec4(1.,.51,.09,pow(max(0.,1.-2.*d),3.));}'
 })
 const lights=[-1,0,1].map((k,i)=>{
  const x=(i===1?1:-1)*deckW,z=-B-k*halfDeck*.8
  const light=new T.Group()
  light.position.set(x,2.05,z)
  root.add(light)
  b.box(x,1.74,z,.14,.38,.14,0x483124)
  b.box(x,1.85,z,.43,.078,.43,brass)
  for(const a of [-1,1])for(const c of [-1,1])b.box(x+.145*a,2.05,z+.145*c,.035,.4,.035,0x39251b)
  b.add(new T.ConeGeometry(.35,.23,4),0x43251a,x,2.34,z,0,.785)
  b.box(x,2.05,z,.26,.36,.26,0x754427)
  const ember=new T.Mesh(new T.BoxGeometry(.275,.37,.275),new T.MeshBasicMaterial({color:0xffef9b}))
  const halo=new T.Points(dots,glow)
  halo.position.z=.22
  light.add(ember,halo)
  return light
 })
 b.finish(root,false)
 return {root,draw(time:number,lit:boolean,age:number,quiet:boolean){
  tails.forEach((r,i)=>{
   r.rotation.z=.34+i*.72+(quiet?0:.12*Math.sin(time*3+i))
   r.rotation.y=.15+i*.41+(quiet?0:.21*Math.sin(time*2.1+i))
  })
  lights.forEach((l,i)=>l.visible=lit&&age>=[0,.59,1.36][i])
 }}
}
