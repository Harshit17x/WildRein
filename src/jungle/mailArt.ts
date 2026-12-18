import * as T from 'three'
import {courier} from './nell.ts'
import {Batch} from '../view/geometry.ts'
import {mount} from '../view/horse.ts'
import {glow} from './gorge.ts'
import {land,distance} from './land.ts'
import {clearing,home,postRoad,scarf} from './postRoad.ts'
import type {Expedition} from './expedition.ts'
import type {RideState} from '../ride/horse.ts'

const brass=0xf3b750,wood=0x694125,green=0x109775,cream=0xffe2a0
type Asset=Parameters<typeof mount>[1]

// All tack follows its own mounting point. Only the weight below the saddle
// swings. Keep the player's shared geometry, textures and shaders untouched.
function mailMare(scene:T.Scene,j:Expedition,asset:Asset,map:T.Texture){
 const rig=mount(scene,asset,false),w=j.wren,b=rig.motion.b
 rig.root.name='Wren'
 const own=new Set<T.BufferGeometry>(),skeletons=new Set<T.Skeleton>()
 rig.model.traverse(o=>{
  if(!(o instanceof T.SkinnedMesh))return
  skeletons.add(o.skeleton)
  const name=o.material.name
  if(!['Hide','Hair','Felt'].includes(name))return
  const g=o.geometry.clone(),a=g.attributes.color,p=g.attributes.position,c=new T.Color()
  own.add(g);o.geometry=g
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),lum=a.getX(i)*.61+a.getY(i)*.31+a.getZ(i)*.08
   if(name==='Hair')c.setHex(0xffe5ad).multiplyScalar(.59+lum*5.9)
   else if(name==='Felt')c.setHex(green).multiplyScalar(.72+lum*1.6)
   else{
    const sock=y<.32+.12*Math.sin(z*2+x*9)+.018*Math.cos(z*26)
    const blaze=z< -1.18&&y>1.29&&Math.abs(x+.012*Math.sin(17*y))<.031+.034*Math.exp(-((y-1.65)**2)/.002)
    c.setHex(sock||blaze?0xfff4dc:0xc86339).multiplyScalar((sock||blaze?.47:.23)+lum*2.4)
    if(y<.15||z< -1.53)c.multiplyScalar(.5)
   }
   a.setXYZ(i,c.r,c.g,c.b)
  }
 })
 const batch=new Batch()
 const stirrups=[-1,1].map(k=>{
  const bag=new T.Group()
  bag.position.set(k*.402,-.087,.35);b.Saddle.add(bag)
  batch.box(0,-.142,0,.178,.313,.327,0x70361e)
  batch.box(k*.095,-.095,0,.037,.164,.342,0xac5b33)
  batch.box(k*.12,-.17,0,.022,.145,.051,wood)
  for(const z of [-.116,.116])batch.box(k*.114,-.09,z,.014,.38,.022,0x543321)
  batch.add(new T.CylinderGeometry(.049,.049,.036,10),green,k*.141,-.15,0,0,0,1.571)
  batch.add(new T.TorusGeometry(.045,.008,5,14),brass,k*.159,-.15,0,0,1.571)
  batch.add(new T.CylinderGeometry(.068,.068,.425,12),cream,0,.038,0,Math.PI/2)
  for(const z of [-.11,.11])batch.add(new T.TorusGeometry(.068,.012,5,16),wood,0,.038,z)
  const pack=batch.finish(bag);own.add(pack.geometry)
  const iron=new T.Group()
  iron.position.set(k*.424,-.083,-.09);b.Saddle.add(iron)
  batch.box(0,-.21,0,.028,.44,.047,wood)
  batch.box(0,-.16,0,.042,.061,.056,brass)
  for(const z of [-1,1])batch.beam([0,-.42,0],[0,-.6,.096*z],.014,brass)
  batch.box(0,-.6,0,.097,.025,.2,brass)
  const hoop=batch.finish(iron);own.add(hoop.geometry)
  return {iron,bag,pack,hoop,k}
 })
 const charm=new Batch()
 for(const k of [-1,1]){
  charm.add(new T.TorusGeometry(.052,.012,6,14),brass,k*.146,-.05,-.025,0,1.57)
  charm.box(k*.153,-.14,-.041,.019,.147,.055,green,.24)
 }
 const rosette=charm.finish(b.Skull);own.add(rosette.geometry)
 // Small soft contact shadows also work on the safe preset without shadow maps.
 const shade=new T.Mesh(new T.PlaneGeometry(1.95,3.8),new T.MeshBasicMaterial({
  map,transparent:true,color:0x1b0c04,opacity:.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
 }))
 scene.add(shade)
 const foot=new T.Vector3(),up=new T.Vector3(0,0,1)
 function draw(h:RideState,time:number){
  const m=w.body
  shade.visible=rig.root.visible=distance(h,m)<94
  if(!rig.root.visible)return
  rig.draw(m,time+1.87)
  const stride=Math.min(1,m.speed/4),phase=m.cycle*Math.PI*2
  const down=w.drink,look=w.glance*(1+.37*w.rest),tension=w.alert*(1-w.rest),call=w.speaking
  b.Neck.rotation.x+=.116*tension+.081*call-.778*down+.072*w.flinch-.17*w.rest
  b.Crest.rotation.x+=.045*tension-.26*down
  b.Skull.rotation.x+=.142*down+.087*call-.072*tension
  b.Neck.rotation.y-=.26*look
  b.Crest.rotation.y-=.15*look
  b.Skull.rotation.y-=.28*look
  b.Skull.rotation.z-=.07*look*w.rest
  b.Jaw.rotation.x-=call*(.17+.035*Math.sin(time*32))+down*(.032+.02*Math.sin(time*7))
  for(const side of ['L','R']){
   b['Ear'+side].rotation.x-=.12*tension+.08*call-.09*w.rest
   b['Eye'+side].scale.y*=1-.38*w.rest
   b['Nostril'+side].scale.y+=.21*call+.15*w.flinch
  }
  for(const {iron,bag,k} of stirrups){
   iron.rotation.x=.16*stride*Math.sin(phase*2+.35*k)-.13*m.braking+.04*Math.sin(time*2.1+k)
   iron.rotation.z=k*(.11+stride*.046*Math.cos(phase))
   bag.rotation.x=.04*stride*Math.cos(phase-.6)
   bag.rotation.z=k*(.08+.03*stride*Math.sin(phase*2))
  }
  rig.root.updateMatrixWorld(true)
  const n=j.ground.sampleSupport(m.x,m.z).normal
  shade.position.set(m.x,m.y+.022,m.z)
  shade.quaternion.setFromUnitVectors(up,foot.set(n.x,n.y,n.z))
  shade.rotateZ(-m.yaw)
 }
 function dispose(){
  // The generic scene disposer must never visit shared rider materials.
  rig.root.removeFromParent()
  for(const g of own)g.dispose()
  for(const s of skeletons)s.dispose()
  for(const {pack,hoop} of stirrups){pack.material.dispose();hoop.material.dispose()}
  rosette.material.dispose()
 }
 return {draw,dispose}
}

function post(scene:T.Scene,j:Expedition,map:T.Texture,s:number,side:number){
 const p=postRoad(s,side),y=land(p.x,p.z),root=new T.Group()
 root.position.set(p.x,y,p.z);root.rotation.y=-p.yaw;scene.add(root)
 const k=-Math.sign(side),b=new Batch(),gate=s===home
 const high=gate?3.95:s===scarf?2.65:2.14
 b.beam([0,-.54,0],[0,high,0],.147,wood,.108)
 b.beam([-.23*k,high-.25,0],[k*(gate?2.2:.91),high-.25,0],.074,wood)
 b.beam([0,high-.9,0],[.55*k,high-.24,0],.055,wood)
 for(const y of [.16,high-.87,high-.27])b.beam([0,y,0],[0,y+.07,0],.153,brass)
 b.add(new T.TorusGeometry(.177,.034,6,16),brass,0,high-.61,.143)
 b.add(new T.OctahedronGeometry(.098),cream,0,high-.61,.148)
 j.ground.block(p.x,p.z,.15)
 if(s===scarf){
  for(const y of [.6,1.08])b.beam([0,y,0],[0,y-.11,-3.2],.11,wood)
  b.beam([0,-.6,-3.1],[0,1.27,-3.1],.14,wood)
  const end=postRoad(s+3.1,side)
  j.ground.block(end.x,end.z,.18)
  for(let i=1;i<6;i++){const m=postRoad(s+i*.51,side);j.ground.block(m.x,m.z,.23)}
 }
 const x=(gate?1.94:.78)*k
 b.beam([x,high-.26,0],[x,high-.54,0],.022,brass)
 for(const y of [high-.53,high-.92])b.box(x,y,0,.35,.057,.35,0x48271d)
 for(const u of [-1,1])for(const v of [-1,1])b.box(x+.125*u,high-.73,.125*v,.026,.4,.026,brass)
 b.finish(root)
 if(gate){
  // An empty iron on the hook marks a safe return, including on later visits.
  b.beam([0,2.35,0],[0,2.35,.41],.041,brass)
  b.box(0,2.11,.31,.077,.5,.04,wood)
  for(const k of [-1,1])b.beam([0,1.89,.32],[k*.15,1.61,.32],.028,brass)
  b.box(0,1.61,.32,.35,.04,.11,brass)
 }
 const keepsake=gate?b.finish(root):undefined
 const light=new T.Mesh(new T.BoxGeometry(.244,.34,.244),new T.MeshBasicMaterial({color:0xffedaa}))
 light.position.set(x,high-.72,0);root.add(light)
 const halo=glow(root,map,x,high-.72,0,0xffad4c,gate?5:2.5)
 const pennant=new T.Group()
 pennant.position.set(k*.28,high-.29,0);root.add(pennant)
 const length=s===scarf?1.64:.96
 b.box(0,-length/2,0,.285,length,.036,green)
 for(const x of [-.122,.122])b.box(x,-length/2,0,.022,length,.042,cream)
 for(const f of [-1,1]){
  b.box(0,-length*.66,.026*f,.129,.129,.014,brass,0,0,.785)
  b.box(f*.082,-length-.061,0,.115,.18,.033,green,0,0,f*.23)
 }
 b.finish(pennant)
 return (h:RideState,t:number)=>{
  root.visible=distance(h,p)<105
  if(!root.visible)return
  const lit=!gate||j.wren.stage==='home'
  if(keepsake)keepsake.visible=lit
  light.material.color.setHex(lit?0xffedaa:0x51392e)
  halo.visible=lit;halo.material.opacity=.83+.1*Math.sin(4*t+s)
  pennant.rotation.x=(s===scarf?.33:.12)*Math.sin(2.74*t+s)+.14
  pennant.rotation.z=.08*Math.sin(t*1.3+s)
 }
}

export function mailArt(scene:T.Scene,j:Expedition,map:T.Texture,asset:Asset){
 const mare=mailMare(scene,j,asset,map)
 const stops=mailStops(scene,j,map)
 return {draw(h:RideState,t:number,safe:boolean){
  mare.draw(h,t);stops(h,t,safe)
 },dispose:mare.dispose}
}

export function mailStops(scene:T.Scene,j:Expedition,map:T.Texture){
 const nell=courier(scene,j.wren,map)
 const flags=[44,84,clearing+3,218,280,340,scarf,497,587,658,721,788,854,911,home]
  .map((s,i)=>post(scene,j,map,s,s===scarf||s===home||i%2===1?-3.97:3.97))
 const trough=postRoad(home+1.15,-1.95),y=land(trough.x,trough.z)
 const group=new T.Group(),b=new Batch()
 group.position.set(trough.x,y,trough.z);group.rotation.y=-trough.yaw;scene.add(group)
 b.box(0,.13,0,1.46,.37,.65,wood)
 for(const s of [-1,1]){
  b.box(0,.4,s*.31,1.61,.32,.093,wood)
  b.box(s*.76,.4,0,.09,.32,.65,wood)
  b.box(0,.56,s*.31,1.62,.039,.1,0xc78a54)
 }
 b.box(0,.505,0,1.46,.03,.56,0x509e9e)
 b.finish(group)
 const ripple=new T.Mesh(new T.RingGeometry(.88,1,28),new T.MeshBasicMaterial({color:0xc7ffea,transparent:true,depthWrite:false}))
 ripple.rotation.x=-Math.PI/2;ripple.position.set(0,.523,0);group.add(ripple)
 j.ground.block(trough.x,trough.z,.58,.8)
 const lamp=new T.PointLight(0xffb059,0,8,1.75)
 group.add(lamp)
 lamp.position.set(0,2.65,0)
 return (h:RideState,t:number,safe:boolean)=>{
  nell(t)
  for(const flag of flags)flag(h,t)
  group.visible=distance(h,trough)<94
  const wave=t*1.3%1
  ripple.visible=j.wren.drink>.93;ripple.material.opacity=(1-wave)*.7
  ripple.scale.setScalar(.055+.207*wave)
  lamp.visible=group.visible&&!safe&&j.wren.stage==='home'
  lamp.intensity=lamp.visible?12+Math.sin(4*t):0
 }
}
