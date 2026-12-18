import * as T from 'three'
import {procession} from '../hollow/shade.ts'
import {deliveryArt} from './deliveryArt.ts'
import {mailArt} from './mailArt.ts'
import {moonfen} from './moonfen.ts'
import {horizons} from './horizons.ts'
import {shrines} from './shrines.ts'
import {macaws} from './wildlife.ts'
import {guardian} from './guardians.ts'
import {Batch,randomSource} from '../view/geometry.ts'
import {forest} from './forest.ts'
import {land,gorges,vaults} from './land.ts'
import {glowMap,gorge,glow} from './gorge.ts'
import {landmark} from './sites.ts'
import type {Expedition} from './expedition.ts'
import type {RideState} from '../ride/horse.ts'

function insects(scene:T.Scene,texture:T.Texture){
 const r=randomSource(5271),n=360
 const positions=new T.Float32BufferAttribute(new Float32Array(n*3),3)
 const seeds=Array.from({length:n},()=>[r()*64,r()*64,r()*4,r()*7])
 const g=new T.BufferGeometry(),colors=new T.Float32BufferAttribute(new Float32Array(n*3),3)
 g.setAttribute('color',colors)
 g.setAttribute('position',positions)
 const dots=new T.Points(g,new T.PointsMaterial({map:texture,blending:T.AdditiveBlending,color:0xffe481,vertexColors:true,size:.43,transparent:true,depthWrite:false}))
 dots.frustumCulled=false;scene.add(dots)
 return (x:number,z:number,t:number)=>{
  seeds.forEach(([i,j,k,a],index)=>{
   const u=i+64*Math.round((x-i)/64),v=j+64*Math.round((z-j)/64)
   const signal=.09+.9*Math.max(0,Math.cos(t*2.53+Math.floor(u/14)+Math.floor(v/14)+a*.39))**4
   colors.setXYZ(index,signal,signal,signal)
   positions.setXYZ(index,u+.67*Math.sin(t+a),land(u,v)+k+.47*Math.cos(a+t*.77),v+.46*Math.cos(t+a))
  })
  positions.needsUpdate=colors.needsUpdate=true
 }
}
export function jungleWorld(j:Expedition,asset:Parameters<typeof mailArt>[3]){
 const scene=new T.Scene(),map=glowMap(),haze=new T.Color(0x65948b)
 const fog=new T.FogExp2(haze,.026)
 scene.background=haze;scene.fog=fog
 const mist=[0x639989,0x283c60,0xb18d5e,0x285659].map(c=>new T.Color(c)),tone=new T.Color()
 const autumn=new T.Color(0xce864b),night=new T.Color(0x47395b),bay=new T.Color(0x448789),orchid=new T.Color(0xa36d83)
 const sky=new T.HemisphereLight(0xb0ede5,0x776448,1.47)
 const sun=new T.DirectionalLight(0xffe7ae,2.32)
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{near:.5,far:105,left:-27,right:27,top:27,bottom:-27})
 sun.shadow.normalBias=.035;sun.shadow.bias=-.0004
 scene.add(sky,sun,sun.target)
 const trees=forest(scene),sparks=insects(scene,map),birds=macaws(scene)
 const places=shrines(scene,j,map),fen=moonfen(scene,j,map),outer=horizons(scene,j,map)
 const echoes=j.procession?procession(scene,asset):undefined
 const bridges=gorges.map(p=>gorge(scene,p,map))
 for(const p of gorges){
  const b=new Batch(),group=new T.Group();scene.add(group)
  for(const d of [-1,1]){
   const x=p.x+d*5.93,z=p.z+18
   guardian(group,b,map,x,land(x,z),z,.95)
   j.ground.block(x,z,1.59)
  }
  b.finish(group)
 }
 const mail=mailArt(scene,j,map,asset),delivery=deliveryArt(scene,j,map,asset)
 const monuments=j.sites.map((s,i)=>landmark(scene,j,s,i,map))
 // One roaming light budget for the nearest pair of braziers.
 const torch=new T.PointLight(0xff8a32,0,10,1.68)
 scene.add(torch)
 const shafts=Array.from({length:12},(_,i)=>{
  const m=glow(scene,map,0,0,0,0xffe6a6,i%3?3:6,48)
  m.material.rotation=-.42;m.material.opacity=i%3?.093:.12
  return m
 })
 function draw(h:RideState,time:number,safe:boolean,camera:T.PerspectiveCamera,alpha=1){
  const {x,y,z}=h
  const buried=vaults.some(p=>Math.abs(x-p.x)<8&&z-p.z<28&&z-p.z> -12)
  sun.position.set(x+18,y+43,z-24);sun.target.position.set(x,y,z)
  const temple=vaults.find(p=>Math.abs(x-p.x)<32&&Math.abs(z-p.z)<51)
  const closest=gorges.find(p=>Math.abs(p.x-x)<27&&Math.abs(p.z-z)<46)
  if(temple){
   torch.color.setHex(0x4affce);torch.distance=17;torch.decay=1.6
   torch.position.set(temple.x,land(temple.x,temple.z)+3,temple.z);torch.intensity=46
  }else if(closest&&!safe){
   torch.color.setHex(0xff8a32);torch.distance=12;torch.decay=1.84
   const u=closest.x+3.32*Math.tanh((x-closest.x)*.62),v=closest.z+(z>closest.z?17.5:-17.5)
   torch.position.set(u,land(u,v)+2,v)
   torch.intensity=(34+3*Math.sin(time*12))*T.MathUtils.smoothstep(Math.abs(z-closest.z),1,11)
  }else torch.intensity=0
  const blend=(v:number)=>T.MathUtils.smoothstep(v,360,790)
  tone.copy(mist[0]).lerp(mist[1],blend(-z)).lerp(mist[2],blend(-x)*.68).lerp(mist[3],blend(x))
  const rim=(v:number)=>T.MathUtils.smoothstep(v,995,1270)
  tone.lerp(bay,rim(z)).lerp(autumn,rim(x)).lerp(orchid,rim(-x)).lerp(night,rim(-z))
  fog.density=.026-.009*rim(z)-.007*rim(-z)
  haze.copy(tone);scene.fog!.color.copy(haze)
  sky.intensity=buried?.56:1.27-.41*blend(-z)
  sun.intensity=buried?.24:2.73-1.62*blend(-z)
  trees.draw(x,z,camera,safe,time,buried)
  places(h,time);fen(h,time);outer(h,time);mail.draw(h,time,safe)
  delivery.draw(h,time,safe,camera,alpha)
  for(const update of monuments)update(h,time)
  echoes?.draw(x,z,time)
  bridges.forEach((update,i)=>update(x,z,time,j.crossing===i?j.bridgeTime:0,j.side))
  for(const [i,m] of shafts.entries()){
   m.visible=!buried&&!safe
   const u=i*17%46+46*Math.round((x-i*17%46)/46),v=i*19%53+53*Math.round((z-i*19%53)/53)
   m.position.set(u+Math.sin(i+time*.25),land(u,v)+10,v)
  }
  sparks(x,z,time);birds(h,time)
 }
 function dispose(){
  echoes?.dispose();mail.dispose();delivery.dispose()
  scene.traverse(o=>{
   if(o instanceof T.InstancedMesh)o.dispose()
   if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.Sprite){
    if(!(o instanceof T.Sprite))o.geometry.dispose()
    o.material.map?.dispose();o.material.dispose()
   }
  })
  trees.dispose();sun.shadow.dispose()
 }
 return {scene,draw,dispose}
}
