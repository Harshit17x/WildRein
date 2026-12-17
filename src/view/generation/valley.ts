import {structures} from '../valley/landmarks.ts'
import * as T from 'three'
import {B,F,roadDistance,halfDeck,trailX,trailWidth,ease,terrain,terrainRow,trees,overhead} from '../../world/surface.ts'
import {cellIds,columns,bypass,chunk} from '../../world/land.ts'
import {Batch,meshGeometry,randomSource} from '../geometry.ts'
import {herbs,woodland,margin,seed,type Patch} from '../../world/planting.ts'
import {pack,cards,type Cards} from './buffers.ts'

export function trails(){
 const strips=[]
 const rand=randomSource(19)
 const moss=new T.Color(0x5c803c),hay=new T.Color(0xbac350),blue=new T.Color(0x437762)
 for(const id of cellIds){
  const p:number[]=[],c:number[]=[],idx:number[]=[],uv:number[]=[]
  const color=new T.Color()
  const stops=Array.from({length:chunk+1},(_,j)=>id*chunk+j)
  if(id===-1)stops.unshift(-360,-260,-170,-122,-95,-75)
  if(id===5)stops.push(404,424,465,530,620,698)
  for(const edge of [B-halfDeck,B+halfDeck])if(edge>stops[0]&&edge<stops.at(-1)!)stops.push(edge)
  stops.sort((a,b)=>a-b)
  for(const s of stops){
   const line=columns(s),center=trailX(s),width=trailWidth(s),offset=bypass(s),near=ease((33-Math.abs(s-F))/11)
   for(const [j,[x,y,z]] of line.entries()){
    const side=x-center,d=Math.abs(side),k=p.length/3,n=line.length
    const mound=ease((d-32)/93)
    const ridge=mound*(3*Math.sin(x*.064+z*.051)+3*Math.sin(z*.053-x*.027)+3*Math.cos(x*.09))
    p.push(x,y+ridge*ease((d-70)/67)*ease((Math.abs(s-B)-halfDeck)/30),z)
    const v=.41+.17*Math.sin(.23*x+.041*s)+.21*Math.sin(x*.12-s*.34)+.25*rand()
    color.copy(moss).lerp(hay,v).lerp(blue,.73*mound).multiplyScalar(1-.3*mound)
    c.push(color.r,color.g,color.b)
    uv.push(s>=0&&s<248?d:roadDistance(x,s),width,offset,near)
    if(j&&k>=n)idx.push(k-n-1,k-n,k,k-n-1,k,k-1)
   }
  }
  const geometry=meshGeometry(p,c,idx)
  geometry.setAttribute('track',new T.Float32BufferAttribute(uv,4))
  // Share normals across chunk boundaries as well as positions.
  const normals=geometry.attributes.normal
  const v=new T.Vector3(),rowLength=p.length/stops.length
  for(let j=0;j<stops.length;j++){
   const s=stops[j],cx=trailX(s),same=terrainRow(s),north=terrainRow(s+.3),south=terrainRow(s-.3)
   for(let i=j*rowLength;i<(j+1)*rowLength;i+=3){
    const x=p[i]
    if(Math.abs(x-cx)>70)continue
    v.set(same(x-.3)-same(x+.3),.6,north(x)-south(x)).normalize()
    normals.setXYZ(i/3,v.x,v.y,v.z)
   }
  }
  strips.push(pack(geometry))
 }
 return strips
}

const holder=new T.Object3D(),tilt=Math.sin(.03),rise=Math.cos(.03)
// Separate bounds for each batch let Three skip fields behind the camera.
export function cluster(rows:Patch[],distance=0,twice=false,canopy=false){
 const count=rows.length*(twice?2:1),variation=new Float32Array(count*3)
 const matrices=new Float32Array(count*16)
 let i=0
 for(const [x,s,cell,w,h,l] of rows){
  const angle=(Math.sin(x*57+s*137)*973.13)%Math.PI
  const y=canopy?l:terrain(x,-s)-Math.min(h>3?1.1:.16,h*.14)
  for(let plane=0;plane<(twice?2:1);plane++){
   if(canopy){
    holder.position.set(x,y,-s)
    holder.rotation.set(Math.sin(angle*3.4)*.38,angle,Math.cos(angle)*.28,'YXZ')
    holder.scale.set(w,h,1)
    holder.updateMatrix();holder.matrix.toArray(matrices,i*16)
   }else{
    // YXZ with fixed pitch and zero roll for crossed grass cards.
    const j=i*16,a=angle+plane*1.57,sn=Math.sin(a),cs=Math.cos(a)
    matrices[j]=cs*w;matrices[j+2]=-sn*w
    matrices[j+4]=sn*tilt*h;matrices[j+5]=rise*h;matrices[j+6]=cs*tilt*h
    matrices[j+8]=sn*rise;matrices[j+9]=-tilt;matrices[j+10]=cs*rise
    matrices[j+12]=x;matrices[j+13]=y;matrices[j+14]=-s;matrices[j+15]=1
   }
   variation[i*3]=cell;variation[i*3+1]=canopy?.55+Math.sin(x*21)*.19+(y-terrain(x,-s))*.055:l
   variation[i*3+2]=distance
   i++
  }
 }
 return cards(matrices,variation,1)
}

export type ValleyData=ReturnType<typeof vegetation>&{strips:ReturnType<typeof trails>}
export function vegetation(){
 const rand=seed(1203),forestGroups:Cards[]=[],canopies:Cards[]=[]
 const forest=woodland()
 for(let band=-2;band<7;band++){
  const items=forest.filter(row=>Math.floor(row[1]/72)===band)
  if(items.length)forestGroups.push(cluster(items,0,true))
 }
 const lower=margin()
 const verges=cellIds.map(id=>cluster(lower.filter(r=>Math.floor(r[1]/chunk)===id),136,true))
 const detail=cellIds.map(id=>cluster(herbs(id,false),84,true))
 // Swept woody limbs, exposed roots and intersecting leaf sprays with radial variation.
 const trunk=new Batch(),leaves:Patch[]=[]
 const bark=[0x46301e,0x54402d,0x715238,0x493422]
 function oak(x:number,z:number,r:number,main:boolean){
  const y=terrain(x,z)
  const limb=(a:number[],b:number[],width:number,end:number)=>{
   const p=(t:number[])=>[x+r*t[0],y+r*t[1],z+r*t[2]]
   trunk.beam(p(a),p(b),width*r,bark[Math.floor(rand()*4)],end*r)
  }
  const mid=[.45,2.62,.1],crotch=[-.08,4.3,-.23]
  // Taper the bole in continuous, twisting sections so the trunk meets its roots.
  const rings=[[0,-.47,0,1.06],[0,.14,0,.83],[.056,.56,.02,.69],
   [.12,1.09,.06,.62],[.28,1.72,.09,.57],[.43,2.43,.1,.59],
   [.38,2.94,.057,.55],[.14,3.48,-.07,.51],[-.08,4.29,-.23,.54],[-.08,4.71,-.26,.32]]
  const pts=[],idx=[],n=main?32:12
  for(let j=0;j<rings.length;j++){
   const [cx,cy,cz,w]=rings[j]
   for(let i=0;i<n;i++){
    const a=i/n*Math.PI*2+.084*cy
    const rad=r*w*(1+.093*Math.sin(a*5+cy*.36)+.057*Math.sin(a*9+cy*.31))
    pts.push(cx*r+rad*Math.sin(a),cy*r,cz*r+rad*Math.cos(a))
    const k=j*n+i,l=j*n+(i+1)%n
    if(j)idx.push(k-n,l-n,l,k-n,l,k)
   }
  }
  const bole=new T.BufferGeometry()
  bole.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  bole.setIndex(idx);bole.computeVertexNormals()
  trunk.add(bole,bark[1],x,y,z)
  rand();rand()
  for(let i=0;i<10;i++){
   const t=i*.628,sn=Math.sin(t),cs=Math.cos(t)
   limb([sn*.37,1.34,.04+cs*.4],[sn*1.08,-.27,cs*1.14],.27,.07)
   rand()
  }
  for(let i=0;i<11;i++){
   const t=i*2.4,sn=Math.sin(t),cs=Math.cos(t)
   const dy=rand()*2.37+(i>6?1.2:0),dx=i===0&&main?1:sn
   const u=[dx*1.95,4.79+dy,cs*1.5],v=[dx*3.14,5.37+dy,cs*3.04]
   if(i===0&&main){u[1]=3.88;v[1]=4.15;v[0]=4.15;v[2]=-.61}
   limb(i===0&&main?mid:crotch,u,main?.42:.34,.232);limb(u,v,.236,.128)
   for(let j=0;j<3;j++){
    const a=t+(j-1)*1.05,b=[v[0]+Math.sin(a)*1.45,v[1]+.58+rand()*1.68,v[2]+Math.cos(a)*1.42]
    limb(v,b,.132,.037)
    for(let k=0;k<4;k++){
     const size=(2.14+rand()*1.63)*r
     leaves.push([x+(b[0]+rand()*2.7-1.35)*r,-z+(b[2]+rand()*2-1)*r,rand()>.28?0:1,size*1.26,size,
      y+(b[1]+rand()*1.92-1.29)*r-size*.41])
    }
   }
  }
 }
 for(const [x,z,r] of trees)oak(x,z,r,z===-10)
 oak(overhead[0].x-5.95,-overhead[0].s,1.05,false)
 for(let j=0;j<76;j++){
  const {x,s}=overhead[0],u=rand()*10.4-6.15
  leaves.push([x+u,s+rand()*2.2-1.1,j%2,2.16,1.76,terrain(x,-s)+3.4+rand()*.94+Math.max(0,-u-2)*.54])
 }
 // An uneven fringe lets the light through the edge of the oak at Stable Rise.
 for(let j=0;j<43;j++){
  const x=-10.7+rand()*10.8,s=6.75+rand()*5.2
  leaves.push([x,s,j%2,2+rand()*1.9,1.84+rand()*1.4,terrain(x,-s)+4.91+rand()*1.55])
 }
 for(let j=0;j<64;j++){
  const a=.92+j*.49,r=.97+.2*Math.sin(j*3)
  const x=-7.2+r*Math.sin(a)+.006*j,s=10-r*Math.cos(a)
  leaves.push([x,s,11,.68+.35*rand(),.59+rand()*.38,terrain(x,-s)+j*.046-.23])
 }
 for(const id of cellIds){
  const rows=leaves.filter(v=>Math.floor(v[1]/chunk)===id)
  if(rows.length)canopies.push(cluster(rows,0,false,true))
 }
 return {forestGroups,verges,detail,canopies,trunk:pack(trunk.bake()),buildings:structures()}
}
