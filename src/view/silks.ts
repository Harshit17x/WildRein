import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {riders} from '../race/opponent.ts'
import type {RideState} from '../ride/horse.ts'
import type {Entry} from '../race/rules.ts'
import {clamp,ease} from '../world/surface.ts'
import {paint} from './geometry.ts'
import {reinMotion} from './reinMotion.ts'
import {reinHand} from './reins.ts'

const up=new T.Vector3(0,1,0)
const skins=[0xbc8562,0x9e5035,0xc58558,0xffbc89,0x753b2a,0xe19b6b]
const hair=[0x4b3122,0x211315,0x4b2417,0xbb6127,0x221914,0x372124]
const boot=0x261b20,gold=0xebad54
// Rigid attachments share one dynamic matrix palette per rider. Curved profiles give
// the torso, helmet and folded clothing independent silhouettes without separate draws.
function uniform(id:number,low:boolean,articulated:boolean){
 const {silk,trim}=riders[id],skin=skins[id],thread=hair[id]
 const sphere=new T.BufferGeometry().copy(new T.SphereGeometry(1,low?7:12,low?4:7))
 const geo:T.BufferGeometry[]=[]
 let slot=0
 const part=(g:T.BufferGeometry,c:number,x=0,y=0,z=0,tilt=0,turn=0)=>{
  g.deleteAttribute('uv')
  if(tilt)g.rotateZ(tilt)
  if(turn)g.rotateX(turn)
  if(x||y||z)g.translate(x,y,z)
  g.setAttribute('joint',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(slot),1))
  geo.push(paint(g,c))
 }
 const ball=(c:number,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0,turn=0)=>
  part(sphere.clone().scale(w,h,d),c,x,y,z,tilt,turn)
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
 if(!low){
  shape(gold,[[.098,.158,.141],[.105,.158,.141]])
  shape(silk,[[.509,.1,.091],[.558,.087,.081]])
  part(new T.BoxGeometry(.059,.038,.017),gold,0,.067,-.143)
  for(const side of [-1,1]){
   ball(trim,side*.137,.458,.002,.061,.018,.099,side*-.25)
   ball(gold,side*.135,.474,-.022,.012,.008,.014)
   part(new T.BoxGeometry(.012,.075,.027),boot,side*.104,.071,.104)
  }
 }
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
 // A continuous cheek and jaw profile replaces intersecting facial spheres.
 shape(skin,[[-.035,.029,.035,-.063],[-.016,.067,.064,-.046],[.032,.084,.088,-.032],
  [.064,.096,.103,-.026],[.102,.098,.104,-.02],[.156,.091,.088,-.017],[.195,.062,.062,-.013]])
 ball(thread,0,.101,.031,.101,.114,.084)
 ball(skin,0,.059,-.127,.018,.028,.018)
 if(!low){
  ball(0x753c30,0,.023,-.121,.026,.003,.003)
  ball(0xb86752,0,.017,-.118,.019,.003,.004)
  ball(boot,0,-.031,-.052,.061,.009,.022)
 }
 for(const s of [-1,1]){
  ball(skin,.094*s,.053,.001,.016,.029,.021)
  if(!low){
   ball(boot,.089*s,.061,-.046,.008,.063,.009,0,.38)
   ball(boot,.073*s,.001,-.062,.007,.056,.009,s*-.66)
   ball(gold,.091*s,.032,-.058,.009,.01,.01)
   ball(thread,.038*s,.1,-.117,.024,.005,.008,s*.13)
   slot=20
   ball(0xeee1c9,.038*s,.078,-.119,.016,.006,.006)
   ball(0x332222,.038*s,.078,-.124,.008,.007,.005)
   ball(0xfff4da,.038*s-.002,.081,-.129,.0023,.0023,.002)
   slot=1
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
  ball(silk,0,.025,0,.063,.2,.064)
  if(!articulated)ball(boot,0,.98,0,.049,.168,.052)
  slot++;sleeve(pants,.105,.069);ball(pants,0,.114,0,.106,.223,.102);ball(pants,0,.88,0,.075,.185,.077)
  if(!low)sleeve(silk,.093,.09,.27,.32)
  slot++;sleeve(boot,.076,.044);ball(boot,0,.19,0,.076,.18,.074);sleeve(0x563523,.084,.083,.10,.22)
  if(!low)sleeve(gold,.084,.083,.103,.121)
  slot++;ball(boot,0,-.013,-.034,.048,.056,.125,0,.08)
  part(new T.BoxGeometry(.103,.02,.202),0x161217,0,-.045,-.039,0,.08)
  if(!low){
   part(new T.BoxGeometry(.089,.028,.061),boot,0,-.052,.028)
   ball(0x593524,0,-.01,-.103,.047,.038,.061)
   part(new T.BoxGeometry(.096,.008,.185),0x774327,0,-.035,-.036,0,.08)
  }
  if(articulated)continue // Player wears the articulated gloves and continuous reins.
  slot+=2 // skip the leathers and iron already on the mount
  sleeve(0x34201b,.009,.008)
  slot=s<0?18:19;sleeve(0x34201b,.008,.008)
 }
 return mergeGeometries(geo)
}
export function silks(root:T.Group,b:Record<string,T.Bone>,id:number,pace=false){
 const palette=Array.from({length:21},()=>new T.Matrix4())
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.customProgramCacheKey=()=>'silks-v1'
 mat.onBeforeCompile=shader=>{
  shader.uniforms.rig={value:palette}
  shader.vertexShader='attribute float joint;uniform mat4 rig[21];\n'+shader.vertexShader
   .replace('#include <beginnormal_vertex>','mat3 limb=mat3(rig[int(joint)]);vec3 objectNormal=normalize(limb*(normal/vec3(1.,max(0.00001,dot(limb[1],limb[1])),1.)));')
   .replace('#include <begin_vertex>','vec3 transformed=(rig[int(joint)]*vec4(position,1.)).xyz;')
 }
 const articulated=id===0&&!pace
 const far=uniform(id,true,articulated),near=pace?far:uniform(id,false,articulated)
 const mesh=new T.Mesh(near,mat)
 // The visible pose and the sunlight pass use the same limb transforms.
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 depth.onBeforeCompile=shader=>{
  shader.uniforms.rig={value:palette}
  shader.vertexShader='attribute float joint;uniform mat4 rig[21];\n'+shader.vertexShader
    .replace('#include <begin_vertex>','vec3 transformed=(rig[int(joint)]*vec4(position,1.)).xyz;')
 }
 mesh.customDepthMaterial=depth
 mesh.visible=id!==0
 mesh.name=riders[id].name+' • silks';mesh.frustumCulled=false;root.add(mesh)
 const action=reinMotion()
 const hands=articulated?[-1,1].map(side=>{
  const link=reinHand(side,true)
  link.dress(0,0xb1804e)
  mesh.add(link.grip,link.ribbon)
  return link
 }):undefined
 const back=new T.Vector3(0,0,1),loop=new T.Vector3()
 const tmp=new T.Object3D(),v=new T.Vector3(),inv=new T.Matrix4()
 const pts=Array.from({length:15},()=>new T.Vector3())
 const vec=(i:number,x:number,y:number,z:number)=>pts[i].set(x,y,z)
 function line(i:number,a:T.Vector3,b:T.Vector3,stretch=true){
  v.subVectors(b,a)
  tmp.position.copy(a);tmp.scale.set(1,stretch?v.length():1,1)
  tmp.quaternion.setFromUnitVectors(up,v.normalize());tmp.updateMatrix();palette[i].copy(tmp.matrix)
 }
 let glance=0,last=-1
 const elbowAxis=new T.Vector3(),pole=new T.Vector3()
 const eyelids=new T.Matrix4()
 function draw(h:RideState,t:number,all:Entry[]|undefined,e:Entry|undefined,low:boolean,motion=1,lookAtPartner?:number){
  mesh.geometry=low?far:near
  mesh.castShadow=!low
  inv.copy(root.matrixWorld).invert()
  const phase=h.cycle*Math.PI*2,absSpeed=Math.abs(h.speed),speed=clamp(absSpeed/12,0,1)
  const dt=last<0||t<last?1:Math.min(.12,t-last)
  last=t
  const air=h.grounded?0:clamp((4.5-h.vy)/9,0,1)
  const release=ease(air/.31)*(1-ease((air-.58)/.42))
  const fold=ease(h.duck)
  const spring=ease(h.gather/5)
  const shock=h.landing*Math.sin((.36-h.landing)*13)
  const race=action.update(h,t)
  const body=clamp(speed*(.57+id*.033)+race*.17+fold*.72+.29*release,0,1)
  const rise=Math.max(0,b.Spine.rotation.x)*(h.rear?1:0)
  const cadence=h.gait==='trot'||h.gait==='walk'?phase*2:phase
  const rhythm=speed*(1-release)
  const lean=-.46*rise-body*(.90+.39*fold)-.066+.042*rhythm*Math.sin(cadence+.36)+h.braking*.18+.051*spring-.083*release-.24*shock
  const bank=clamp(-h.turn*.26,-.19,.19)
  const seat=pts[0].setFromMatrixPosition(b.Saddle.matrixWorld).applyMatrix4(inv)
  loop.copy(seat);loop.z-=.19;loop.y+=.04
  const bob=.035*Math.sin(cadence-1.1)*rhythm
  seat.y+=.132+body*.068-bob*.58-.061*fold+.056*release-.014*spring-.075*shock+.052*rise
  seat.z-=.078*release
  seat.z+=.018*rise
  seat.z+=.03+.05*body+.026*Math.sin(phase)*speed
  seat.x+=.012*h.lead*Math.cos(phase)*speed
  palette[0].makeRotationFromEuler(tmp.rotation.set(lean,0,bank,'ZXY')).setPosition(seat)
  const neck=vec(1,0,.575,-.019).applyMatrix4(palette[0])
  const close=id&&e&&all?.find(r=>r!==e&&r.s>e.s-4&&r.s<e.s+.6&&Math.abs(e.d-r.d)<4.7)
  const look=lookAtPartner??(e&&close&&Math.sin(t*2+id)>.02?-Math.sign(close.d-e.d)*1.01:0)
  glance+=(look-glance)*(1-Math.exp(-7*dt))
  palette[1].makeRotationFromEuler(tmp.rotation.set(lean*.19+.022*Math.sin(t*2.1),glance-h.turn*.56,bank*.48,'YXZ')).setPosition(neck)
  const blink=Math.max(0,Math.cos(t*1.72+id*1.38+Math.sin(.89*t)*.33))**168
  eyelids.makeScale(1,1-.96*blink,1).setPosition(0,.078*.96*blink,0)
  palette[20].multiplyMatrices(palette[1],eyelids)
  const tie=vec(2,0,.056,.086).applyMatrix4(palette[1])
  line(2,tie,vec(3,.014*Math.sin(t*2.3)+.032*speed*Math.sin(t*5.5),-.27+.18*speed+.028*rhythm*Math.sin(phase-.6),.05+.25*speed+.04*body).add(tie),false)
  const scarf=vec(4,.038,.488,.056).applyMatrix4(palette[0])
  line(3,scarf,vec(5,.025+.016*Math.sin(t*2.1)+.05*speed*Math.sin(t*6.5),-.25+.21*speed+.022*speed*Math.cos(t*13),.035+.29*speed+.04*body).add(scarf),false)
  for(const side of [-1,1]){
   const n=side<0?4:11,suffix=side<0?'L':'R'
   const shoulder=vec(6,side*.181,.434,-.01).applyMatrix4(palette[0])
   const bit=pts[7].setFromMatrixPosition(b['Bit'+suffix].matrixWorld).applyMatrix4(inv)
   // Keep elbows behind the wrists while the shoulder moves above the saddle and clears the mane on rear.
   const p=action.sample(h,t,side,bit.y,motion)
   const hand=vec(8,side*(.214+.082*rise+.64*p.spread)+p.drift,
    1.81-fold*.116+.068*release+.52*rise+p.lift,
    -.48-.128*body+.51*rise-p.reach)
   elbowAxis.subVectors(hand,shoulder)
   const length=clamp(elbowAxis.length(),.16,.624)
   elbowAxis.normalize()
   hand.copy(shoulder).addScaledVector(elbowAxis,length)
   pole.set(side*.31,-1,.85)
   pole.addScaledVector(elbowAxis,-pole.dot(elbowAxis)).normalize()
   const along=(length*length+.31**2-.328**2)/(2*length)
   const elbow=pts[9].copy(shoulder).addScaledVector(elbowAxis,along)
    .addScaledVector(pole,Math.sqrt(Math.max(.0001,.31**2-along**2)))
   const hip=pts[10].copy(seat);hip.x+=side*.119
   const heel=pts[12].setFromMatrixPosition(b['Stirrup'+suffix].matrixWorld).applyMatrix4(inv)
   heel.x+=side*.029;heel.y-=.004;heel.z+=.054
   const knee=vec(11,side*.368+.5*seat.x,seat.y-.336+.038*body+bob*.38+.065*rise-.02*shock,
    seat.z-.303-.074*body-.02*rise+.048*release)
   line(n,shoulder,elbow);line(n+1,elbow,hand);line(n+2,hip,knee);line(n+3,knee,heel)
   palette[n+4].makeTranslation(heel.x,heel.y,heel.z)
   const rein=pts[14].copy(hand).lerp(bit,.51)
   rein.x=side*(.245-.034*speed+p.sway);rein.y-=.026+.41*p.slack
   line(n+6,hand,rein);line(side<0?18:19,rein,bit)
   if(hands){
    const link=hands[side<0?0:1],grip=link.grip
    grip.position.copy(hand)
    grip.quaternion.setFromUnitVectors(back,v.subVectors(elbow,hand).normalize())
    grip.rotateX(.45*p.pitch);grip.rotateY(side*(.12+.6*p.yaw));grip.rotateZ(side*p.roll)
    link.squeeze(p.fingers,p.pinch,p.little)
    link.shape(bit,loop,p.slack,p.sway)
   }
  }
 }
 // Match the stable's jacket and stitching. Cache vertex indices once so
 // changing kit doesn't rebuild the animated rider or recolour skin and tack.
 let outfit=-1
 const masks:number[][]=[[],[]]
 function dress(style:number,trim=0xb1804e){
  if(hands)for(const hand of hands)hand.dress(style,trim)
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
 return Object.assign(draw,{mesh,dress,palette,hands,dispose:()=>{near.dispose();if(far!==near)far.dispose();mat.dispose();depth.dispose()}})
}
