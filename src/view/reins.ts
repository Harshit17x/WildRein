import * as T from 'three'
import {ridingGlove} from './glove.ts'
import {reinMotion} from './reinMotion.ts'
import type {RideState} from '../ride/horse.ts'
import {clamp,ease} from '../world/surface.ts'

// Both runs of the leather use one dynamic mesh. The long run meets the bit,
// the return folds under the thumb and hangs back over the saddle.
const rows=19,tailRows=12
export function reinHand(side:number,short=false){
 const glove=ridingGlove(side,short),grip=new T.Group()
 grip.add(glove.mesh)
 const g=new T.BufferGeometry(),indices:number[]=[]
 const attribute=new T.Float32BufferAttribute(new Float32Array((rows+tailRows)*12),3).setUsage(T.DynamicDrawUsage)
 const colors=new T.Float32BufferAttribute(new Float32Array((rows+tailRows)*12),3)
 for(let i=1;i<rows+tailRows;i++){
  if(i===rows)continue
  for(let j=0;j<3;j++){
   const k=i*4+j
   indices.push(k-4,k,k+1,k-4,k+1,k-3)
  }
 }
 g.setIndex(indices);g.setAttribute('position',attribute);g.setAttribute('color',colors)
 const ribbon=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.59}))
 ribbon.name='Leather rein';ribbon.castShadow=true;ribbon.frustumCulled=false
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3(),p=new T.Vector3()
 const edge=[-.011,-.007,-.002,.011]
 function row(i:number,t:number,x:number,y:number,z:number){
  const u=1-t
  p.copy(a).multiplyScalar(u*u*u).addScaledVector(b,3*t*u*u).addScaledVector(c,3*t*t*u).addScaledVector(d,t*t*t)
  for(let j=0;j<4;j++){
   const w=braid&&j>0&&j<3?(j===1?-.006:.006):edge[j]
   attribute.setXYZ(i*4+j,p.x+w*x*side,p.y+w*y,p.z+w*z)
  }
 }
 function shape(bit:T.Vector3,returnEnd:T.Vector3,slack:number,sway:number){
  // The strap leaves the fist below the ring finger. Curve it round the neck.
  grip.updateMatrix()
  a.copy(grip.position)
  // A loaded strap runs nearly straight. Preserve a short guided section
  // inside the fist, then let the free span sag under its own weight.
  const loose=clamp(slack,0,.26)
  b.set(side*.021,-.082,-.142).applyMatrix4(grip.matrix)
  p.copy(a).lerp(bit,.29)
  b.lerp(p,.76-.52*ease(loose/.12))
  b.y-=loose*.53
  c.copy(a).lerp(bit,.65)
  c.x+=side*(.055+.036*ease(loose/.1)+sway);c.y-=loose*1.23
  d.copy(bit)
  for(let i=0;i<rows;i++){
   const t=i/(rows-1),roll=.99+.73*t+sway*3
   row(i,t,Math.cos(roll),Math.sin(roll),-.51)
  }
  a.set(-side*.009,.021,-.041).applyMatrix4(grip.matrix)
  b.set(-side*.024,.064,-.043).applyMatrix4(grip.matrix)
  c.set(-side*.058,.068,-.029).applyMatrix4(grip.matrix)
  d.set(-side*.088,.038,.004).applyMatrix4(grip.matrix)
  for(let i=0;i<=4;i++)row(rows+i,i/4,.84,.52,0)
  a.copy(d)
  b.set(-side*.173,-.027,.076).applyMatrix4(grip.matrix)
  c.copy(returnEnd);c.x+=side*(.11-sway);c.y-=slack*.31
  d.copy(returnEnd)
  for(let i=1;i<=7;i++){
   const t=i/7
   row(rows+4+i,t,.84*(1-t),.52+.45*t,.22*t)
  }
  attribute.needsUpdate=true;g.computeVertexNormals()
 }
 const strip=[0x311a14,0,0,0x301611].map(hex=>new T.Color(hex))
 const color=new T.Color()
 let trim=-1,braid=false
 function paint(hex:number,flash=-1){
  trim=hex
  strip[1].setHex(hex).multiplyScalar(1.13);strip[2].setHex(hex).multiplyScalar(.48)
  for(let i=0;i<rows+tailRows;i++){
   const distance=i<rows?i/(rows-1):0
   const shine=flash<0?0:Math.exp(-(((distance-flash)/.14)**2))*.82*Math.sin(Math.PI*flash)
   for(let j=0;j<4;j++){
    color.copy(strip[j])
    if(braid&&(j===1||j===2)){
     if((i+j)%2===0)color.lerp(highlight,.67)
     else color.multiplyScalar(.54)
    }
    color.lerp(highlight,shine)
    colors.setXYZ(i*4+j,color.r,color.g,color.b)
   }
  }
  colors.needsUpdate=true
 }
 function dress(style:number,hex:number,braided=false,wear=false){
  glove.dress(style,wear)
  if(trim!==hex||braid!==braided){braid=braided;paint(hex)}
 }
 return {grip,ribbon,side,g,attribute,shape,dress,paint,squeeze:glove.squeeze}
}
const highlight=new T.Color(0xffefbd)

export function reins(root:T.Group,b:Record<string,T.Bone>){
 const action=reinMotion()
 const end=new T.Vector3(),hand=new T.Vector3(),loop=new T.Vector3(),inv=new T.Matrix4()
 const links=[-1,1].map(side=>{
  const name=side<0?'L':'R',link=reinHand(side)
  root.add(link.grip,link.ribbon)
  return {...link,bit:b['Bit'+name],socket:b['Hand'+name]}
 })
 let trim=0xb1804e,fitStart=-1,fitTrim=trim
 function dress(outfit:number,hex:number,braided=false,wear=false){
  trim=hex
  for(const link of links)link.dress(outfit,trim,braided,wear)
 }
 function fit(color:number,time:number){fitStart=time;fitTrim=color}
 function cancelFit(){
  if(fitStart<0)return
  fitStart=-1
  for(const link of links)link.paint(trim)
 }
 dress(0,trim)
 function pose(h:RideState,time:number,motion:number,low:number,fov=62){
  if(!links[0].grip.visible)return
  inv.copy(root.matrixWorld).invert()
  const elapsed=(time-fitStart)/.42
  if(elapsed>1||elapsed<0)cancelFit()
  const race=action.update(h,time)
  const tuck=ease(h.duck),narrow=clamp((62-fov)/12,0,1)
  loop.set(.016*h.turn,1.55-.12*tuck-.04*low,-.43-.04*race+.03*h.braking)
  for(const link of links){
   const {side,grip,bit,socket}=link
   hand.setFromMatrixPosition(socket.matrixWorld).applyMatrix4(inv)
   end.setFromMatrixPosition(bit.matrixWorld).applyMatrix4(inv)
   const p=action.sample(h,time,side,end.y,motion,low)
   const pat=side<0&&h.petTick>0?Math.sin(Math.min(1,h.petTick/48)*Math.PI):0
   const patTap=pat>0?Math.sin(h.petTick*.42)*.032*pat:0
   grip.position.set(
    side*(.314+p.spread+.084*tuck)+p.drift+(pat*.20),
    1.887+.096*narrow-.172*low-.3*tuck+p.lift+.12*(hand.y-1.762)-pat*.14+patTap,
    -.82-.123*tuck-p.reach-pat*.24)
   grip.rotation.set(.24+p.pitch+pat*.38,side*(.79+p.yaw)-pat*.5,side*(.1+p.roll)+pat*.45,'YXZ')
   link.squeeze(p.fingers,p.pinch,p.little,p.flex)
   link.shape(end,loop,p.slack,p.sway)
   if(fitStart>=0)link.paint(fitTrim,elapsed)
  }
 }
 return {links,pose,dress,fit,cancelFit}
}
