import * as T from 'three'
import {randomSource} from '../view/geometry.ts'
import {channel,depth,launch} from './rain.ts'

// One strip follows the actual horse collision surface. The crest and the
// spray share the distance used for the race, including after the finish.
export function current(root:T.Group,map:T.Texture){
 const width=24,length=108,cols=width+1
 const geom=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(3*cols*(length+1)),3)
 const col=new T.BufferAttribute(new Float32Array(pos.array.length),3)
 const ix:number[]=[]
 for(let j=1;j<=length;j++)for(let i=1;i<cols;i++){
  const v=j*cols+i
  ix.push(v-cols-1,v-cols,v,v-cols-1,v,v-1)
 }
 geom.setAttribute('position',pos);geom.setAttribute('color',col);geom.setIndex(ix)
 const sheet=new T.Mesh(geom,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.77,depthWrite:false,side:T.DoubleSide}))
 sheet.frustumCulled=false;root.add(sheet)
 const r=randomSource(922)
 const drops=Array.from({length:510},()=>[r(),r(),r()])
 const spray=new T.BufferGeometry(),particles=new T.BufferAttribute(new Float32Array(drops.length*3),3)
 spray.setAttribute('position',particles)
 const mist=new T.Points(spray,new T.PointsMaterial({color:0xc1ffff,size:.42,map,transparent:true,depthWrite:false,opacity:.81}))
 mist.frustumCulled=false;root.add(mist)
 return (s:number,f:number,t:number)=>{
  const end=Math.min(521,s+88,f),start=Math.max(launch,s-22)
  sheet.visible=end>start
  mist.visible=Math.abs(f-s)<90&&f>launch&&f<521
  if(!sheet.visible)return
  for(let j=0;j<=length;j++){
   const a=end-(end-start)*(1-j/length)**1.52
   const x=channel(a),y=depth(a),v=f-a
   for(let i=0;i<cols;i++){
    const u=(i/width-.5)*10.52,index=j*cols+i
    const curl=Math.sin(u*1.91+t*3.2)+.46*Math.cos(u*5.72+t*4.65)
    const peak=Math.exp(-((v-.75-.44*curl)**2)*1.55)
    const ripple=Math.cos(v*2.88+t*4+curl)*.028+Math.sin(v*1.43+u*.8)*.026
    const foam=Math.min(1,peak*(.88+.22*curl)+Math.max(0,ripple-.026)*7)
    pos.setXYZ(index,x+u,y+.165+ripple+peak*(.48+curl*.15),-a)
    col.setXYZ(index,.012+.59*foam,.27+.68*foam+ripple,.39+.59*foam+ripple)
   }
  }
  pos.needsUpdate=col.needsUpdate=true
  if(!mist.visible)return
  drops.forEach(([p,k,w],i)=>{
   const v=(p+t*1.63)%1
   particles.setXYZ(i,channel(f)+(k-.5)*10,depth(f)+.3+v*(1-v)*w*4.64,-f+v*2+p*.7)
  })
  particles.needsUpdate=true
 }
}
export function falls(root:T.Group,map:T.Texture){
 const b=new T.BufferGeometry(),r=randomSource(41)
 const pos=new T.BufferAttribute(new Float32Array(3*850),3)
 b.setAttribute('position',pos)
 const drops=new T.Points(b,new T.PointsMaterial({size:.39,map,color:0xc4ffff,opacity:.87,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 drops.frustumCulled=false;root.add(drops)
 const list=Array.from({length:pos.count},(_,i)=>[i%9-4,r(),r(),r()])
 return (s:number,t:number)=>{
  drops.visible=s>415
  if(!drops.visible)return
  list.forEach(([k,a,d,p],i)=>{
   const u=k*1.85,z=-524+.087*u*u,h=7.55-.44*Math.abs(u)
   const f=(a+t*(.65+.18*p))%1
   pos.setXYZ(i,u+(d-.5)*1.12,depth(-z)+h*(1-f*f)+.14,z+1.25+.61*f*p)
  })
  pos.needsUpdate=true
 }
}
