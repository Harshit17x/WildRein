import * as T from 'three'
import {Batch,meshGeometry,randomSource} from '../view/geometry.ts'
import {ease} from '../world/surface.ts'
import {floor,gap,lane,loopAt,pools,type WoodLand} from './road.ts'

function litter(){
 const c=document.createElement('canvas')
 c.width=c.height=512
 const ctx=c.getContext('2d')!,r=randomSource(42)
 ctx.fillStyle='#eee9df';ctx.fillRect(0,0,512,512)
 for(let i=0;i<18000;i++){
  const x=r()*512,y=r()*512,w=i<300?15:1+r()*4
  ctx.fillStyle=i<300?'#452f2414':i%2?'#32283735':'#ffead644'
  ctx.fillRect(x,y,w,w*.63)
 }
 for(let i=0;i<430;i++){
  ctx.beginPath()
  ctx.ellipse(512*r(),512*r(),2+r()*5,1+r()*2,r()*6,0,Math.PI*2)
  ctx.fillStyle=i%2?'#5028156f':'#ffd579ba';ctx.fill()
 }
 const m=new T.CanvasTexture(c)
 m.wrapS=m.wrapT=T.RepeatWrapping;m.colorSpace=T.SRGBColorSpace
 return m
}

function earth(root:T.Group,start:number,material:T.Material){
 const pos:number[]=[],rgb:number[]=[],ix:number[]=[],uv:number[]=[]
 const r=randomSource(3000+start),col=new T.Color()
 const loam=[0x634338,0x3e504d,0x624153],moss=[0x142e2d,0x133345,0x292542]
 const n=181
 for(let j=0;j<=40;j++){
  const s=start+j*2,i=loopAt(s)
  for(let k=0;k<n;k++){
   const x=k*2-180,y=floor(x,s),d=gap(x,s)
   const edge=1-ease((d+Math.sin(x*.54+s*.28)*.62-4.1)/2)
   col.setHex(moss[i]).lerp(new T.Color(loam[i]),edge)
   if(Math.abs(d-1.9)<.57)col.multiplyScalar(.79)
   const light=.74+r()*.26+.15*Math.cos(x*.22+s*.37)+.11*Math.sin(x*.72-s*.16)
   col.multiplyScalar(light)
   pos.push(x,y,-s);uv.push(x/9,s/9);rgb.push(col.r,col.g,col.b)
   if(j&&k){const a=j*n+k;ix.push(a-n-1,a-n,a,a-n-1,a,a-1)}
  }
 }
 const g=meshGeometry(pos,rgb,ix);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;root.add(mesh)
}

// Each family shares a single branching silhouette, varied in scale and lean.
function tree(seed:number){
 const r=randomSource(45+seed),b=new Batch()
 const bark=[0x382936,0x332539,0x292439,0x523b39][seed]
 const leaf=[0x284b46,0x263945,0x473052,0x853e2a][seed]
 const bend=r()*2-1
 for(let i=0;i<6;i++){
  const a=i*1.047
  b.beam([Math.sin(a)*2,-.12,Math.cos(a)*2],[0,1.32,0],.12,bark,.55)
 }
 b.beam([0,-.7,0],[bend,3.9,.3],.98,bark,.61)
 b.beam([bend,3.86,.3],[0,8,-.4],.71,bark,.34)
 b.beam([0,7.6,-.4],[-1.3,11,.5],.36,bark,.094)
 for(let j=0;j<8;j++){
  const a=j*2.4+r(),u=Math.sin(a),v=Math.cos(a),w=2.4+2*r()
  const y=3.2+j*.81,mid=[u*w*.62,y+.93,v*w*.62],end=[u*w,y+2.7,v*w]
  b.beam([j<3?bend:0,y,0],mid,.36,bark,.21)
  b.beam(mid,end,.235,bark,.086)
  b.beam(mid,[u*w*.94-v,y+1.74,v*w*.94+u],.14,bark,.04)
  b.beam(end,[u*w+v*.8,y+3.9,v*w-u*.8],.1,bark,.024)
  if((seed===0&&j<4)||j===1)continue
  b.rock(2.4+r(),1.35+r(),2+r(),leaf,...end as [number,number,number],r()*.45,a)
  b.rock(1.8,1.63,1.95,leaf,u*w*.75,y+3.78,v*w*.75)
  if(seed===1)for(let k=0;k<5;k++){
   const x=u*w+r()*2-1,z=v*w+r()*2-1
   b.beam([x,y+2.5,z],[x+.16,y-r()*2.7,z-.13],.085,0x26605a,.009)
  }
 }
 for(let i=0;i<5;i++)b.rock(.29,.088,.42,0xc38b5e,bend*.45+.69,.58+i*.286,.3*Math.sin(i))
 return b.bake()
}

export function woodland(scene:T.Scene,ground:WoodLand){
 const r=randomSource(3825),trees=[0,1,2,3].map(tree)
 const texture=litter(),surface=new T.MeshLambertMaterial({map:texture,vertexColors:true})
 const bark=new T.MeshLambertMaterial({vertexColors:true}),m=new T.Object3D()
 const tiles:T.Group[]=[]
 for(let j=0;j<15;j++){
  const s0=j*80-80,root=new T.Group(),b=new Batch(),sparks=new Batch()
  tiles.push(root);scene.add(root);earth(root,s0,surface)
  const instances=Array.from({length:7},()=>trees.map(()=>[] as T.Matrix4[]))
  for(let i=0;i<356;i++){
   const s=s0+r()*80,x=r()*340-170,d=gap(x,s)
   if(d<8.3||s>942&&Math.abs(x)<30||Math.abs(x)<12&&s<30)continue
   if(pools.some(p=>Math.abs(s-p.s)<29&&Math.abs(x)<17))continue
   if(Math.abs(s-519)<52&&d<31)continue
   const type=r()<.55?loopAt(s):Math.floor(r()*4)
   const size=(.65+r()*.68)*(d>40?1.5:1)
   m.position.set(x,floor(x,s)-.4,-s)
   m.scale.set(size,size*(1+r()*.75),size);m.rotation.set(.08*r(),r()*6.28,.07*r())
   m.updateMatrix();instances[Math.floor((x+170)/50)][type].push(m.matrix.clone())
   ground.block(x,s,size*.75)
  }
  for(const cell of instances)for(const [i,all] of cell.entries()){
   if(!all.length)continue
   const grove=new T.InstancedMesh(trees[i],bark,all.length)
   all.forEach((a,k)=>grove.setMatrixAt(k,a))
   grove.computeBoundingSphere()
   grove.castShadow=true;grove.receiveShadow=true;root.add(grove)
  }
  // Keep the central sightline open. Ferns and luminous caps follow the damp verge.
  for(let i=0;i<460;i++){
   const s=s0+80*r(),x=(r()<.5?-1:1)*lane(s)+(r()<.5?-1:1)*(5+r()*11)
   if(gap(x,s)<5.1||s>955&&Math.abs(x)<10||pools.some(p=>Math.abs(s-p.s-10)<12&&Math.abs(x)<8.7))continue
   if(Math.abs(s-519)<52&&gap(x,s)>6.3)continue
   const y=floor(x,s),w=.19+r()*.68
   if(i%7===0)b.rock(w*1.45,w,w*1.6,0x323039,x,y-.16,-s,r(),r())
   else if(i%9===0){
    for(let n=0;n<3;n++){
     const u=x+.24*n,v=-s+.18*Math.sin(n),h=y+.14+.28*r()
     b.beam([u,y-.1,v],[u,h,v],.035,0xcc9375)
     sparks.beam([u,h,v],[u,h+.12,v],.17,j%2?0x68e7d3:0xff9857,.045)
    }
   }else for(let k=0;k<5;k++){
    const a=k*2.39
    b.beam([x,y-.15,-s],[x+w*Math.sin(a),y+w*(.42+r()),-s+w*Math.cos(a)],.11,k%2?0x245041:0x42663f,.009)
   }
  }
  for(let i=0;i<85;i++){
   const x=(r()<.5?-1:1)*(130+41*r()),s=s0+80*r()
   b.rock(13,9+30*r(),15,0x25243d,x,0,-s,r()*.45,r())
  }
  b.finish(root,false);sparks.finish(root,false,new T.MeshBasicMaterial({vertexColors:true}))
 }
 return {draw(x:number,s:number,safe:boolean){
  for(const [i,root] of tiles.entries()){
   root.visible=Math.abs(s-(i*80-40))<(safe?118:150)
   if(!root.visible)continue
   for(const mesh of root.children)if(mesh instanceof T.InstancedMesh){
    const p=mesh.boundingSphere!.center
    mesh.visible=Math.hypot(x-p.x,s+p.z)<(safe?108:135)
   }
  }
 },dispose(){texture.dispose()}}
}
