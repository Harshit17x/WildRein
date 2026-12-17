import * as T from 'three'
import {Batch,randomSource} from '../view/geometry.ts'
import {bank,deck,water} from './land.ts'
import type {Point} from '../world/surface.ts'

export function glowMap(){
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d')!,g=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [at,alpha] of [[0,1],[.085,.82],[.22,.36],[.52,.11],[1,0]])g.addColorStop(at,'rgba(255,255,255,'+alpha+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}
export function glow(parent:T.Object3D,map:T.Texture,x:number,y:number,z:number,color:number,w:number,h=w){
 const m=new T.Sprite(new T.SpriteMaterial({map,color,blending:T.AdditiveBlending,depthWrite:false}))
 m.position.set(x,y,z);m.scale.set(w,h,1);parent.add(m);return m
}
export function torch(root:T.Object3D,b:Batch,map:T.Texture,x:number,y:number,z:number){
 b.beam([x,y-.7,z],[x,y+1.45,z],.16,0x4d3020,.11)
 b.beam([x,y+1.32,z],[x,y+1.61,z],.17,0x241f17,.37)
 b.beam([x,y+1.6,z],[x,y+1.66,z],.38,0xcb8e43)
 const fire=new T.Mesh(new T.ConeGeometry(.28,.66,6),new T.MeshBasicMaterial({color:0xff8a1c}))
 const core=new T.Mesh(new T.ConeGeometry(.19,.6,6),new T.MeshBasicMaterial({color:0xffef82}))
 core.position.y=-.06;core.rotation.z=.32;core.position.x=-.13;fire.add(core)
 root.add(fire);fire.position.set(x,y+1.86,z)
 const halo=glow(root,map,x,y+1.97,z,0xff6915,5.9)
 return (t:number)=>{
  fire.scale.y=1.56+.44*Math.sin(t*16+x)
  fire.rotation.z=.24*Math.sin(t*9+z)
  halo.material.opacity=.84+.16*Math.cos(t*15)
 }
}
export function gorge(scene:T.Scene,p:Point,map:T.Texture){
 const root=new T.Group(),b=new Batch(),r=randomSource(51)
 root.position.set(p.x,bank(p),p.z);scene.add(root)
 const flames:ReturnType<typeof torch>[]=[]
 const boards=new T.InstancedMesh(new T.BoxGeometry(4.84,.19,.75),new T.MeshLambertMaterial(),40)
 root.add(boards);boards.receiveShadow=true;boards.castShadow=true;boards.frustumCulled=false
 const plank=new T.Object3D()
 for(let i=0;i<40;i++)boards.setColorAt(i,new T.Color([0x966039,0x64432c,0x845237,0x73452b][i%4]))
 for(const s of [-1,1]){
  const x=s*2.46
  for(const k of [-1,1]){
   const z=k*16
   b.beam([x,-3,z],[x,3.75,z],.26,0x503425,.195)
   for(const y of [.6,1.5,2.8,2.93,3.06,3.6])b.beam([x,y,z],[x,y+.117,z],.263,0xa98251)
   flames.push(torch(root,b,map,s*3.32,0,17.5*k))
  }
  const rope=(z:number)=>[x,deck(z)+1.35+1.56*(z/16)**4,z]
  for(let i=0;i<32;i++){
   const z=i-16
   b.beam(rope(z),rope(z+1),.074,0xa07749)
   b.beam([x,deck(z),z],[x,deck(z+1),z+1],.073,0x553327)
   if(!(i%2))b.beam([x,deck(z)-.27,z],rope(z),.039,0x91683a)
   if(i%4===1)b.beam([x,deck(z)-.2,z],rope(z+2),.032,0x785731)
  }
 }
 // Basalt shelves and a high lip across the upstream end of the pool.
 for(let i=0;i<36;i++){
  const x=-13-r()*24,z=-14-r()*8,y=5+r()*14
  b.rock(3.4,7+y*.5,4,0x364944,x,y*.5-4,z,.07,r())
  b.rock(3.6,1.7,4,0x37582b,x,y*.94,z+.4)
 }
 b.rock(11,4.1,5,0x37503a,-21,10,-16)
 for(let n=0;n<9;n++){
  const x=-11-n*3.25
  b.rock(3.6,8.95,4.2,0x374d42,x,5,-14.5)
  b.rock(3.93,1.14,4.5,0x436039,x,12.3+.36*Math.sin(x),-14)
 }
 for(let i=0;i<50;i++){
  const x=r()*90-45
  if(Math.abs(x)<4)continue
  const z=(r()>.5?1:-1)*(12+r()*3)
  b.rock(2.6,4.5,2.1,0x435448,x,-4-r()*2,z,.22,r())
 }
 b.finish(root)
 const waterMat=new T.MeshPhongMaterial({color:0x145853,specular:0x6ea392,shininess:34})
 const pool=new T.Mesh(new T.PlaneGeometry(111,30,82,26),waterMat)
 const ripples=pool.geometry.attributes.position
 pool.rotation.x=-Math.PI/2;pool.position.y=water(p)-bank(p);root.add(pool)
 const falls=new T.Group();root.add(falls);falls.position.set(-20,3,-7)
 const c=document.createElement('canvas');c.width=256;c.height=512
 const ctx=c.getContext('2d')!
 // Uneven curtains of runoff. Translucent edges break into threads, and
 // strokes wrap across the seam as the texture travels down the cliff.
 for(let i=0;i<256;i++){
  const edge=Math.min(1,i/23,(255-i)/23)
  const flow=.56+.21*Math.sin(i*.143)+.11*Math.cos(i*.46)+.12*r()
  ctx.fillStyle='rgba(117,187,178,'+(flow*edge)+')'
  ctx.fillRect(i,0,1,512)
 }
 for(let i=0;i<1600;i++){
  const x=r()*256,y=r()*512
  const strength=Math.min(1,x/27,(256-x)/27)*(.52+.39*Math.sin(x*.143)+.09*Math.cos(x*.46))
  ctx.fillStyle='rgba(224,255,245,'+r()*.6*strength+')'
  const width=.3+r()*2,len=5+r()*102
  ctx.fillRect(x,y,width,len)
  if(y+len>512)ctx.fillRect(x,y-512,width,len)
 }
 const sheet=new T.CanvasTexture(c);sheet.colorSpace=T.SRGBColorSpace;sheet.wrapT=T.RepeatWrapping
 const spray=sheet.clone()
 for(const [i,texture] of [sheet,spray].entries()){
  const ribbon=new T.PlaneGeometry(11.7,21.4,48,20)
  const {position,uv}=ribbon.attributes
  for(let k=0;k<position.count;k++){
   const u=uv.getX(k),v=1-uv.getY(k)
   const age=(Math.sqrt(1+15*v)-1)/3
   const depth=.39*Math.sin(u*27)+.12*Math.sin(u*81)+i*.68
   position.setXYZ(k,position.getX(k)*(1+.17*v*v),position.getY(k),-2.55+4*age+depth)
   uv.setXY(k,i?1-u:u,1-age)
  }
  const curtain=new T.Mesh(ribbon,new T.MeshBasicMaterial({map:texture,color:i?0xfafff2:0x95ceb9,transparent:true,opacity:i?.73:.94,side:T.DoubleSide,depthWrite:false}))
  curtain.renderOrder=i-2
  falls.add(curtain)
 }
 const sprayCount=380,position=new T.Float32BufferAttribute(new Float32Array(sprayCount*3),3)
 const mist=new T.BufferGeometry()
 mist.setAttribute('position',position)
 const spindrift=new T.Points(mist,new T.PointsMaterial({map,size:.99,color:0xe4fff9,depthWrite:false,transparent:true,opacity:.74}))
 spindrift.frustumCulled=false
 root.add(spindrift)
 const foam=Array.from({length:17},()=>glow(root,map,-26+r()*14,-6+r()*3,-6+r()*4,0x8fddcd,5+r()*7))
 const stream=new T.InstancedMesh(new T.BoxGeometry(.031,.79,.062),new T.MeshBasicMaterial({color:0xd5fff7}),100)
 stream.frustumCulled=false;falls.add(stream)
 const drop=new T.Object3D()
 return (x:number,z:number,t:number,clock:number,side:number)=>{
  root.visible=Math.abs(x-p.x)<145&&Math.abs(z-p.z)<110
  if(!root.visible)return
  sheet.offset.y=t*.61
  spray.offset.y=t*.73
  for(let k=0;k<sprayCount;k++){
   const age=(t*(.54+.13*(k%5))+k*.618)%1,angle=k*2.4
   const d=age*(1.6+k%4),lift=age*(1-age)*(3+k%9)
   position.setXYZ(k,-25.4+(k*5.17)%11+Math.cos(angle)*d,pool.position.y+lift,-5+Math.sin(angle)*d)
  }
  position.needsUpdate=true
  for(let i=0;i<ripples.count;i++){
   ripples.setZ(i,.074*Math.sin(i*4+t*2)+.047*Math.sin(i*.38+t*2.3))
  }
  ripples.needsUpdate=true;pool.geometry.computeVertexNormals()
  for(const f of flames)f(t)
  for(let i=0;i<40;i++){
   const v=i*.8-15.6,age=Math.max(0,(clock-135)/60-(16-v*side)/10)
   plank.position.set(.03*Math.sin(i*35),deck(v)-.085-Math.min(6,age*age*6),v)
   plank.rotation.set(-3.1*v/256+age*2,.012*Math.sin(i),age*Math.sin(i*4)+.01*Math.cos(i))
   plank.updateMatrix();boards.setMatrixAt(i,plank.matrix)
  }
  boards.instanceMatrix.needsUpdate=true
  for(let i=0;i<100;i++){
   const age=(i*.379+t*(.53+.04*(i%5)))%1
   const v=10.52-21*age*(.4+.6*age)
   drop.position.set((i*3.673)%10-5,v,-1.6+4*age)
   drop.scale.y=.25+(i%6)*age*.37;drop.updateMatrix();stream.setMatrixAt(i,drop.matrix)
  }
  stream.instanceMatrix.needsUpdate=true
  for(const [i,m] of foam.entries()){
   const phase=i+t*1.36
   m.position.y=-5.28+1.21*Math.sin(phase)
   m.material.opacity=.15+.06*Math.cos(phase)
  }
 }
}
