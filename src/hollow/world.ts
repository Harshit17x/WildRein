import * as T from 'three'
import {glow,glowMap} from '../jungle/gorge.ts'
import {randomSource} from '../view/geometry.ts'
import type {mount} from '../view/horse.ts'
import type {RideState} from '../ride/horse.ts'
import {floor} from './road.ts'
import {haunting} from './shade.ts'
import {landmarks} from './stones.ts'
import {woodland} from './wood.ts'
import type {GhostRoad} from './story.ts'

function night(scene:T.Scene,map:T.Texture){
 const r=randomSource(93)
 const sky=new T.Group();scene.add(sky)
 const moon=new T.Mesh(new T.CircleGeometry(18,48),new T.MeshBasicMaterial({color:0xffedbd,fog:false}))
 moon.position.set(26,86,-310);sky.add(moon)
 const halo=glow(sky,map,24,79,-285,0xffdf9f,160);halo.material.fog=false
 const stars=[]
 for(let i=0;i<2100;i++)stars.push(r()*800-400,r()*320+41,r()*800-400)
 const star=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),new T.PointsMaterial({size:1.4,sizeAttenuation:false,color:0xe5faff,fog:false}))
 sky.add(star)
 const glass=new T.MeshBasicMaterial({color:0x100e21,side:T.DoubleSide})
 const wing=new T.BufferGeometry()
 wing.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.36,.13,-.19,.7,0,.06,.4,0,.035,.35,0,.18,.15,0,.1,0,0,.16],3))
 wing.setIndex([0,1,5,1,3,5,1,2,3,3,4,5,5,6,0])
 const bats=Array.from({length:11},()=>{
  const body=new T.Group()
  const a=new T.Mesh(wing,glass),b=new T.Mesh(wing,glass);b.scale.x=-1
  body.add(a,b);scene.add(body)
  return {body,a,b}
 })
 const fire=new T.BufferGeometry(),v=new T.Float32BufferAttribute(new Float32Array(360*3),3)
 fire.setAttribute('position',v)
 const moths=new T.Points(fire,new T.PointsMaterial({size:.56,map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xffda71}))
 moths.frustumCulled=false;scene.add(moths)
 const haze=Array.from({length:21},(_,i)=>{
  const ray=i%4===0
  const m=glow(scene,map,0,0,0,ray?0xb9edff:0x8599cc,ray?5:34,ray?48:4)
  m.material.rotation=ray?-.48:0;m.material.opacity=ray?.14:.21
  return m
 })
 return (x:number,y:number,z:number,t:number)=>{
  sky.position.set(x,y,z)
  bats.forEach(({body,a,b},i)=>{
   const f=t*(.77+.025*i)+i*1.89
   const s=39+93*i
   body.visible=Math.abs(s+z)<78
   if(!body.visible)return
   body.position.set(12*Math.sin(f),6+2*Math.cos(f*1.6),-s+8*Math.cos(f))
   body.rotation.y=f-1.57;body.rotation.z=.34*Math.sin(f)
   a.rotation.z=.68*Math.sin(29*f)*Math.max(.12,Math.sin(f*1.65));b.rotation.z=-a.rotation.z
  })
  haze.forEach((m,i)=>{
   const u=19*i+70*Math.round((x-19*i)/70)+Math.sin(t*.13+i)*4
   const s=23*i+86*Math.round((-z-23*i)/86)
   m.position.set(u,floor(u,s)+(i%4===0?11:1.1),-s)
  })
  for(let i=0;i<v.count;i++){
   const u=13.94*i+48*Math.round((x-13.94*i)/48)+Math.cos(i*53+t*.8)
   const s=27.51*i+57*Math.round((-z-27.51*i)/57)+Math.sin(i*5+t*.71)
   v.setXYZ(i,u,floor(u,s)+1.2+6*(.5+.5*Math.sin(47*i+t*.43))**3+.56*Math.sin(i*2+t),-s)
  }
  v.needsUpdate=true
 }
}
export function hollowWorld(w:GhostRoad,asset:Parameters<typeof mount>[1]){
 const scene=new T.Scene(),map=glowMap()
 const sky=new T.Color(0x364566),mist=new T.Color(0x426181)
 scene.background=sky;scene.fog=new T.FogExp2(mist,.018)
 const sun=new T.DirectionalLight(0xb4dfff,2.06)
 sun.castShadow=true;sun.shadow.mapSize.setScalar(1024)
 Object.assign(sun.shadow.camera,{near:.5,far:120,left:-30,right:30,top:30,bottom:-30})
 sun.shadow.normalBias=.055;sun.shadow.bias=-.00045
 scene.add(sun,sun.target,new T.HemisphereLight(0xb1bcff,0x93698e,1.47))
 const wood=woodland(scene,w.ground),places=landmarks(scene,w,map),dark=night(scene,map),ghost=haunting(scene,w,asset)
 const dusk=new T.Color(0x735779),blue=new T.Color(0x3b6481),dawn=new T.Color(0xa57576)
 function draw(h:RideState,t:number,safe:boolean){
  const {x,y,z}=h
  sun.position.set(x+19,y+36,z-27);sun.target.position.set(x,y,z)
  const tint=T.MathUtils.smoothstep(-z,470,790)
  mist.copy(blue).lerp(dusk,tint)
  if(w.done)mist.lerp(dawn,T.MathUtils.smoothstep(-z,850,1010))
  scene.fog!.color.copy(mist);sky.copy(mist).multiplyScalar(.59)
  wood.draw(x,-z,safe);places(x,z,t);dark(x,y,z,t);ghost.draw(t,-z,h.speed)
 }
 function dispose(){
  ghost.dispose();wood.dispose()
  const owned=new Set<T.BufferGeometry|T.Material>()
  scene.traverse(o=>{
   if(o instanceof T.InstancedMesh)o.dispose()
   if(o instanceof T.Mesh||o instanceof T.Points)owned.add(o.geometry)
   if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.Sprite)owned.add(o.material)
  })
  for(const res of owned)res.dispose()
  map.dispose();sun.shadow.dispose()
 }
 return {scene,draw,dispose}
}
