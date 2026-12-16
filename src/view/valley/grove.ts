import * as T from 'three'
import {herbs,woodland,margin,seed,type Patch} from '../../world/planting.ts'
import {terrain,trees,overhead} from '../../world/surface.ts'
import {chunk,cellIds} from '../../world/land.ts'
import {Batch} from '../geometry.ts'
import {Regions} from '../../world/regions.ts'
import {shadeUV} from '../ground.ts'
import {wind,loadCell,type Maps} from './assets.ts'

export function grove(scene:T.Scene,maps:Maps,time:{value:number}){
 const rand=seed(1203)
 const mat=new T.MeshBasicMaterial({map:maps.flora,side:T.DoubleSide,alphaTest:.42})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.clock=time;shader.uniforms.shadeTex={value:maps.ao}
  shader.vertexShader='attribute vec3 variant;uniform float clock; uniform sampler2D shadeTex; varying vec3 tint;\n'+wind+shadeUV+
    shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float cell=variant.x;
    vMapUv=(clamp(uv,.014,.986)+vec2(mod(cell,4.),3.-floor(cell/4.)))*.25;
    vec3 root=instanceMatrix[3].xyz;
    float ambient=texture2D(shadeTex,shadowUv(root)).r;
    float height=length(instanceMatrix[1].xyz);
    float bend=gust(root,clock)*uv.y*uv.y;
    float dist=length(root-cameraPosition);
    float h=height*min(1.,variant.z>0.?smoothstep(0.,16.,variant.z-dist):1.);
    transformed.y*=h/height;
    transformed.x+=bend*(cell<2.? .035:height>3.? .013:.089);
    transformed.z+=bend*.021;
    vec3 shade=mix(vec3(.45,.57,.69),vec3(1.),ambient);
    float leaf=step(cell,1.5);
    float tip=uv.y*uv.y;
    tint=variant.y*mix(shade,vec3(1.),clamp(leaf+height*.085,0.,1.));
    tint*=mix(vec3(.77,.86,.72),vec3(1.37,1.23,1.02),uv.y);
    tint*=mix(1.,.73+tip*.9-uv.x*.17,leaf);
   `)
  shader.fragmentShader='varying vec3 tint;\n'+shader.fragmentShader.replace('#include <map_fragment>',
    '#include <map_fragment>\ndiffuseColor.rgb*=tint;')
 }
 const holder=new T.Object3D(),tilt=Math.sin(.03),rise=Math.cos(.03)
 // Separate bounds for each batch let Three skip fields behind the camera.
 function cluster(rows:Patch[],distance=0,twice=false,canopy=false){
  const g=new T.PlaneGeometry(1,1).translate(0,.5,0)
  const count=rows.length*(twice?2:1),variation=new Float32Array(count*3)
  const mesh=new T.InstancedMesh(g,mat,count)
  const matrices=mesh.instanceMatrix.array
  let i=0
  for(const [x,s,cell,w,h,l] of rows){
   const angle=(Math.sin(x*57+s*137)*973.13)%Math.PI
   const y=canopy?l:terrain(x,-s)-Math.min(h>3?1.1:.16,h*.14)
   for(let plane=0;plane<(twice?2:1);plane++){
    if(canopy){
     holder.position.set(x,y,-s)
     holder.rotation.set(Math.sin(angle*3.4)*.38,angle,Math.cos(angle)*.28,'YXZ')
     holder.scale.set(w,h,1)
     holder.updateMatrix();mesh.setMatrixAt(i,holder.matrix)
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
  g.setAttribute('variant',new T.InstancedBufferAttribute(variation,3))
  mesh.computeBoundingSphere();mesh.boundingSphere!.radius+=1
  scene.add(mesh)
  return mesh
 }
 const forest=woodland()
 for(let band=-2;band<7;band++){
  const items=forest.filter(row=>Math.floor(row[1]/72)===band)
  if(items.length)cluster(items,0,true)
 }
 const lower=margin()
 const verges=cellIds.map(id=>cluster(lower.filter(r=>Math.floor(r[1]/chunk)===id),136,true))
 const detail=cellIds.map(id=>cluster(herbs(id,false),84,true))
 const budget=new Regions(loadCell,(id,rows)=>{
  const mesh=cluster(rows,54,false)
  mesh.name='Meadow '+id
  return ()=>{scene.remove(mesh);mesh.dispose();mesh.geometry.dispose()}
 })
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
  if(rows.length)cluster(rows,0,false,true)
 }
 const wood=trunk.finish(scene,false)
 const barkMat=wood.material as T.MeshLambertMaterial
 barkMat.onBeforeCompile=shader=>{
  shader.uniforms.fibre={value:maps.grit}
  shader.vertexShader='varying vec3 trunk;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrunk=position;')
  shader.fragmentShader='varying vec3 trunk;uniform sampler2D fibre;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float b=texture2D(fibre,vec2((trunk.x+trunk.z)*.78+cos(trunk.y*2.5)*.01,trunk.y*.048)).r;
    float splits=texture2D(fibre,vec2(trunk.x*.23-trunk.z*.14,trunk.y*.012)).r;
    diffuseColor.rgb*=max(.18,1.57*b+splits-.79);`)
 }
 return {budget,update(s:number,safe:boolean,high:boolean){
  for(let i=0;i<detail.length;i++){
   const d=Math.abs((cellIds[i]+.5)*chunk-s)
   detail[i].visible=d<(safe?84:122)
   verges[i].visible=d<136+chunk/2
  }
  budget.seek(s,safe?0:high?88:62)
 }}
}
