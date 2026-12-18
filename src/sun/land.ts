import * as T from 'three'
import {Batch,meshGeometry,randomSource} from '../view/geometry.ts'
import {bed,distance,wells,type Desert} from './road.ts'
import {ease} from '../world/surface.ts'

function palm(b:Batch,x:number,y:number,z:number,h:number,a:number){
 const dx=1.3*Math.cos(a),dz=1.3*Math.sin(a)
 for(let j=0;j<10;j++){
  const u=j/10,v=u+.106
  b.beam([x+dx*u*u,y+h*u-.13,z+dz*u*u],[x+dx*v*v,y+h*v,z+dz*v*v],.34,j%2?0x945535:0xb37041,.27)
 }
 for(let k=0;k<11;k++){
  const angle=a+k*2.4,u=Math.cos(angle),v=Math.sin(angle),rise=k%3
  const p=(t:number,d=0)=>[x+dx+4*u*t+v*d,y+h+Math.sin(t*2.85)*1.4+t*(rise-1.7),z+dz+4*v*t-u*d]
  const c=[0x136260,0x287d58,0x85a54b][rise]
  for(let j=0;j<4;j++){
   const t=j/4
   b.beam(p(t),p(t+.25),.125,c,.085)
   for(const sign of [-1,1]){
    const end=p(t+.36,sign*(.26+.46*Math.sin(t*4)))
    end[1]-=.35
    b.beam(p(t+.12),end,.24,c,.015)
   }
  }
 }
}
function sand(){
 const c=document.createElement('canvas')
 c.width=c.height=512
 const ctx=c.getContext('2d')!,r=randomSource(842)
 ctx.fillStyle='#fff3de';ctx.fillRect(0,0,512,512)
 for(let i=0;i<23500;i++){
  ctx.fillStyle=i%2?'#99422b22':'#ffffff88'
  ctx.fillRect(512*r(),512*r(),r()*3,1.7)
 }
 for(let j=-1;j<=32;j++){
  ctx.strokeStyle='#a0412614';ctx.lineWidth=2
  ctx.beginPath()
  for(let i=0;i<=512;i+=4)ctx.lineTo(i,j*16+Math.sin(i*Math.PI/128+j*.3927)*6)
  ctx.stroke()
 }
 const tex=new T.CanvasTexture(c)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace
 return tex
}
export function landscape(scene:T.Scene,g:Desert){
 const r=randomSource(8304),tex=sand(),mat=new T.MeshLambertMaterial({map:tex,vertexColors:true})
 const tiles:T.Group[]=[]
 for(let row=-1;row<13;row++){
  const root=new T.Group(),b=new Batch(),n=170
  scene.add(root);tiles.push(root)
  const pos:number[]=[],rgb:number[]=[],uv:number[]=[],ix:number[]=[],col=new T.Color()
  for(let j=0;j<=50;j++)for(let k=0;k<=n;k++){
   const x=k*3-255,s=row*100+j*2,y=bed(x,s),d=distance(x,s)
   const f=ease((d-3.6+Math.sin(s*.41+x*.37)*.6)/2)
   col.setHex(0xc78551).lerp(new T.Color(0xffc274),f)
   col.multiplyScalar((.95+.05*Math.cos(.46*s+.31*x)+.09*r())*(Math.abs(d-1.45)<.68?.93:1))
   if(y<-.15)col.setHex(0x99754a)
   pos.push(x,y,-s);rgb.push(col.r,col.g,col.b);uv.push(x/10,s/10)
   if(k&&j){const v=j*(n+1)+k;ix.push(v-n-2,v-n-1,v,v-n-2,v,v-1)}
  }
  const geo=meshGeometry(pos,rgb,ix)
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const m=new T.Mesh(geo,mat);m.receiveShadow=true;root.add(m)
  // Cut sandstone shelves with irregular bands and wind-scoured caps.
  for(let j=0;j<96;j++){
   const x=r()*474-237,s=row*100+r()*100,d=distance(x,s),y=bed(x,s)
   const wall=s>545&&s<806
   if(d<(wall?24:43)||y<0||wells.some(([u,v])=>Math.hypot(u-x,v-s)<39))continue
   const h=wall?12+r()*32:5+r()*23,a=4+r()*9
   for(let k=0;k<5;k++)b.rock(a*(1-k*.09),h*.23,a*.85,[0xad5641,0xc36a44,0xd57948,0xd98754,0xf1ac65][k],x+k*.66,y+h*k*.2-2,-s,0,r()*.25)
   g.block(x,s,a*.73,a*.65)
  }
  for(let k=0;k<200;k++){
   const s=row*100+100*r(),x=r()*404-202,d=distance(x,s),y=bed(x,s)
   if(d<6||y<0)continue
   if(k%4)b.rock(.46,.22,.36,0xcc8251,x,y,-s)
   else for(let j=0;j<6;j++)b.beam([x,y-.11,-s],[x+.55*Math.sin(j),y+.16+.63*r(),-s+.55*Math.cos(j)],.102,j%2?0xc19b47:0x908138,.016)
  }
  b.finish(root)
 }
 const groves=new Batch(),water=new Batch()
 for(const [x,s] of wells){
  water.add(new T.CircleGeometry(16,48).scale(1,1.56,1),0x24b6ab,x,-.77,-s,-Math.PI/2)
  for(let j=0;j<13;j++){
   const a=j*2.4,u=x+Math.sin(a)*19,v=s+Math.cos(a)*29
   if(distance(u,v)<9)continue
   palm(groves,u,bed(u,v),-v,5+6*r(),a);g.block(u,v,.48)
   for(let k=0;k<7;k++)groves.rock(.8,.56,.8,0x669047,u+r()*2,.12,-v+r()*2)
  }
  for(let j=0;j<36;j++)water.box(x+19*r()-9,-.73,-s+33*r()-17,1.5*r(),.03,.11,0xb9f9d0)
 }
 groves.finish(scene);water.finish(scene,false)
 const skyline=new Batch()
 for(const sign of [-1,1])for(let i=0;i<21;i++){
  const h=60+r()*88
  skyline.add(new T.ConeGeometry(h*1.33,h,4),i%2?0xc77b60:0xcd9068,sign*(262+r()*65),h*.47,-i*76,0,.79)
 }
 for(const [x,s,h] of [[-125,162,44],[85,234,78],[65,431,55],[108,1140,81],[108,1320,86]]){
  skyline.add(new T.ConeGeometry(h*.94,h,4),0xd58850,x,h*.46,-s,0,.785)
  skyline.add(new T.ConeGeometry(h*.12,h*.13,4),0xffcd63,x,h*.894,-s,0,.785)
  g.block(x,s,h*.62)
 }
 skyline.finish(scene,false)
 return {draw(s:number,safe:boolean){
  tiles.forEach((tile,i)=>tile.visible=Math.abs((i-1)*100+50-s)<(safe?220:310))
 },dispose(){tex.dispose()}}
}
