import * as T from 'three'
import {Batch,meshGeometry,randomSource} from '../view/geometry.ts'
import {secrets} from './secrets.ts'
import {curtains,rosette,sunlight} from './botany.ts'
import {ease} from '../world/surface.ts'
import {land,noise,reserved,road,tree,gorges,clearings,mangroves} from './land.ts'

function loam(){
 const rand=randomSource(2389),c=document.createElement('canvas')
 c.width=c.height=512
 const ctx=c.getContext('2d')!
 ctx.fillStyle='#ddd9cf';ctx.fillRect(0,0,512,512)
 for(let i=0;i<43000;i++){
  const x=rand()*512,y=rand()*512,r=i<1300?4+18*rand():.5+rand()*2
  ctx.globalAlpha=i<1300?.07:rand()*.43
  ctx.fillStyle=rand()<.55?'#54452f':'#fff7de'
  ctx.beginPath();ctx.ellipse(x,y,r,r*.55,rand()*3,0,6.29);ctx.fill()
 }
 const map=new T.CanvasTexture(c)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function floorTiles(scene:T.Scene,light:ReturnType<typeof sunlight>){
 const material=light.shade(new T.MeshLambertMaterial({map:loam(),vertexColors:true}),'floor')
 const chunks=new Map<number,T.Mesh>()
 const mud=new T.Color(0x916342),moss=new T.Color(0x435d2e),dark=new T.Color(0x192f25)
 const col=new T.Color()
 function patch(x0:number,z0:number){
  const pos=[],uv=[],rgb=[],indices=[]
  for(let j=0;j<=32;j++)for(let i=0;i<=32;i++){
   const x=x0+i,z=z0+j,d=road(x,z),rand=noise(x,z,33)
   const t=Math.sin(x*.31+z*.17)+Math.sin(x*.19-z*.32)+.52*Math.sin(z*1.13+x*.47)
   const edge=ease((d-2.45+rand*.95+.25*t)/2)
   const rut=ease(1-Math.abs(d-1.16)/.68)
   const rim=ease((d-3)/3)
   pos.push(x,land(x,z)+rim*(rand-.5)*.35-.038*rut-.035,z)
   uv.push(x/6,z/6)
   col.copy(moss).lerp(dark,.55+.17*t).lerp(mud,1-edge)
   col.multiplyScalar((.83+.34*rand+.14*t-.26*rut)*(.85+.25*Math.sin(z*.13+x*.41)))
   rgb.push(col.r,col.g,col.b)
   const k=j*33+i
   if(i*j)indices.push(k-34,k-1,k,k-34,k,k-33)
  }
  const g=meshGeometry(pos,rgb,indices)
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;scene.add(mesh)
  return mesh
 }
 return (x:number,z:number)=>{
  const keep=new Set<number>()
  for(let a=Math.floor(x/32)-3;a<=Math.floor(x/32)+3;a++)for(let b=Math.floor(z/32)-3;b<=Math.floor(z/32)+3;b++){
   const k=a*256+b;keep.add(k)
   if(!chunks.has(k))chunks.set(k,patch(a*32,b*32))
  }
  for(const [k,m] of chunks)if(!keep.has(k)){scene.remove(m);m.geometry.dispose();chunks.delete(k)}
 }
}

// The outer fans sit on the actual branch tips so a silhouette above the
// trail never ends in a bare polygon. The two LODs share these attachment points.
const limbs=Array.from({length:6},(_,j)=>{
 const a=j*2.4,h=9+noise(j,30,4)*7
 return {h,c:Math.cos(a),s:Math.sin(a)}
})

// Cutout sprays soften the canopy edge. Each instance shares one painted atlas.
function spray(){
 const c=document.createElement('canvas');c.width=c.height=256
 const ctx=c.getContext('2d')!,r=randomSource(331)
 for(let i=0;i<750;i++){
  const a=r()*6.28,d=Math.sqrt(r())*110
  const x=128+Math.cos(a)*d,y=128+Math.sin(a)*d
  ctx.fillStyle='hsl('+(77+r()*48)+' 46% '+(15+25*r()+10*(1-y/256))+'%)'
  ctx.beginPath();ctx.ellipse(x,y,6+r()*11,3+r()*4,a+.5*r(),0,6.29);ctx.fill()
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const p:number[]=[],uv:number[]=[],ix:number[]=[]
 for(let j=0;j<16;j++){
  const outward=j<limbs.length
  const a=j*2.4,dx=Math.cos(a),dz=Math.sin(a)
  const h=outward?limbs[j].h-.78:8+r()*6,rad=outward?5.45:2+r()*5
  for(const [x,y] of [[-1,0],[1,0],[1,1],[-1,1]]){
   p.push(dx*(rad-y*1.9)+dz*x*4,h+5*y,dz*(rad-y*1.9)-dx*x*4)
   uv.push((x+1)*.5,y)
  }
  const k=j*4;ix.push(k,k+1,k+2,k,k+2,k+3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
 const normals=g.attributes.normal,v=new T.Vector3()
 for(let i=0;i<normals.count;i++){
  v.fromBufferAttribute(g.attributes.position,i);v.y=(v.y-11)*1.8;v.normalize()
  normals.setXYZ(i,v.x,v.y,v.z)
 }
 const material=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.42})
 return {g,material}
}

function elder(far:boolean){
 const b=new Batch()
 b.beam([0,-1,0],[.22,6,.18],1.04,0x433a2b,.65)
 b.beam([.22,6,.18],[-.52,16,0],.68,0x39352a,.39)
 for(let j=0;j<(far?3:6);j++){
  const {c,s,h}=limbs[j]
  const tip=[c*4.5,h+1.6,s*4.5]
  b.beam([0,h-3,0],tip,.36,0x393628,.12)
  if(far)continue
  b.beam([c*2.25,h-.7,s*2.25],[c*3-s*1.48,h+1.6,s*3+c*1.48],.18,0x393628,.057)
  b.beam([0,2.85,0],[c*2.3,-.52,s*2.3],.63,0x423e27,.14)
  b.beam([c*.86,.1,s*.86],[c*.52,5.9,s*.52],.115,0x655539,.044)

 }
 return b.bake()
}

export function forest(scene:T.Scene){
 const light=sunlight(),floor=floorTiles(scene,light),b=new Batch(),matrix=new T.Object3D(),tint=new T.Color()
 const mat=light.shade(new T.MeshLambertMaterial({vertexColors:true}),'bark')
 const leaf=light.shade(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'grass')
 // Keep immutable placement per 16 m cell. Compact visible instances when the
 // camera turns. Nearby shadow casters are retained even behind the rider.
 const layers:{m:T.InstancedMesh,source:Float32Array,size:number,margin:number}[]=[]
 const foliage=spray()
 function layer(g:T.BufferGeometry,n:number,material=mat,shadow=false){
  const m=new T.InstancedMesh(g,material,n)
  m.frustumCulled=false;m.castShadow=shadow;m.receiveShadow=true
  const batch={m,source:new Float32Array(n*17),size:0,margin:n<=800?20:10}
  scene.add(m);layers.push(batch)
  return (x:number,y:number,z:number,angle:number,s:number,tone=1,sy=s)=>{
   if(batch.size>=n)return
   matrix.position.set(x,y,z);matrix.rotation.y=angle;matrix.scale.set(s,sy,s);matrix.updateMatrix()
   const offset=batch.size++*17
   matrix.matrix.toArray(batch.source,offset)
   batch.source[offset+16]=tone
  }
 }
 const close=layer(elder(false),186,mat,true),far=layer(elder(true),730)
 const crown=layer(foliage.g,800,light.shade(foliage.material,'canopy'))
 const fringe=curtains(),vines=layer(fringe.g,245,light.vine(fringe.map))
 const fan=layer(rosette(false),620,light.leaves),fern=layer(rosette(true),1950,light.leaves)
 const blades:number[]=[],bladeTints:number[]=[],faces:number[]=[]
 for(let k=0;k<9;k++){
  const a=k*2.4,x=Math.cos(a)*.25,z=Math.sin(a)*.25
  blades.push(x-z*.24,0,z+x*.24,x+z*.24,0,z-x*.24,1.85*x,.42+.1*Math.sin(k),1.85*z)
  bladeTints.push(.04,.075,.018,.05,.11,.015,.23,.37,.077)
  faces.push(k*3,k*3+1,k*3+2)
 }
 const grass=layer(meshGeometry(blades,bladeTints,faces),6200,leaf)
 b.rock(.75,.68,.85,0x454840,0,0,0);b.rock(.68,.26,.71,0x53622d,0,.45,0)
 const stone=layer(b.bake(),620)
 b.rock(.075,.027,.18,0xb9833e,0,0,0)
 const litter=layer(b.bake(),1900)
 for(let k=0;k<5;k++){
  const a=k*2.4
  b.box(Math.cos(a)*.19,.5,Math.sin(a)*.19,.085,1,.09,0x435927,.12,a)
  b.rock(.095,.26,.1,k%2?0xf36220:0xffbe41,Math.cos(a)*.19,1,Math.sin(a)*.19,.36,a)
 }
 const bloom=layer(b.bake(),230)
 for(let i=0;i<5;i++){
  const x=Math.cos(i*2.4)*.45,z=Math.sin(i*2.4)*.45,h=.33+i*.13
  b.beam([x,-.09,z],[x,h,z],.05,0x4f817b,.033)
  b.rock(h*.4,h*.22,h*.4,i%2?0x34d4cf:0x8ce4ed,x,h,z)
 }
 const caps=layer(b.bake(),165,new T.MeshLambertMaterial({vertexColors:true,emissive:0x07312c}))
 let ox=Infinity,oz=Infinity,lastYaw=Infinity,lastFov=0,lastSafe=false
 function load(px:number,pz:number){
  const x0=Math.floor(px/16)*16,z0=Math.floor(pz/16)*16
  if(ox===x0&&oz===z0)return false
  if(Math.floor(x0/32)!==Math.floor(ox/32)||Math.floor(z0/32)!==Math.floor(oz/32))floor(x0,z0)
  ox=x0;oz=z0
  for(const layer of layers)layer.size=0
  for(let i=Math.floor(x0/9)-13;i<=Math.floor(x0/9)+13;i++)for(let j=Math.floor(z0/9)-13;j<=Math.floor(z0/9)+13;j++){
   const t=tree(i,j)
   if(!t)continue
   const {x,z,size,angle}=t,y=land(x,z),d=Math.hypot(x-x0-8,z-z0-8)
   if(d>115)continue
   const tone=.48+noise(i,j,44)*.71
   if(d<96){
    crown(x,y,z,angle,size,tone)
    // A second, lower storey over the shoulders of the trail.
    if(d<62)crown(x,y,z,angle+1.9,size*.81,tone*.81,Math.max(.52,size*.62))
   }
   if(d<47){
    close(x,y,z,angle,size,tone)
    vines(x,y,z,angle,size,tone,Math.max(.85,size))
    fan(x,y+size*(2.7+noise(i,j,7)*3),z,angle,size*1.65,tone)
    fern(x+size*.64,y+size*1.87,z,angle,size*.91,tone)
    if(d<40)fan(x-size*.78,y-.08,z+.5,angle+3,size*1.35,tone)
   }else far(x,y,z,angle,size,tone)
  }
  // Towering strangler figs overhang both ends of the crossings.
  for(const p of gorges)for(const s of [-1,1])for(const d of [-1,1]){
   const x=p.x+8.5*s,z=p.z+24*d
   if(Math.hypot(px-x,pz-z)>88)continue
   const y=land(x,z),a=.35*s+.57*d
   close(x,y,z,a,1.65,.81,1.46)
   crown(x,y,z,a,1.42,.98,.81)
   crown(x,y,z,a+1,1.54,.62,1.2)
   crown(x,y,z,a-.74,1.72,.81,1.46)
   vines(x,y,z,a,1.52,.81,1.06)
   fan(x,y+3.1,z,a,2.45,.88)
  }
  for(const p of gorges){
   if(Math.hypot(px-p.x+20,pz-p.z+12)>98)continue
   for(let n=0;n<9;n++){
    const x=p.x-11-n*3.25,z=p.z-14-noise(n,1,27)*2
    const y=land(p.x,p.z+16)+noise(n,2,28)*3
    crown(x,y,z,n,1,.84,1.16)
    vines(x,y+4,z+1,n*.74,1.21,.78,1)
    for(let k=0;k<4;k++){
     const near=x+k*.68
     fern(near,land(p.x,p.z+16)+12.89+.36*Math.sin(x),z+2.2,k,1.55,.9)
    }
   }
  }
  // Mangrove crowns and vines follow the same seeded roots as the pool.
  if(Math.abs(px)<205&&Math.abs(pz-1260)<205){
   for(const {x,z,h,k} of mangroves){
    crown(x,h-16,z+1260,k,1.38,.86,1.08)
    vines(x,h-15,z+1260,k,1.27,.94,1)
   }
  }
  const nearby=clearings.flat().filter(([x,z])=>Math.abs(x-x0-8)<60&&Math.abs(z-z0-8)<61)
  const hidden=secrets.filter(p=>Math.abs(p.x-x0-8)<60&&Math.abs(p.z-z0-8)<60)
  for(let i=x0-54;i<=x0+70;i++)for(let j=z0-54;j<=z0+70;j++){
   const k=noise(i,j,25)
   if(k>.86||(i-x0-8)**2+(j-z0-8)**2>2600)continue
   const x=i+noise(i,j,53),z=j+noise(i,j,32),d=road(x,z)
   if(reserved(x,z)&&!gorges.some(p=>d>5&&Math.abs(z-p.z)>16&&Math.abs(x-p.x)<49&&Math.abs(z-p.z)<21))continue
   const y=land(x,z),a=6.28*noise(i,j,21)
   let s=.42+noise(i,j,40)*1.2
   if(nearby.some(([u,v])=>Math.abs(x-u)<8&&Math.abs(z-v)<9))s*=.45
   if(hidden.some(p=>(x-p.x)**2+(z-p.z)**2<58))s*=.19
   if(d<3.8){
    if(k<.13&&d>1)litter(x,y+.015,z,a,s,.5+1.4*k)
   }else if(k<.205){
    const canopy=.89+.21*Math.sin(.33*x+.22*z)+.14*Math.cos(z*.6-.26*x)
    const shade=.66+noise(i,j,94)*.84
    if(k<.047&&d>4.7)fan(x,y-.14,z,a,s*.79*canopy,shade)
    else fern(x,y-.12,z,a,s*(d<5.3?.74:1.12)*canopy,shade)
   }
   else if(k<.244)stone(x,y-.22,z,a,s*.83,.77,s*(x< -500?.91:.57))
   else if(k<.259){
    if(z< -365||x>455)caps(x,y,z,a,s)
    else bloom(x,y,z,a,s)
   }
   else grass(x,y-.08,z,a,s*1.41,.36+noise(i,j,34))
  }
  return true
 }
 const draw=(px:number,pz:number,cam:T.PerspectiveCamera,safe:boolean,t:number,buried:boolean)=>{
  light.tick(t,buried)
  const yaw=-cam.rotation.y,fov=Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect)
  if(!load(px,pz)&&Math.abs(lastYaw-yaw)<.14&&Math.abs(fov-lastFov)<.05&&lastSafe===safe)return
  lastYaw=yaw;lastFov=fov;lastSafe=safe
  const s=Math.sin(yaw),c=Math.cos(yaw),limit=Math.cos(fov+.31)
  for(const {m,source,size,margin} of layers){
   m.count=0
   for(let i=0;i<size*17;i+=17){
    const x=source[i+12]-px,z=source[i+14]-pz,d=Math.hypot(x,z)
    if(safe&&d>(margin===10?26:68))continue
    if((!m.castShadow||d>33)&&x*s-z*c<limit*d-margin-8)continue
    matrix.matrix.fromArray(source,i)
    m.setMatrixAt(m.count,matrix.matrix);m.setColorAt(m.count++,tint.setScalar(source[i+16]))
   }
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
 return {draw,dispose:light.dispose}
}
