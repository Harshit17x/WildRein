import * as T from 'three'
import {Batch,randomSource} from '../view/geometry.ts'
import {glow} from './gorge.ts'
import {land,distance,road} from './land.ts'
import {course,quarters,posts} from './rim.ts'
import {song} from './voyage.ts'
import type {Expedition} from './expedition.ts'
import type {RideState} from '../ride/horse.ts'

const gold=0xf3bc63,basalt=0x41394c
function dial(scene:T.Group,map:T.Texture,y:number){
 const wheel=new T.Group()
 wheel.position.set(0,y+5,-12)
 scene.add(wheel)
 const bronze=new T.MeshStandardMaterial({color:0xb98541,metalness:.24,roughness:.57})
 const marble=new T.MeshBasicMaterial({color:0xfcdd94})
 for(let i=0;i<3;i++){
  const ring=new T.Mesh(new T.TorusGeometry(4.61+i*.37,.071+i*.034,6,68),i===1?marble:bronze)
  wheel.add(ring)
 }
 const teeth=new Batch()
 for(let k=0;k<48;k++){
  const a=k*Math.PI/24
  teeth.box(4.99*Math.sin(a),4.99*Math.cos(a),.08,.17,k%4?.58:1.8,.23,gold,0,0,-a)
  if(!(k%4))teeth.box(5.9*Math.sin(a),5.9*Math.cos(a),.09,.52,.52,.28,0xb282df,0,0,.785-a)
 }
 teeth.finish(wheel,false)
 // A raised bronze horizon anchors the wheel to both sides of the dial.
 const cradle=new Batch()
 for(const s of [-1,1]){
  cradle.beam([s*6,-.4,0],[s*5.66,4.9,0],.71,basalt,.37)
  cradle.beam([s*6,1,0],[s*3,2,0],.32,gold,.19)
  for(const v of [.6,1,4.3])cradle.box(s*(6-v*.067),v,0,1.5,.17,1.51,gold)
  cradle.add(new T.OctahedronGeometry(.71).scale(.77,1.91,.77),0xb79fea,s*5.66,5.7,0)
 }
 const base=cradle.finish(scene);base.position.set(0,y,-12)
 const sun=new T.Mesh(new T.SphereGeometry(1.84,32,20),marble)
 wheel.add(sun)
 const moon=new T.Mesh(new T.SphereGeometry(1.55,32,20),new T.MeshBasicMaterial({color:0x231b37}))
 scene.add(moon)
 const halo=glow(scene,map,0,y+5,-11.7,0xffbb5b,18)
 const stars=new T.Group();scene.add(stars)
 const b=new Batch()
 for(let i=0;i<72;i++){
  const a=i*2.4,radius=6.6+2*Math.sin(i*.39)
  b.add(new T.OctahedronGeometry(i%4?.062:.19),0xfff4c1,Math.sin(a)*radius,Math.cos(a)*radius,.2*Math.sin(i))
 }
 const rim=b.finish(stars,false)
 rim.position.copy(wheel.position)
 return (phase:number,done:boolean,t:number)=>{
  wheel.rotation.z=.12*t;rim.rotation.z=-.13*t
  const aligned=done||phase>=135&&phase<217
  const dx=phase<135?-4.44*Math.min(1,(135-phase)/58):phase<217?0:4.44*Math.min(1,(phase-217)/40)
  moon.position.set(done?0:dx,y+5,-10.03)
  moon.visible=done||phase>40&&phase<264
  marble.color.setHex(aligned?0xe8bfff:0xffd680)
  halo.material.color.setHex(aligned?0xaf72ff:0xffa554)
  halo.material.opacity=aligned?1:.41
  halo.scale.setScalar(aligned?27:15)
 }
}

function outerRite(scene:T.Scene,j:Expedition,map:T.Texture,i:number){
 const p=quarters[i],root=new T.Group(),b=new Batch(),rand=randomSource(447+i)
 root.position.set(p.x,0,p.z);scene.add(root)
 const floor=(x:number,z:number)=>land(p.x+x,p.z+z)
 const block=(x:number,z:number,w:number)=>j.ground.block(p.x+x,p.z+z,w)
 const y=floor(0,0),signals:T.Sprite[]=[],silk:T.Mesh[]=[]
 const engine=i===3?dial(root,map,y):undefined
 if(i===1){
  // Both poles in each pair carry the same pattern so the gates read at speed.
  for(const [k,q] of course[i].entries()){
   const x=q.x-p.x,z=q.z-p.z
   for(const s of [-1,1]){
    const u=x+s*4.76
    b.beam([u,y-.45,z],[u,y+6,z],.17,0x72352a,.11)
    block(u,z,.2)
    for(const h of [1,4.24,5.9])b.rock(.28,.28,.28,gold,u,y+h,z)
    b.beam([u,y+5.4,z],[u+s*1.38,y+5.4,z],.082,gold)
    const cloth=new T.Mesh(new T.PlaneGeometry(1.15,3,2,8),new T.MeshLambertMaterial({color:k%2?0x09877a:0xe14828,side:T.DoubleSide}))
    cloth.position.set(u+s*.67,y+3.88,z);root.add(cloth);silk.push(cloth)
   }
   signals.push(glow(root,map,x,y+2.2,z,p.color,5.2))
   for(let n=-6;n<=6;n++)b.box(x+n*.49,y+.065,z,.37,.046,.42,0xf0b864,0,.78)
  }
  for(let n=0;n<184;n++){
   const x=(10+rand()*7)*(n%2?1:-1),z=rand()*168-84,h=6+9*rand(),dy=floor(x,z)
   if(road(p.x+x,z)<6)continue
   const lean=(rand()-.46)*2
   b.beam([x,dy-.6,z],[x+lean,dy+h,z],.17,0x998640,.086)
   for(let k=1;k<=6;k++){
    const u=x+k*lean/7,v=dy+h*k/7
    b.beam([u,v,z],[u,v+.11,z],.18,0x57482a)
    if(k>2){
     const side=n%2?-1:1
     b.beam([u,v,z],[u+side*2,v+.72,z],.066,0x65712d,.026)
     for(let leaf=0;leaf<4;leaf++){
      const d=leaf*.46+.6
      b.add(new T.OctahedronGeometry(1).scale(.17,.052,.78),k%2?0xd8b73f:0x8ca13d,u+side*d,v+d*.33,z+(leaf%2?-.39:.39),.43,side*(leaf%2?-1:1)*.54)
     }
    }
   }
  }
 }else if(i===2){
  for(const [k,q] of course[i].entries()){
   const x=q.x-p.x,z=q.z-p.z
   const h=5+k*1.42
   for(let n=-2;n<=2;n++){
    const v=h-Math.abs(n)*1.36
    b.beam([x+n*1.43,y-1,z-5],[x+n*1.43,y+v,z-5],.82,basalt,.79)
    b.beam([x+n*1.43,y+v-.46,z-5],[x+n*1.43,y+v-.22,z-5],.84,gold)
    const u=x+n*1.43
    b.box(u,y+.27,z-5,1.55,.58,1.69,0x696255)
    for(const level of [.68,1.22,v-.81])b.box(u,y+level,z-5,1.51,.092,1.6,0xae895e)
    b.rock(.83,.39,.92,n%2?0x586933:0x455a39,u,y+v,z-5)
    if(n!==0){
     for(let l=0;l<5;l++)b.rock(.169,.34,.09,l%2?0x58864a:0x426a44,u+.12*Math.sin(l*3.4),y+v-.15-.32*l,z-4.17,0,0,l%2?.61:-.55)
    }
    block(u,z-5,.79)
   }
   for(let u=0;u<=k;u++)b.box(x+(u-k*.5)*.45,y+3,z-4.16,.22,1.78,.18,0xffc988)
   for(let u=0;u<24;u++){
    const a=u*Math.PI/12
    b.box(x+3.85*Math.cos(a),y+.045,z+3.85*Math.sin(a),.52,.17,.79,0xb98b86,0,-a)
   }
   b.box(x,y+1.54,z-4.15,.45,.45,.11,gold,0,0,.785)
   signals.push(glow(root,map,x,y+3,z-4,0xff89ca,5))
  }
 }else{
  for(const s of [-1,1])block(s*6,-12,.7)
  for(const s of [-1,1])for(let n=0;n<7;n++){
   const x=s*(9+n*1.79),z=-12+n*4,h=10+rand()*11
   if(road(p.x+x,p.z+z)<4.1)continue
   b.beam([x,y-1,z],[x,y+h,z],2.06,basalt,.34)
   b.beam([x,y+h-1,z],[x,y+h+2,z],.52,0xba9de7,.012)
   for(let k=1;k<=3;k++){
    const v=1+k*.56
    b.beam([x,y+v,z],[x,y+v+.17,z],2.1-.08*k,k===2?gold:0x7d748b)
   }
   b.box(x-s*1.31,y+4,z,1.32,1.32,1.32,0x856296,0,0,.78)
   b.box(x-s*1.79,y+4,z,.47,.47,.47,gold,0,0,.78)
   block(x,z,1.66)
  }
  for(let k=0;k<42;k++){
   const a=k*Math.PI/21
   b.box(7*Math.sin(a),y+.09,7*Math.cos(a),.72,.19,1.46,k%3?basalt:gold,0,a)
  }
 }
 b.finish(root)
 const rainCount=423,positions=new T.Float32BufferAttribute(new Float32Array(rainCount*3),3)
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',positions)
 const dust=new T.Points(geometry,new T.PointsMaterial({color:p.color,transparent:true,map,size:i===2?.66:.43,blending:T.AdditiveBlending,depthWrite:false}))
 root.add(dust);dust.frustumCulled=false
 return (h:RideState,t:number)=>{
  root.visible=distance(h,p)<(i===1?190:127)
  if(!root.visible)return
  const v=j.voyage,done=!!(j.book.stars&1<<i),step=v.index===i?v.step:0
  engine?.(v.index===3?v.alignment:0,done,t)
  signals.forEach((m,n)=>{
   const on=i===1?n===step:song.slice(0,step).includes(n)
   m.material.opacity=done||on?.94:.26
   m.scale.setScalar(done||on?6.5+Math.sin(t*3):3.4)
  })
  for(const [k,m] of silk.entries()){
   const a=m.geometry.attributes.position
   for(let n=0;n<a.count;n++){
    const weight=(1.5-a.getY(n))/3
    a.setZ(n,weight*(.37+.46*Math.sin(t*4+weight*7+k+.4*a.getX(n))))
   }
   a.needsUpdate=true
  }
  for(let k=0;k<rainCount;k++){
   const drift=i===2&&done?11:1.3
   const x=51*Math.sin(k*23)*Math.cos(k*13),z=(i===1?86:46)*Math.cos(k*7.4)
   positions.setXYZ(k,x+Math.sin(t+k),y+18-(k*7.37+t*drift)%18,z)
  }
  positions.needsUpdate=true
 }
}

function shelter(scene:T.Scene,p:{x:number,z:number},j:Expedition,map:T.Texture){
 const group=new T.Group(),b=new Batch()
 group.position.set(p.x,0,p.z);scene.add(group)
 // Put the pavilion off the road at every switchback.
 let best=0,x=0,z=0
 for(let i=0;i<24;i++){
  const u=11*Math.cos(i*.262),v=11*Math.sin(i*.262),d=road(p.x+u,p.z+v)
  if(d>best){best=d;x=u;z=v}
 }
 const y=land(p.x+x,p.z+z)
 for(const s of [-1,1])for(const k of [-1,1]){
  const u=x+s*2.52,v=z+k*2.52
  b.beam([u,y-3,v],[u,y+4.6,v],.25,0x632f24)
  b.box(u,y+3.95,v,.68,.43,.68,gold)
  j.ground.block(p.x+u,p.z+v,.28)
 }
 for(let i=0;i<7;i++)b.box(x,y+4.27+i*.42,z,8.41-i*1.11,.48,8.41-i*1.11,i%3?0x335e49:gold)
 b.add(new T.OctahedronGeometry(.88),gold,x,y+7.73,z)
 b.rock(.69,.96,.69,0xffb028,x,y+3,z)
 b.beam([x,y+3,z],[x,y+5,z],.05,basalt)
 b.finish(group)
 const lamp=glow(group,map,x,y+3,z,0xff7e20,9)
 return (h:RideState,t:number)=>{
  group.visible=distance(h,p)<103
  if(group.visible)lamp.material.opacity=.9+.1*Math.sin(t*3)
 }
}

export function horizons(scene:T.Scene,j:Expedition,map:T.Texture){
 const update=[1,2,3].map(i=>outerRite(scene,j,map,i))
 for(const post of posts)update.push(shelter(scene,post,j,map))
 const n=112,a=new T.Float32BufferAttribute(new Float32Array(n*3),3)
 const g=new T.BufferGeometry();g.setAttribute('position',a)
 const trail=new T.Points(g,new T.PointsMaterial({map,size:.57,color:0x8cfff4,blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
 trail.frustumCulled=false;scene.add(trail)
 let last=-1,cursor=0
 const born=new Float64Array(n).fill(-10)
 return (h:RideState,t:number)=>{
  for(const draw of update)draw(h,t)
  trail.visible=!!j.book.starwake&&Math.abs(h.speed)>1
  if(!trail.visible||t<last||t-last>1){born.fill(-10);last=t;cursor=0;g.setDrawRange(0,0)}
  if(!trail.visible)return
  for(let k=0;k<2&&t>last;k++){
   const s=k?.62:-.62
   a.setXYZ(cursor,h.x-Math.sin(h.yaw)+s*Math.cos(h.yaw),h.y+.37,h.z+Math.cos(h.yaw)+s*Math.sin(h.yaw))
   born[cursor]=t;cursor=(cursor+1)%n
  }
  let count=0
  for(let k=0;k<n;k++){
   const age=t-born[k]
   if(age>1.25)a.setY(k,-300)
   else{count=k+1;a.setY(k,a.getY(k)+(t-last)*(.3+.9*Math.sin(k*2)**2))}
  }
  g.setDrawRange(0,count);a.needsUpdate=true;last=t
 }
}
