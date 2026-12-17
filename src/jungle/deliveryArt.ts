import * as T from 'three'
import {mount} from '../view/horse.ts'
import {coverage,cutaway} from '../view/field.ts'
import {silks} from '../view/silks.ts'
import {Batch} from '../view/geometry.ts'
import {riders} from '../race/opponent.ts'
import {clamp,ease} from '../world/surface.ts'
import {distance,land} from './land.ts'
import {macaw} from './wildlife.ts'
import {glow} from './gorge.ts'
import {bends,checkpoints,length,station} from './deliveryRoad.ts'
import type {Expedition} from './expedition.ts'
import type {RideState} from '../ride/horse.ts'

const {silk,trim}=riders[1],gold=0xf5aa48
type Asset=Parameters<typeof mount>[1]
function sorrel(scene:T.Scene,asset:Asset){
 const m=mount(scene,asset,false),bones=m.motion.b,rider=silks(m.root,bones,1)
 m.root.name='Nia and Sorrel'
 const skins=new Set<T.Skeleton>(),shapes:T.BufferGeometry[]=[],mats:T.Material[]=[rider.mesh.material]
 m.model.traverse(part=>{
  if(!(part instanceof T.SkinnedMesh))return
  skins.add(part.skeleton)
  const name=part.material.name
  // The coat, hind socks and narrow blaze are the same markings as in Red Sail.
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide})
  part.material=mat;mats.push(mat)
  if(!['Hide','Hair','Felt'].includes(name))return
  const g=part.geometry.clone(),a=g.attributes.color,p=g.attributes.position,c=new T.Color()
  part.geometry=g;shapes.push(g)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=a.getX(i)*.54+a.getY(i)*.36+a.getZ(i)*.1
   if(name==='Hide'){
    const sock=y<.31+.063*Math.cos(x*31+z*10)&&z>0
    const blaze=y>1.34&&z< -1.195&&Math.abs(x)<.024+.013*Math.sin(y*15+1)
    c.setHex(sock||blaze?0xf5e6cf:0xb4441e).multiplyScalar(clamp(l*2.85+.06,.17,1.53))
   }else if(name==='Hair')c.setHex(0x732e15).multiplyScalar(.53+Math.sqrt(l)*2.4)
   else c.setHex(silk).multiplyScalar(.65+l)
   a.setXYZ(i,c.r,c.g,c.b)
  }
 })
 const b=new Batch()
 b.box(0,0,0,.53,.19,.143,0x64301e)
 b.box(0,.03,.077,.50,.13,.025,0xb26b36)
 for(const k of [-1,1])b.box(k*.19,.0,.09,.042,.19,.02,0x411c16)
 b.box(0,.04,.103,.16,.11,.012,trim)
 b.add(new T.CylinderGeometry(.034,.034,.014,14),silk,0,.04,.115,Math.PI/2)
 const letter=b.finish(bones.Saddle)
 letter.position.set(0,.035,.42);mats.push(letter.material);shapes.push(letter.geometry)
 for(const mat of mats)cutaway(mat)
 const state={...{} as RideState}
 const shadow=new T.Mesh(new T.CircleGeometry(1,24).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x190e16,transparent:true,opacity:.34,depthWrite:false}))
 shadow.scale.set(.62,1,1.25);scene.add(shadow)
 function draw(j:Expedition,h:RideState,t:number,safe:boolean,camera:T.Camera,alpha:number){
  const n=j.delivery,q=n.mare,r=distance(h,q)
  const opacity=Math.min(ease((r-.65)/1.32),coverage(camera.position,h,q))*(n.mode==='practice'?.62:1)
  m.root.visible=shadow.visible=!n.reverse&&r<97&&opacity>.02
  if(!m.root.visible)return
  for(const mat of mats)mat.opacity=opacity
  Object.assign(state,q)
  for(const k of ['x','y','z','speed','yaw','turn','cycle','braking'] as const)state[k]=n.prev[k]+(q[k]-n.prev[k])*alpha
  const {x,y,z,yaw,speed}=state
  const side=(h.x-x)*Math.cos(yaw)+(h.z-z)*Math.sin(yaw)
  const glance=-Math.sign(side)*ease((12-r)/6)*(.4+.6*Math.max(0,Math.cos(t*1.37)))
  if(!n.mode)state.listen=glance
  m.draw(state,t,1,0,true,62,-clamp(state.turn*speed*.016,-.095,.095))
  const recovery=ease((90-state.stamina)/80)*(1-ease(speed/9))
  const breath=Math.sin(t*(2.3+recovery*2.1))
  bones.Neck.rotation.x+=recovery*(.18+.046*breath)+.025*breath
  bones.Neck.rotation.y+=glance*(speed<2?.2:.045)
  bones.Skull.rotation.y+=glance*.09
  letter.rotation.x=.058*Math.sin(state.cycle*12.566)*Math.min(1,speed/8)
  m.root.updateMatrixWorld(true)
  rider(state,t,undefined,undefined,safe||r>24,1,glance*.93)
  const normal=j.ground.sampleSupport(x,z).normal
  shadow.position.set(x,y+.024,z)
  shadow.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(normal.x,normal.y,normal.z))
  shadow.rotateY(-yaw)
 }
 return {draw,dispose(){
  m.root.removeFromParent();rider.dispose()
  for(const s of skins)s.dispose()
  for(const g of shapes)g.dispose()
  for(const mat of mats)if(mat!==rider.mesh.material)mat.dispose()
 }}
}

// A low perch on each side. The first set of hoofbeats sends the pair
// over the road, with a short delay between take-offs.
function birdsAtGate(parent:T.Group,s:number){
 const pair=[-1,1].map((k,i)=>{
  const {bird,wings}=macaw(parent,i+1)
  let at=-1
  return (nearest:number,time:number)=>{
   if(nearest<s-36||nearest>s+55||time<at)at=-1
   if(at<0&&nearest>s-22+i*4)at=time
   const t=at<0?0:(time-at)/60
   const flight=ease(t/.37),cross=ease(t/2.35)
   bird.visible=t<5
   bird.position.set(k*(3.65-8.6*cross-3*Math.max(0,t-2.35)),4.26+.26*flight+1.8*t+.33*Math.sin(t*4),-t*t*2.95)
   bird.rotation.set(.46*(1-flight)+.09*Math.sin(t*4),k*(1.52-.31*Math.min(t,4)),k*.32*Math.sin(cross*Math.PI))
   wings.forEach((w,a)=>{
    w.rotation.y=(a?-1:1)*1.25*(1-flight)
    w.rotation.z=(a?1:-1)*(.92*Math.sin(t*21+i)*flight-.49*(1-flight))
   })
  }
 })
 return (nearest:number,time:number)=>{for(const update of pair)update(nearest,time)}
}

function lampHouse(scene:T.Scene,map:T.Texture,reverse:boolean){
 const p=station(length+44,0,reverse),root=new T.Group(),wood=0x572d1d,b=new Batch()
 root.position.set(p.x,land(p.x,p.z),p.z);root.rotation.y=-p.yaw
 scene.add(root)
 // Open arch. The fourth light appears when the returned glass is steady.
 for(const k of [-1,1]){
  const x=k*5.18
  b.box(x,1.85,0,.48,9,.49,wood)
  b.box(x,5.68,0,.71,.23,.74,gold)
  b.beam([x,3.35,0],[k*3,5.97,0],.135,wood)
  for(const y of [1.45,1.68,4.5])b.box(x,y,0,.56,.092,.58,gold)
  for(let i=0;i<4;i++)b.box(x+k*(.61+i*.49),3.72-i*.17,0,.48,2.67-i*.18,.09,i%2?silk:trim,0,0,k*.033)
 }
 b.box(0,5.94,0,14,.28,.5,wood)
 for(let i=0;i<4;i++){
  b.box(0,6.27+.34*i,0,14.7-i*2.38,.38,2.95-.48*i,i%2?0x335a48:0x196457)
  b.box(0,6.1+.34*i,0,14.78-i*2.38,.067,3-.48*i,gold)
 }
 b.add(new T.TorusGeometry(.74,.11,8,28),gold,0,7.63,.46)
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  b.box(1.09*Math.sin(a),7.63+1.09*Math.cos(a),.5,.12,.38,.15,gold,0,0,-a)
 }
 const lamps=[-3,-1,1,3].map((x,i)=>{
  const y=4.91-.23*(i%2)
  b.beam([x,5.93,0],[x,y,0],.031,gold)
  b.add(new T.ConeGeometry(.54,.45,6),wood,x,y+.46,0)
  b.add(new T.CylinderGeometry(.41,.35,.18,8),gold,x,y-.52,0)
  const shell=new T.Mesh(new T.CylinderGeometry(.32,.39,.91,8),new T.MeshBasicMaterial({color:0xffe091}))
  shell.position.set(x,y,0);root.add(shell)
  const light=glow(root,map,x,y,.42,0xffaa37,4.1)
  return {light,shell}
 })
 b.finish(root,false)
 return (n:Expedition['delivery'],h:RideState)=>{
  const remembered=reverse?!!n.record?.lens:!!n.record
  root.visible=(n.mode?reverse===n.reverse:remembered)&&distance(h,p)<125
  if(!root.visible)return
  lamps.forEach(({light,shell},i)=>{
   const on=!n.mode||n.finished&&n.time-n.finished>i*20||i<3&&(!reverse||n.lens>(i+1)*20)
   light.visible=!!on
   shell.material.color.setHex(on?0xffea96:0x754327)
  })
 }
}

export function deliveryArt(scene:T.Scene,j:Expedition,map:T.Texture,asset:Asset){
 const n=j.delivery
 const arches=[lampHouse(scene,map,false),lampHouse(scene,map,true)]
 // One set of markers serves both directions. Keep the larger pairs at the bends.
 const gates=checkpoints.map((s,i)=>{
  const root=new T.Group(),b=new Batch(),major=bends.includes(s)||s===length
  const lights:T.Sprite[]=[],banners:T.Mesh[]=[]
  scene.add(root)
  for(const k of [-1,1]){
   const x=k*4.68,height=major?5.95:4.53
   b.beam([x,-4,0],[x,height,0],.119,0x52221b,.075)
   b.box(x,height-.18,0,.24,.18,.24,gold)
   b.beam([x,height-.41,0],[x-k*1.32,height-.41,0],.051,gold)
   b.add(new T.OctahedronGeometry(.26),gold,x,height+.14,0)
   lights.push(glow(root,map,x,height+.14,0,0xffbb3c,4))
   const flag=new Batch()
   flag.box(0,-.88,0,1.06,1.77,.035,silk)
   for(const j of [-1,1])flag.box(.46*j,-.88,0,.046,1.77,.043,trim)
   flag.box(0,-.78,0,.47,.47,.048,trim,0,0,.785)
   flag.box(0,-.78,0,.24,.24,.051,silk,0,0,.785)
   flag.box(0,-1.56,0,1.05,.065,.045,gold)
   const cloth=flag.finish(root,false)
   cloth.position.set(x-k*.67,height-.43,0);banners.push(cloth)
  }
  if(major){
   b.beam([-4.68,5.6,0],[0,5,0],.042,0x4e2d23)
   b.beam([0,5,0],[4.68,5.6,0],.042,0x4e2d23)
   for(let k=-5;k<=5;k++)b.add(new T.ConeGeometry(.34,.64,4),k%2?trim:silk,k*.655,4.7+Math.abs(k)*.083,0,Math.PI,.785)
  }
  b.finish(root,false)
  const birds=s===248||s===782?birdsAtGate(root,s):undefined
  let reverse:boolean|undefined
  return (h:RideState,t:number)=>{
   if(reverse!==n.reverse){
    reverse=n.reverse
    const p=station(s,0,reverse)
    root.position.set(p.x,land(p.x,p.z),p.z);root.rotation.y=-p.yaw
   }
   root.visible=!!n.mode&&distance(h,root.position)<113
   if(!root.visible)return
   birds?.(n.reverse?n.s:Math.max(n.rival,n.s),n.time)
   for(const light of lights)light.material.opacity=n.gate===i?.92:.18
   for(const flag of banners)flag.rotation.x=.14+.11*Math.sin(t*3+i)
  }
 })
 let mountArt:ReturnType<typeof sorrel>|undefined
 return {draw(h:RideState,t:number,safe:boolean,camera:T.Camera,alpha:number){
  if(!mountArt&&distance(h,n.mare)<106)mountArt=sorrel(scene,asset)
  mountArt?.draw(j,h,t,safe,camera,alpha)
  for(const draw of gates)draw(h,t)
  for(const arch of arches)arch(n,h)
 },dispose(){mountArt?.dispose()}}
}
