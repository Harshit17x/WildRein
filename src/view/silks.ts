import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {riders} from '../race/opponent.ts'
import type {RideState} from '../ride/horse.ts'
import type {Entry} from '../race/rules.ts'
import {clamp} from '../world/surface.ts'
import {paint} from './geometry.ts'

const up=new T.Vector3(0,1,0)
const skins=[0xbc8562,0x9e5035,0xc58558,0xffbc89,0x753b2a,0xe19b6b]
const hair=[0x4b3122,0x211315,0x4b2417,0xbb6127,0x221914,0x372124]
const boot=0x261b20,gold=0xebad54
// Rigid attachments share one dynamic matrix palette per rider. Curved profiles give
// the torso, helmet and folded clothing independent silhouettes without separate draws.
function uniform(id:number,low:boolean){
 const {silk,trim}=riders[id],skin=skins[id],thread=hair[id]
 const geo:T.BufferGeometry[]=[]
 let slot=0
 const part=(g:T.BufferGeometry,c:number,x=0,y=0,z=0,tilt=0,turn=0)=>{
  g.deleteAttribute('uv')
  g.rotateZ(tilt).rotateX(turn).translate(x,y,z)
  g.setAttribute('joint',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(slot),1))
  geo.push(paint(g,c))
 }
 const ball=(c:number,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0,turn=0)=>
  part(new T.SphereGeometry(1,low?7:12,low?4:7).scale(w,h,d),c,x,y,z,tilt,turn)
 function shape(c:number,rows:number[][],ox=0,oz=0){
  const p=[],ix=[],n=low?7:14
  for(const [h,w,d,z=0] of rows){
   for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n,k=p.length/3,j=i===n-1?k-n+1:k+1
    p.push(ox+w*Math.sin(a),h,oz+d*Math.cos(a)+z)
    if(k>=n)ix.push(k-n,j-n,k,j-n,j,k)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals()
  part(g,c)
 }
 function sleeve(c:number,w:number,w2:number,from=0,to=1){
  part(new T.CylinderGeometry(w2,w,to-from,low?6:10,1,true),c,0,(from+to)/2)
 }
 const pants=id===4?0xacab95:0xefe5ca
 // Racing jacket and collar. Back emblems remain legible all the way down the home straight.
 shape(silk,[[0,.13,.12],[.065,.154,.136],[.2,.138,.119],[.36,.182,.13,-.018],[.46,.195,.119],[.505,.115,.08],[.52,.064,.062]])
 shape(boot,[[.047,.157,.14],[.088,.156,.14]])
 shape(trim,[[.09,.156,.139],[.116,.157,.138]])
 shape(trim,[[.471,.152,.099],[.51,.105,.088],[.54,.093,.079]])
 if(id===2||id===5){
  part(new T.BoxGeometry(.137,.137,.012),trim,0,.328,.121,.785)
  part(new T.BoxGeometry(.084,.084,.014),silk,0,.328,.129,.785)
 }else if(id===1){
  for(const k of [-1,1])part(new T.BoxGeometry(.14,.037,.022),trim,.05*k,.316,.117,k*.87)
 }else if(id===3){
  for(const k of [-1,0,1])part(new T.BoxGeometry(.029,.18,.025),trim,k*.062,.314,.116)
 }else ball(trim,0,.317,.117,.08,.082,.016)
 if(!low){
  for(const s of [-1,1]){
   part(new T.BoxGeometry(.012,.33,.015),trim,s*.103,.282,.092,-s*.125)
   part(new T.BoxGeometry(.137,.029,.018),trim,s*.052,.193,.124,s*.36)
   part(new T.BoxGeometry(.12,.024,.022),trim,s*.052,.407,.1,-s*.37)
  }
  part(new T.BoxGeometry(.017,.32,.018),gold,0,.28,-.143)
  if(id!==1)ball(gold,0,.323,.14,.019,.02,.01)
 }
 ball(pants,0,.01,0,.162,.106,.121)
 slot=1
 ball(skin,0,-.046,.006,.062,.116,.063)
 ball(skin,0,.087,-.022,.098,.122,.105)
 ball(skin,0,.044,-.047,.088,.079,.079)
 ball(thread,0,.102,.014,.102,.115,.095)
 ball(skin,0,.062,-.119,.021,.032,.019)
 ball(skin,0,.012,-.067,.069,.048,.05)
 for(const s of [-1,1]){
  ball(skin,.091*s,.057,.001,.018,.033,.023)
  if(!low){
   ball(boot,.091*s,.039,-.043,.008,.079,.01,0,.35)
   ball(0xe4d8c9,.039*s,.083,-.117,.014,.0058,.006)
   ball(0x241613,.039*s,.083,-.121,.007,.006,.006)
   ball(thread,.039*s,.098,-.112,.023,.006,.009,s*.13)
   ball(0x793d30,0,.028,-.124,.028,.004,.004)
  }
 }
 shape(silk,[[.106,.112,.13],[.151,.119,.131],[.22,.094,.104],[.249,.054,.061],[.256,.001,.001]])
 shape(trim,[[.113,.116,.133],[.136,.12,.136]])
 ball(boot,0,.113,-.126,.111,.012,.075,0,.08)
 ball(trim,0,.258,0,.025,.011,.024)
 if(!low){
  for(const s of [-1,1]){
   ball(trim,.109*s,.18,0,.009,.025,.023)
   ball(gold,.096*s,.059,-.032,.005,.01,.009)
  }
  if(id===1||id===4)ball(trim,0,.149,.003,.027,.11,.137)
  if(id===5)ball(gold,0,.249,.024,.037,.028,.034)
  if(id===3)for(const x of [-1,1])ball(trim,x*.053,.175,-.006,.021,.077,.121)
  if(id===2)ball(thread,0,-.004,-.072,.068,.049,.051)
 }
 slot=2
 if(id%2){
  ball(thread,0,.04,0,.041,.055,.048)
  shape(thread,[[0,.046,.04],[.12,.04,.04],[.24,.029,.03],[.31,.011,.017]])
  if(!low)for(let i=0;i<8;i++){
   const r=.031-i*.0023
   ball(thread,i%2?.016:-.016,.11+.029*i,0,r,.029,r)
  }
  sleeve(trim,.042,.043,.065,.087)
 }else ball(thread,0,.027,0,.049,.05,.044)
 slot=3
 shape(trim,[[0,.045,.018],[.08,.041,.013],[.21+id*.015,.021,.006],[.275+id*.015,.002,.002]])
 for(const s of [-1,1]){
  slot=s===-1?4:11
  // Sleeves, riding gloves, breeches, calf boots, heels, stirrup leathers and reins.
  sleeve(silk,.083,.058)
  ball(silk,0,.035,0,.084,.224,.085)
  sleeve(trim,.078,.075,.29,.46)
  if(!low)sleeve(trim,.073,.072,.52,.58)
  slot++;sleeve(silk,.064,.042);sleeve(trim,.051,.047,.77,.85)
  ball(silk,0,.025,0,.063,.2,.064);ball(boot,0,.98,0,.049,.168,.052)
  slot++;sleeve(pants,.105,.069);ball(pants,0,.114,0,.106,.223,.102);ball(pants,0,.88,0,.075,.185,.077)
  if(!low)sleeve(silk,.093,.09,.27,.32)
  slot++;sleeve(boot,.076,.044);ball(boot,0,.19,0,.076,.18,.074);sleeve(0x563523,.084,.083,.10,.22)
  if(!low)sleeve(gold,.084,.083,.103,.121)
  slot++;ball(boot,0,-.013,-.034,.048,.056,.125,0,.08)
  part(new T.BoxGeometry(.103,.02,.202),0x161217,0,-.045,-.039,0,.08)
  part(new T.BoxGeometry(.132,.016,.04),gold,0,-.052,-.071)
  for(const side of [-1,1])part(new T.BoxGeometry(.009,.135,.015),gold,side*.059,.01,-.07,-side*.1)
  slot++;sleeve(0x52321b,.013,.014)
  slot++;sleeve(0x34201b,.009,.008)
  slot=s<0?18:19;sleeve(0x34201b,.008,.008)
 }
 return mergeGeometries(geo)
}
export function silks(root:T.Group,b:Record<string,T.Bone>,id:number){
 const palette=Array.from({length:20},()=>new T.Matrix4())
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.rig={value:palette}
  shader.vertexShader='attribute float joint;uniform mat4 rig[20];\n'+shader.vertexShader
   .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(mat3(rig[int(joint)])*normal);')
   .replace('#include <begin_vertex>','vec3 transformed=(rig[int(joint)]*vec4(position,1.)).xyz;')
 }
 const near=uniform(id,false),far=uniform(id,true)
 const mesh=new T.Mesh(near,mat)
 // The visible pose and the sunlight pass use the same limb transforms.
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 depth.onBeforeCompile=shader=>{
  shader.uniforms.rig={value:palette}
  shader.vertexShader='attribute float joint;uniform mat4 rig[20];\n'+shader.vertexShader
    .replace('#include <begin_vertex>','vec3 transformed=(rig[int(joint)]*vec4(position,1.)).xyz;')
 }
 mesh.customDepthMaterial=depth
 mesh.visible=id!==0
 mesh.name=riders[id].name+' • silks';mesh.frustumCulled=false;root.add(mesh)
 const tmp=new T.Object3D(),v=new T.Vector3(),inv=new T.Matrix4()
 const pts=Array.from({length:15},()=>new T.Vector3())
 const vec=(i:number,x:number,y:number,z:number)=>pts[i].set(x,y,z)
 function line(i:number,a:T.Vector3,b:T.Vector3,stretch=true){
  v.subVectors(b,a)
  tmp.position.copy(a);tmp.scale.set(1,stretch?v.length():1,1)
  tmp.quaternion.setFromUnitVectors(up,v.normalize());tmp.updateMatrix();palette[i].copy(tmp.matrix)
 }
 let glance=0
 function draw(h:RideState,t:number,all:Entry[]|undefined,e:Entry|undefined,low:boolean){
  mesh.geometry=low?far:near
  mesh.castShadow=!low
  inv.copy(root.matrixWorld).invert()
  const phase=h.cycle*Math.PI*2,speed=clamp(h.speed/12,0,1)
  const fold=!h.grounded?.97:h.duck
  const body=clamp(speed*(.57+id*.038)+(h.sprinting?.2:0)+fold*.7,0,1)
  const rise=Math.max(0,b.Spine.rotation.x)*(h.rear?1:0)
  const lean=-.07*rise-body*(.92+.29*fold)-.07+.041*speed*Math.sin(phase+.36)+h.braking*.18
  const bank=clamp(-h.turn*.26,-.19,.19)
  const seat=pts[0].setFromMatrixPosition(b.Saddle.matrixWorld).applyMatrix4(inv)
  const bob=.036*Math.sin(phase-1.1)*speed
  seat.y+=.134+body*.085-bob*.62-.092*fold-h.landing*.09
  seat.z-=.048*rise
  seat.z+=.03+.05*body+.026*Math.sin(phase)*speed
  seat.x+=.012*h.lead*Math.cos(phase)*speed
  palette[0].makeRotationFromEuler(tmp.rotation.set(lean,0,bank,'ZXY')).setPosition(seat)
  const neck=vec(1,0,.575,-.019).applyMatrix4(palette[0])
  const close=id&&e&&all?.find(r=>r!==e&&r.s>e.s-4&&r.s<e.s+.6&&Math.abs(e.d-r.d)<4.7)
  const look=e&&close&&Math.sin(t*2+id)>.02?-Math.sign(close.d-e.d)*1.01:0
  glance+=(look-glance)*.105
  palette[1].makeRotationFromEuler(tmp.rotation.set(lean*.19+.022*Math.sin(t*2.1),glance-h.turn*.56,bank*.48,'YXZ')).setPosition(neck)
  const tie=vec(2,0,.058,.088).applyMatrix4(palette[1])
  line(2,tie,vec(3,.04*Math.sin(t*5),-.26+.17*body+.034*Math.sin(phase-.6),.25*body+.13).add(tie),false)
  const scarf=vec(4,.065,.485,.071).applyMatrix4(palette[0])
  line(3,scarf,vec(5,.11+.065*Math.sin(t*6),-.19+.23*body+.035*Math.cos(t*14),.11+.31*speed).add(scarf),false)
  for(const side of [-1,1]){
   const n=side<0?4:11,suffix=side<0?'L':'R'
   const shoulder=vec(6,side*.181,.434,-.01).applyMatrix4(palette[0])
   const bit=pts[7].setFromMatrixPosition(b['Bit'+suffix].matrixWorld).applyMatrix4(inv)
   const hand=vec(8,side*.179,1.805+.042*Math.sin(phase-.38)-fold*.025,-.495-.08*body+.046*Math.sin(phase+.3)+side*h.turn*.078)
   if(h.rear){
    hand.z+=seat.z-.03+.04*rise
    hand.y=seat.y+.12+.39*rise
   }
   const elbow=pts[9].copy(shoulder).lerp(hand,.54)
   elbow.y-=.107+.045*body;elbow.z+=.053+.116*body;elbow.x+=side*.055
   const hip=pts[10].copy(seat);hip.x+=side*.119
   const knee=vec(11,side*.357,1.326+.03*body+bob*.48,-.303-.073*body)
   if(h.rear){
    knee.z=seat.z-.34
    knee.y=seat.y-.35+.10*rise
   }
   const heel=pts[12].setFromMatrixPosition(b['Stirrup'+suffix].matrixWorld).applyMatrix4(inv)
   heel.x=side*.397;heel.y+=.059;heel.z+=.072
   line(n,shoulder,elbow);line(n+1,elbow,hand);line(n+2,hip,knee);line(n+3,knee,heel)
   palette[n+4].makeTranslation(heel.x,heel.y,heel.z)
   line(n+5,vec(13,side*.337,seat.y-.18,h.rear?seat.z-.115:-.085),heel);const rein=pts[14].copy(hand).lerp(bit,.54)
   rein.x=side*.274;rein.y-=.038+.023*Math.sin(phase+.71*side)
   line(n+6,hand,rein);line(side<0?18:19,rein,bit)
  }
 }
 // Match the stable's jacket and stitching. Cache vertex indices once so
 // changing kit doesn't rebuild the animated rider or recolour skin and tack.
 let outfit=-1
 const masks:number[][]=[[],[]]
 function dress(style:number){
  if(style===outfit||id!==0)return
  const color=near.attributes.color
  if(outfit===-1){
   const c=new T.Color()
   for(let i=0;i<color.count;i++){
    const hex=c.fromBufferAttribute(color,i).getHex()
    if(hex===riders[0].silk)masks[0].push(i)
    if(hex===riders[0].trim)masks[1].push(i)
   }
  }
  outfit=style
  const colors=[[0x375753,0x9cbab2],[0xa65839,0xffbf61],[0x36468a,0xfce2a3]][style]
  colors.forEach((hex,k)=>{
   const c=new T.Color(hex)
   for(const i of masks[k])color.setXYZ(i,c.r,c.g,c.b)
  })
  color.needsUpdate=true
 }
 return Object.assign(draw,{mesh,dress})
}
