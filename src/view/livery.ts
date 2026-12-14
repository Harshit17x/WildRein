import * as T from 'three'
import {Batch} from './geometry.ts'
import type {mount} from './horse.ts'
import {tideCoat} from './tide.ts'
import {pigments,type Profile} from '../progress/profile.ts'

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
 for(const k of [-1,1])for(let i=0;i<5;i++){
  const x=.452*k,z=.14-.064*i
  b.box(x,-.18,z,.024,.042,.042,0xffc669,.785)
  b.box(x,-.23,z,.024,.014,.066,0xead7a5)
 }
 const trim=b.finish(saddle)
 b.add(new T.TorusGeometry(.035,.009,5,14),0xd5824d,.024,.061,0,1.47)
 const clasp=b.finish(mare.motion.b.Forelock)
 let previous=''
 return (p:Profile,id=p.mount,dye=p.dye,style=p.outfit)=>{
  const n=p.bonds[id].length
  const key=[id,dye,style,n,p.seals.includes(10)].join('/')
  if(key===previous)return
  previous=key
  for(const item of parts)item.mesh.geometry=item.base
  if(id===3&&!pearl)pearl=tideCoat(mare)
  pearl?.(id===3,p.seals.includes(10))
  const col=new T.Color()
  const accent=dye?pigments[dye]:[0x275d58,0xae6934,0x34548c][style]
  for(const {mesh,base,g,c,name} of parts){
   if(name!=='Felt'&&(id===3||id===0))continue
   const a=base.attributes.color,pos=base.attributes.position
   for(let i=0;i<c.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const lum=a.getX(i)*.61+a.getY(i)*.31+a.getZ(i)*.08
    if(name==='Felt')col.setHex(accent).multiplyScalar(.73+lum*1.3)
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
  mare.tack?.dress(style,dye?accent:id===1?0xffefd2:[0xb1804e,0xffb744,0xe8dfbd][style])
  tassel.visible=n>=5;trim.visible=n>=14||p.seals.includes(10);clasp.visible=id===2
 }
}
