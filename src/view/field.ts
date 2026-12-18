import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {mareAsset,mount} from './horse.ts'
import {paceHorse} from './pace.ts'
import {riders} from '../race/opponent.ts'
import {silks} from './silks.ts'
import type {Sprint} from '../race/race.ts'
import type {RideState} from '../ride/horse.ts'
import {station,circuit} from '../race/course.ts'
import type {HomePair} from '../ride/homePair.ts'
import {world,clamp,ease} from '../world/surface.ts'

// Fade the closest trailing rivals as they cross the sightline. A screen-space
// pattern keeps depth testing intact and doesn't need sorted transparent geometry.
export function cutaway(material:T.Material){
 const compile=material.onBeforeCompile.bind(material)
 const key=material.customProgramCacheKey.bind(material)
 material.customProgramCacheKey=()=>`${key()}|cutaway-v1`
 material.onBeforeCompile=(shader,renderer)=>{
  compile(shader,renderer)
  shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
   if(opacity<1. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>opacity)discard;
  `)
 }
}

const _proj=new T.Vector3(),_local=new T.Vector3()
export function rearEdgeFade(camera:T.Camera,rival:RideState){
 camera.updateMatrixWorld()
 const sx=Math.sin(rival.yaw),cz=-Math.cos(rival.yaw)
 const camDist=Math.hypot(rival.x-camera.position.x,rival.z-camera.position.z)
 let maxX=0,inFront=false,behindClose=false
 for(const t of [0,-1.15,1.15]){
  _proj.set(rival.x+sx*t,rival.y+1.15,rival.z+cz*t)
  _local.copy(_proj).applyMatrix4(camera.matrixWorldInverse)
  if(_local.z>= -.25){
   if(camDist<14)behindClose=true
   continue
  }
  inFront=true
  _proj.project(camera)
  maxX=Math.max(maxX,Math.abs(_proj.x))
 }
 if(!inFront)return camDist<14?0:1
 const edge=ease((.78-maxX)/.10)
 return behindClose?Math.min(edge,ease((camDist-6)/4)):edge
}

export function coverage(eye:T.Vector3,player:RideState,rival:RideState){
 const x=eye.x-player.x,z=eye.z-player.z,d=Math.hypot(x,z)
 if(d<1)return 1
 const rx=rival.x-player.x,rz=rival.z-player.z
 const along=(rx*x+rz*z)/d,side=Math.abs(rx*z-rz*x)/d
 const separation=Math.hypot(rx-x,rz-z)
 return ease(Math.min((separation-1.95)/1.2,Math.max((side-.74)/.65,(1.85-along)/.85)))
}

// Only the two reduced index sets travel with the course. The five mounts share Sienna's vertices.
export async function fieldIndices(){
 const pack=document.getElementById('valley-data')
 const compressed=pack?Uint8Array.from(atob(JSON.parse(pack.textContent!)['field.bin']),c=>c.charCodeAt(0)):
  new Uint8Array(await (await fetch('./packs/valley/field.bin')).arrayBuffer())
 const bytes=compressed[0]===31?await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():compressed.buffer
 const [n,m]=new Uint32Array(bytes,0,2)
 if(8+(n+m)*2!==bytes.byteLength)throw Error('Invalid racing indices')
 return [new T.BufferAttribute(new Uint16Array(bytes,8,n),1),new T.BufferAttribute(new Uint16Array(bytes,8+2*n,m),1)]
}
type Asset=Awaited<ReturnType<typeof mareAsset>>
const coats=[0,0xb4441e,0x282127,0xe2d5bf,0x743616,0x656b77]
const manes=[0,0x732e15,0x170f12,0xb99977,0x160e0b,0x25242b]
import {yieldToBrowser} from '../app/yield.ts'
export async function field(scene:T.Group,asset:Asset,indices:Awaited<ReturnType<typeof fieldIndices>>){
 const sources:T.SkinnedMesh[]=[]
 asset.scene.traverse(o=>{if(o instanceof T.SkinnedMesh)sources.push(o)})
 const all=mergeGeometries(sources.map(o=>o.geometry)),p=all.attributes.position
 const original=all.attributes.color
 const dust=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:
  'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.115,.053,.014,.59*(1.-smoothstep(.03,1.,dot(v,v))));}'})
 const plane=new T.CircleGeometry(1,18).rotateX(-Math.PI*.5)
 const support=new T.Mesh(plane,dust)
 support.visible=false;scene.add(support)
 function riderAt({silk,name}:typeof riders[number],i:number){
  const id=i+1,m=mount(scene,asset,false)
  m.root.name=name
  const horses:T.SkinnedMesh[]=[]
  m.model.traverse(o=>{if(o instanceof T.SkinnedMesh)horses.push(o)})
  const mesh=horses[0],color=new T.BufferAttribute(new Float32Array(p.count*3),3)
  let k=0
  // Convert each authored sRGB swatch once, then shade in linear space.
  const c=new T.Color(),sockColor=new T.Color(0xc7b49a),white=new T.Color(0xf5e6cf)
  const coat=new T.Color(coats[id]),mane=new T.Color(manes[id]),fabric=new T.Color(silk)
  for(const part of horses){
   const group=(part.material as T.Material).name
   for(let j=0;j<part.geometry.attributes.position.count;j++,k++){
    const x=p.getX(k),y=p.getY(k),z=p.getZ(k)
    c.setRGB(original.getX(k),original.getY(k),original.getZ(k))
    const brightness=c.r*.54+c.g*.36+c.b*.1
    if(group==='Hide'){
     const grey=id===5?1+.15*Math.cos(y*42+x*8)*Math.sin(z*36)+.09*Math.sin(x*47+y*15):1
     const sock=y<.31+.063*Math.cos(x*31+z*10)&&((id===1&&z>0)||(id===2&&x<0)||id===4)
     const blaze=id!==3&&y>1.34&&z< -1.195&&Math.abs(x)<.024+.013*Math.sin(y*15+id)
     const pie=id===4&&y>.78&&Math.sin(y*6+x*3)+Math.sin(z*7-y*3)>.69
     c.copy(sock||blaze||pie?white:coat).multiplyScalar(clamp(brightness*2.85+.06,.17,1.53)*grey)
     if(sock)c.lerp(sockColor,.75)
    }else if(group==='Hair'){
     c.copy(mane).multiplyScalar(.53+Math.sqrt(brightness)*2.4)
    }else if(group==='Felt')c.copy(fabric).multiplyScalar(.65+brightness)
    color.setXYZ(k,c.r,c.g,c.b)
   }
   if(part!==mesh)part.removeFromParent()
  }
  const versions=indices.map(index=>{
   const g=new T.BufferGeometry()
   for(const key of ['position','normal','skinIndex','skinWeight'])g.setAttribute(key,all.attributes[key])
   g.setAttribute('color',color);g.setIndex(index)
   return g
  })
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide})
  mesh.geometry=versions[0];mesh.material=material
  const rider=silks(m.root,m.motion.b,id)
  cutaway(material);cutaway(rider.mesh.material)
  const contact=new T.Mesh(plane,dust)
  contact.scale.set(.78,1,1.67);scene.add(contact)
  return {m,mesh,rider,versions,contact,material,low:false,state:{...{} as RideState}}
 }
 const crew:ReturnType<typeof riderAt>[]=[]
 for(let i=1;i<riders.length;i++){
  await yieldToBrowser()
  crew.push(riderAt(riders[i],i-1))
 }
 let pace:ReturnType<typeof paceHorse>|undefined
 function reference(raw:string){
  if(raw)pace??=paceHorse(scene,asset,crew[0].versions[1])
  pace?.load(raw)
 }
 let count=0
 const draw=(race:Sprint,alpha:number,safe:boolean,camera?:T.PerspectiveCamera)=>{
  const player=race.player.h,time=(race.tick+181+alpha)/60
  support.visible=!!player.rear
  if(support.visible){
   const s=Math.sin(player.yaw),c=Math.cos(player.yaw)
   support.scale.set(.60,1,1.06)
   support.rotation.set(Math.atan(station(race.player.s).slope),-player.yaw,0,'YXZ')
   support.position.set(player.x-s*.44,player.y+.029,player.z+c*.44)
  }
  race.paceGap=undefined
  pace?.draw(race,alpha,safe)
  count++
  for(const [i,row] of crew.entries()){
   const e=race.pack[i+1],a=e.prev,b=e.h
   const {m,rider,versions,contact,mesh,state}=row
   const r=Math.hypot(b.x-player.x,b.z-player.z)
   let opacity=1
   if(camera){
    if(player.rear)opacity=Math.min(r<16?coverage(camera.position,player,b):1,rearEdgeFade(camera,b))
    else if(r<16)opacity=coverage(camera.position,player,b)
   }
   row.material.opacity=rider.mesh.material.opacity=opacity
   contact.visible=m.root.visible=r<190&&!e.delay&&opacity>.01
   if(!m.root.visible)continue
   const far=row.low=r>(safe?3.5:19)-(row.low?(safe?.4:2):0)
   mesh.geometry=versions[far?1:0]
   mesh.castShadow=!safe&&r<16;mesh.receiveShadow=!safe
   Object.assign(state,b)
   for(const key of ['x','y','z','yaw','speed','turn','cycle','landing','duck','vy'] as const)state[key]=a[key]+(b[key]-a[key])*alpha
   if(a.grounded!==b.grounded){state.vy=b.vy;state.landing=b.landing}
   const {x,y,z,yaw}=state
   contact.position.set(x,circuit.sampleSupport(x,z).height+.035,z)
   contact.rotation.set(Math.atan(station(e.s).slope),-yaw,0,'YXZ')
   if(r>(safe?53:72)&&(count+i)%(r>110?3:2)){
    m.root.position.set(x,y,z);m.root.rotation.y=-yaw;continue
   }
   m.draw(state,time+i*.361,1,0,true)
   rider(state,time,race.pack,e,far)
  }
 }
 // Lend the actual race rig to the Valley. Never leave the ghost, other
 // riders or track contact shadows in the free ride scene.
 let guest:typeof crew[number]|undefined
 function returnRider(){
  if(!guest)return
  scene.add(guest.m.root,guest.contact)
  guest=undefined
 }
 function home(valley:T.Scene,pair:HomePair,player:RideState,alpha:number,t:number,camera:T.Camera,safe:boolean){
  const row=crew[pair.id-1]
  if(row!==guest){
   returnRider()
   if(!row)return
   guest=row;valley.add(row.m.root,row.contact)
  }
  if(!row)return
  const {state,m,rider,contact,mesh,versions,material}=row
  const {body:b,prev:a}=pair
  Object.assign(state,b)
  for(const k of ['x','y','z','speed','cycle','vy'] as const)state[k]=a[k]+(b[k]-a[k])*alpha
  const {x,z}=state,r=Math.hypot(x-player.x,z-player.z)
  const opacity=Math.min(ease((r-.75)/1.12),coverage(camera.position,player,state),ease((90-r)/20))
  contact.visible=m.root.visible=opacity>.01
  if(!m.root.visible)return
  material.opacity=rider.mesh.material.opacity=opacity
  mesh.geometry=versions[safe||r>22?1:0]
  mesh.castShadow=mesh.receiveShadow=!safe
  contact.position.set(x,world.sampleSupport(x,z).height+.035,z)
  contact.rotation.set(0,0,0)
  m.draw(state,t,1,0,true)
  rider(state,t,undefined,undefined,safe||r>22,1,b.listen*.84)
 }
 return {draw,crew,reference,home,returnRider}
}
