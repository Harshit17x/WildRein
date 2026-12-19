import * as T from 'three'
import {Batch} from './geometry.ts'
import type {mount} from './horse.ts'
import {tideCoat} from './tide.ts'
import {bit} from '../progress/cup.ts'
import {riders} from '../race/opponent.ts'
import {thread} from '../progress/journal.ts'
import {pigments,type Profile} from '../progress/profile.ts'

export const reinTrim=(style:number,dye:number,id:number)=>dye?pigments[dye]:id===1?0xffefd2:[0xb1804e,0xffb744,0xe8dfbd][style]

// One rig and immutable base attributes. Only the colour stream varies.
export function livery(mare:ReturnType<typeof mount>){
 const parts:{mesh:T.SkinnedMesh,base:T.BufferGeometry,g:T.BufferGeometry,c:T.BufferAttribute,name:string}[]=[]
 mare.model.traverse(mesh=>{
  if(!(mesh instanceof T.SkinnedMesh))return
  const name=mesh.material.name
  if(!['Hide','Hair','Felt','Leather'].includes(name))return
  const base=mesh.geometry,g=new T.BufferGeometry()
  g.setIndex(base.index)
  for(const k of Object.keys(base.attributes))g.setAttribute(k,base.attributes[k])
  const c=new T.Float32BufferAttribute(new Float32Array(base.attributes.position.count*3),3)
  g.setAttribute('color',c)
  parts.push({mesh,base,g,c,name})
 })
 let pearl:ReturnType<typeof tideCoat>|undefined
 const b=new Batch(),saddle=mare.motion.b.Saddle
 for(const k of [-1,1]){
  for(let i=0;i<6;i++)b.beam([k*.435,-.12,.21],[k*(.47+.012*Math.sin(i)), -.31,.205+.013*i],.013,i%2?0xffcf65:0xb84229,.005)
  b.add(new T.IcosahedronGeometry(.031),0xffc462,k*.435,-.121,.217)
 }
 const tassel=b.finish(saddle)
 for(const k of [-1,1]){
  b.box(k*.427,-.193,-.115,.038,.36,.54,0x105166)
  for(const z of [-.33,-.11,.11]){
   b.box(k*.451,-.213,z,.02,.129,.129,0xffc046,.785)
   b.beam([k*.431,-.354,z],[k*.445,-.49,z],.024,0xffb435,.008)
  }
 }
 const cloth=b.finish(saddle)
 cloth.visible=false;cloth.name='Caravan sun cloth'
 // A three-fold tail behind each saddle bag leaves the Valley rosette visible.
 for(const side of [-1,1])for(let fold=-1;fold<=1;fold++){
  const x=side*(.403-.009*Math.abs(fold)),z=.55+fold*.058
  b.box(x,-.15,z,.023,.32,.058,0xffffff,fold*.12)
  b.box(x+side*.006,-.246,z+fold*.011,.025,.022,.06,0xfec661,fold*.12)
  b.box(x+side*.006,-.06,z,.025,.03,.041,0x6c4432,.785)
 }
 const cupSilk=b.finish(saddle,false),silkBase=cupSilk.geometry.attributes.color.array.slice()
 cupSilk.name='Three Silks'
 for(const k of [-1,1])for(let i=0;i<5;i++){
  const x=.452*k,z=.14-.064*i
  b.box(x,-.18,z,.024,.042,.042,0xffc669,.785)
  b.box(x,-.23,z,.024,.014,.066,0xead7a5)
 }
 const trim=b.finish(saddle)
 // Twin folded ribbons sit just behind the saddle flaps. Both share a draw.
 for(const side of [-1,1]){
  for(const v of [-1,1])b.box(side*.429,-.237,.292+v*.047,.016,.25,.073,0xffffff,-v*.21)
  b.add(new T.CylinderGeometry(.086,.086,.022,14),0xffffff,side*.427,-.107,.292,0,0,Math.PI/2)
  b.add(new T.CylinderGeometry(.046,.046,.026,8),0xffdc82,side*.437,-.107,.292,0,0,Math.PI/2)
 }
 const ribbon=b.finish(saddle,false)
 ribbon.name='Valley ribbon'
 const baseThread=ribbon.geometry.attributes.color.array.slice()
 b.add(new T.TorusGeometry(.035,.009,5,14),0xd5824d,.024,.061,0,1.47)
 const clasp=b.finish(mare.motion.b.Forelock)
 // Atelier Forelock braid ribbon (visible directly in first-person riding view!)
 const fb=new Batch()
 fb.add(new T.TorusGeometry(.044,.012,6,14),0xffffff,0,.055,.01,1.35)
 fb.box(-.022,-.02,.042,.015,.11,.026,0xffffff,-.24)
 fb.box(.022,-.02,.042,.015,.11,.026,0xffffff,.24)
 const foreBraid=fb.finish(mare.motion.b.Forelock,false)
 foreBraid.visible=false;foreBraid.name='Atelier braid'
 const foreBraidBase=foreBraid.geometry.attributes.color.array.slice()
 // Atelier Pommel charm hanging beside the front arch (visible in cockpit & barn!)
 const ch=new Batch()
 ch.beam([0,.11,-.28],[0,.03,-.31],.008,0xe6bd6c,.004)
 ch.add(new T.OctahedronGeometry(.048,0),0xffffff,0,.005,-.31,0,.78)
 ch.add(new T.TorusGeometry(.034,.007,6,12),0xffdf8d,0,.045,-.30,1.5)
 const pommelCharm=ch.finish(saddle,false)
 pommelCharm.visible=false;pommelCharm.name='Atelier charm'
 const pommelBase=pommelCharm.geometry.attributes.color.array.slice()
 const cuffMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})
 const cuffSegments=18
 const cuffSeamGeom=new T.PlaneGeometry(1,1,1,cuffSegments)
 const cuffPos=cuffSeamGeom.getAttribute('position') as T.BufferAttribute
 const cuffCol=new T.Float32BufferAttribute(new Float32Array(cuffPos.count*3),3)
 cuffSeamGeom.setAttribute('color',cuffCol)
 const reinSeamGeom=new T.PlaneGeometry(1,1,1,cuffSegments)
 const reinPos=reinSeamGeom.getAttribute('position') as T.BufferAttribute
 const reinCol=new T.Float32BufferAttribute(new Float32Array(reinPos.count*3),3)
 reinSeamGeom.setAttribute('color',reinCol)
 const cuffMeshes=[-1,1].map(k=>{
  const m=new T.Mesh(cuffSeamGeom,cuffMat)
  m.visible=false;m.frustumCulled=false;m.scale.x=k
  saddle.add(m)
  return m
 })
 const reinMeshes=[-1,1].map(k=>{
  const m=new T.Mesh(reinSeamGeom,cuffMat)
  m.visible=false;m.frustumCulled=false
  mare.root.add(m)
  return {m,k,bit:k<0?mare.motion.b.BitL:mare.motion.b.BitR}
 })
 const reinInv=new T.Matrix4(),pA=new T.Vector3(),pB=new T.Vector3()
 let previous='',fitStart=-1,fitTrim=0xffe190,fitAllowed=true
 function hideFit(){
  for(const m of cuffMeshes)m.visible=false
  for(const r of reinMeshes)r.m.visible=false
 }
 function fit(style:number,dye:number,nowSeconds:number){
  fitTrim=dye?pigments[dye]:[0x9cbab2,0xffbf61,0xe8dfbd][style]
  fitStart=nowSeconds
  mare.tack?.fit(fitTrim,nowSeconds)
 }
 function cancelFit(){
  fitStart=-1
  hideFit()
  mare.tack?.cancelFit()
 }
 function step(nowSeconds:number,allowed=true){
  fitAllowed=allowed
  if(fitStart<0||!fitAllowed){
   if(fitStart>=0&&!fitAllowed)cancelFit()
   return
  }
  const u=(nowSeconds-fitStart)/.42
  if(u>1||u<0){
   fitStart=-1;hideFit()
   return
  }
  const c0=new T.Color(fitTrim).lerp(new T.Color(0xfff7dc),.55)
  for(let i=0;i<=cuffSegments;i++){
   const t=i/cuffSegments,d=(t-u)/.14
   const k=Math.exp(-(d*d))*Math.sin(Math.min(1,u)*Math.PI)
   const z=.23-.44*t,y=-.208+.015*Math.sin(t*Math.PI)
   cuffPos.setXYZ(i*2,.448,y+.006,z)
   cuffPos.setXYZ(i*2+1,.456,y-.008,z)
   cuffCol.setXYZ(i*2,c0.r*k,c0.g*k,c0.b*k)
   cuffCol.setXYZ(i*2+1,c0.r*k,c0.g*k,c0.b*k)
   reinCol.setXYZ(i*2,c0.r*k,c0.g*k,c0.b*k)
   reinCol.setXYZ(i*2+1,c0.r*k,c0.g*k,c0.b*k)
  }
  cuffPos.needsUpdate=true;cuffCol.needsUpdate=true
  reinCol.needsUpdate=true
  for(const m of cuffMeshes)m.visible=true
  mare.root.updateMatrixWorld(true)
  reinInv.copy(mare.root.matrixWorld).invert()
  for(const {m,k,bit} of reinMeshes){
   m.visible=true
   pA.setFromMatrixPosition(bit.matrixWorld).applyMatrix4(reinInv)
   pB.set(k*.24,.04,.16).applyMatrix4(saddle.matrixWorld).applyMatrix4(reinInv)
   for(let i=0;i<=cuffSegments;i++){
    const t=i/cuffSegments,sag=-.045*4*t*(1-t)
    const x=T.MathUtils.lerp(pA.x,pB.x,t)+k*.035*Math.sin(t*Math.PI)
    const y=T.MathUtils.lerp(pA.y,pB.y,t)+sag
    const z=T.MathUtils.lerp(pA.z,pB.z,t)
    reinPos.setXYZ(i*2,x,y+.006,z)
    reinPos.setXYZ(i*2+1,x+k*.006,y-.006,z)
   }
   reinPos.needsUpdate=true
  }
 }
 const apply=(p:Profile,id=p.mount,dye=p.dye,style=p.outfit,phantom=false,bone=false)=>{
  const n=p.bonds[id].length,at=p.atelier,mud=p.care?.mud??0
  const key=[p.sun?.wear,bone,phantom,id,dye,style,n,p.seals.includes(10),p.book.ribbon,p.delivery?.wear,p.cup?.wear,p.cup?.gold,at?.bridle??0,at?.charm??0,at?.braid??0,Math.round(mud/20)].join('/')
  if(key===previous)return
  previous=key
  cloth.visible=!!p.sun?.wear
  for(const item of parts)item.mesh.geometry=item.base
  if(!bone&&!phantom&&id===3&&!pearl)pearl=tideCoat(mare)
  pearl?.(!bone&&!phantom&&id===3,p.seals.includes(10))
  const col=new T.Color(),phantomRoots=new T.Color(0x203555)
  const wear=p.cup?.wear??0
  cupSilk.visible=!!wear
  if(wear){
   const attr=cupSilk.geometry.attributes.color,braid=p.cup!.gold&bit(wear)
   for(let i=0;i<attr.count;i++){
    col.setHex(silkBase[3*i+2]>.99?riders[wear].silk:silkBase[3*i]>.8?(braid?0xffcc52:riders[wear].trim):0x6c4432)
    attr.setXYZ(i,col.r,col.g,col.b)
   }
   attr.needsUpdate=true
  }
  ribbon.visible=p.book.ribbon>=0
  if(ribbon.visible){
   col.setHex(thread[p.book.ribbon])
   const attr=ribbon.geometry.attributes.color
   for(let i=0;i<attr.count;i++)if(baseThread[i*3+2]>.99)attr.setXYZ(i,col.r,col.g,col.b)
   attr.needsUpdate=true
  }
  const accent=p.sun?.wear?0x156079:dye?pigments[dye]:[0x275d58,0xae6934,0x34548c][style]
  for(const {mesh,base,g,c,name} of parts){
   if(!bone&&!phantom&&name!=='Felt'&&(id===3||id===0))continue
   const a=base.attributes.color,pos=base.attributes.position
   for(let i=0;i<c.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const lum=a.getX(i)*.61+a.getY(i)*.31+a.getZ(i)*.08
    if(name==='Felt')col.setHex(accent).multiplyScalar(.73+lum*1.3)
    else if(bone&&name==='Hair')col.setHex(0xadf7ff).multiplyScalar(.79+lum*2.8)
    else if(bone&&name==='Hide'){
     const mask=y>1.22&&z< -1.22&&Math.abs(x)<.094+.028*Math.cos(18*y)
     const ribs=Math.abs(z)<.53&&y>.72&&y<1.38&&Math.abs(x)>.24&&Math.cos(z*34-y*3.8)>.67
     col.setHex(y<.36||mask||ribs?0xffedcf:0x32304f).multiplyScalar(.6+lum*2.6)
    }
    else if(phantom&&name==='Hair')col.setHex(0x63f8dc).lerp(phantomRoots,Math.min(1,Math.abs(x)*3.5)).multiplyScalar(.46+lum*3)
    else if(phantom&&name==='Hide')col.setHex(y<.19||z< -1.25&&Math.abs(x)<.041?0x8affde:0x192943).multiplyScalar(.4+lum*3.1)
    else if(name==='Leather')col.setHex(id===2?0x472730:0x694032).multiplyScalar(.42+lum*2.9)
    else if(name==='Hair')col.setHex(id===2?0x151422:0xdbc7a8).multiplyScalar(.54+lum*4.7)
    else{
     const blaze=id===2&&y>1.32&&z< -1.22&&Math.abs(x)<.033
     col.setHex(id===1||blaze?0xfaf4e6:0x272536).multiplyScalar((id===1?.33:.29)+lum*(id===1?1.48:3.35))
     if(y<.19||z< -1.55)col.multiplyScalar(.56)
    }
    c.setXYZ(i,col.r,col.g,col.b)
   }
   c.needsUpdate=true;mesh.geometry=g
  }
  const bridleHex=[0,0xf2c162,0x63d6ce,0xdde7f7][at?.bridle??0]
  mare.tack?.dress(style,bridleHex||reinTrim(style,dye,id),n>=14||(at?.bridle??0)>0,p.delivery?.wear)
  const braidHex=[0,0xc83e2b,0x3fa986,0xffc34d][at?.braid??0]
  foreBraid.visible=!!braidHex
  if(braidHex){
   col.setHex(braidHex)
   const attr=foreBraid.geometry.attributes.color
   for(let i=0;i<attr.count;i++){
    const lum=foreBraidBase[i*3]*.6+foreBraidBase[i*3+1]*.3+foreBraidBase[i*3+2]*.1
    attr.setXYZ(i,col.r*(.55+.5*lum),col.g*(.55+.5*lum),col.b*(.55+.5*lum))
   }
   attr.needsUpdate=true
  }
  const charmHex=[0,0xd79b4e,0x5fd9d2,0xffca5c,0xc9a9ff][at?.charm??0]
  pommelCharm.visible=!!charmHex
  if(charmHex){
   col.setHex(charmHex)
   const attr=pommelCharm.geometry.attributes.color
   for(let i=0;i<attr.count;i++){
    const bright=pommelBase[i*3]>.95&&pommelBase[i*3+1]>.95&&pommelBase[i*3+2]>.95
    attr.setXYZ(i,bright?col.r:pommelBase[i*3],bright?col.g:pommelBase[i*3+1],bright?col.b:pommelBase[i*3+2])
   }
   attr.needsUpdate=true
  }
  tassel.visible=n>=5;trim.visible=n>=14||p.seals.includes(10);clasp.visible=id===2
 }
 return Object.assign(apply,{fit,cancel:cancelFit,step})
}
