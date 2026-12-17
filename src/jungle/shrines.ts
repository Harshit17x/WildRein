import * as T from 'three'
import {Batch,randomSource} from '../view/geometry.ts'
import type {RideState} from '../ride/horse.ts'
import {segmentDistance} from './rim.ts'
import {land} from './land.ts'
import {glow} from './gorge.ts'
import {guardian} from './guardians.ts'
import type {Expedition} from './expedition.ts'

export function shrines(scene:T.Scene,j:Expedition,map:T.Texture){
 const updates=j.secrets.map((p,i)=>{
  const group=new T.Group(),b=new Batch(),r=randomSource(2357+i)
  group.position.set(p.x,0,p.z);scene.add(group)
  const floor=(x:number,z:number)=>land(p.x+x,p.z+z)
  const y=floor(0,0),gold=0xc79844,stone=0x4a5248
  const color=[0xffac47,0x83e8ec,0xaffe56,0xb9aaff,0xff9141,0x48ffd4][i]
  const material=new T.MeshBasicMaterial({color})
  let eyes:T.Sprite[]=[]
  const bells:T.Group[]=[],crystals:T.Mesh[]=[]
  const block=(x:number,z:number,w:number)=>j.ground.block(x+p.x,z+p.z,w)
  const arch=i===0||i===1
  if(arch){
   for(const s of [-1,1]){
    const x=s*5
    b.box(x,y+2,0,1.27,9,1.5,stone)
    block(x,0,.79)
    for(let k=0;k<7;k++){
     b.box(x,y+k,.02,1.52,.16,1.72,k%2?gold:0x70805a)
     b.rock(.5,.7,.42,0x46532f,x+.52*s,y+k,.75)
    }
   }
   for(let k=0;k<3;k++){
    b.box(0,y+6+k*.47,0,12.44-k*1.39,.48,2.27,k===1?gold:0x435846)
   }
   const edge=i===0?3:4
   for(let k=-edge;k<=edge;k++){
    const h=i===0?1.13+.56*Math.sin(k*1.5):.74+r()*1.32
    const bell=new T.Group();bell.position.set(k,y+5.86,0)
    group.add(bell);bells.push(bell)
    const metal=new Batch()
    metal.beam([0,0,0],[0,-h,0],.022,0x645439)
    if(i===0){
     metal.beam([0,-h,0],[0,-h-.6,0],.19,gold,.35)
     metal.beam([0,-h-.58,0],[0,-h-.67,0],.4,0xffd170)
     metal.rock(.084,.15,.08,gold,0,-h-.72,0)
    }else{
     metal.add(new T.OctahedronGeometry(.36).scale(.57,2.1,.57),0x83dbda,0,-h,0)
    }
    metal.finish(bell,false)
    glow(bell,map,0,-h-.5,.16,color,1.32)
   }
  }else if(i===4){
   // Leave room for the complete face in first-person, even at full duck.
   eyes=guardian(group,b,map,0,floor(0,-9.5)-.42,-9.5,1.61)
   block(0,-9.5,2.92)
  }else for(let k=0;k<13;k++){
   const a=k*2.4,d=5.8+r()*1.36,x=d*Math.sin(a),z=d*Math.cos(a),h=floor(x,z)
   if(i===2){
    for(let n=0;n<7;n++){
     const u=x+r()-.5,v=z+r()-.5,top=h+.41+r()*.77
     b.beam([u,h-.37,v],[u,top,v],.052,0x779346,.034)
     b.rock(.26,.15,.26,0xc1d634,u,top,v)
    }
    glow(group,map,x,h+.76,z,color,2.2)
   }else if(i===3){
    const shard=new T.Mesh(new T.OctahedronGeometry(.56),material)
    shard.scale.set(.56,1.32,.64);shard.position.set(x,h+1,z)
    crystals.push(shard);group.add(shard)
    glow(shard,map,0,0,0,color,4.7)
    b.rock(.54,.47,.53,stone,x,h,z)
   }else if(Math.abs(x)>3&&segmentDistance(x,z,0,0,p.fromX-p.x,p.fromZ-p.z)>2.6){
    const height=2+r()*6
    b.beam([x,h-.79,z],[x,h+height,z],.62,0x533b21,.37)
    b.beam([x,h+height-.12,z],[x,h+height+.012,z],.39,0x151a12)
    for(let n=0;n<4;n++)b.beam([x,h+.7,z],[x+Math.cos(n*1.57),h-.28,z+Math.sin(n*1.57)],.31,0x4e452b,.09)
    block(x,z,.55)
    glow(group,map,x,h+height,z,color,3.1)
   }
  }
  for(let k=0;k<21;k++){
   const a=k*6.283/21,x=4.36*Math.cos(a),z=4.36*Math.sin(a),h=floor(x,z)
   b.rock(.32,.13,.56,stone,x,h,z,0,-a)
   b.box(x,h+.14,z,.2,.026,.2,gold,0,-a+.78)
  }
  b.finish(group)
  const tracks=new T.Group()
  if(i===2){
   for(let k=0;k<10;k++){
    const x=Math.sin(k*.57)*.65+(k%2?.21:-.21),z=2.2-k*.76
    const hoof=new T.Mesh(new T.TorusGeometry(.132,.029,4,12,4.7),material)
    hoof.rotation.set(-Math.PI*.5,0,-.85+.41*Math.cos(k*.57))
    hoof.position.set(x,floor(x,z)+.085,z)
    tracks.add(hoof)
   }
   group.add(tracks)
  }
  // Tiny translucent sparks pick out the verge and stop inside the clearing.
  const count=210,pos=new T.Float32BufferAttribute(new Float32Array(count*3),3)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',pos)
  const sparks=new T.Points(geometry,new T.PointsMaterial({color,map,size:.65,depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
  sparks.frustumCulled=false;group.add(sparks)
  return (h:RideState,t:number)=>{
   group.visible=Math.hypot(h.x-p.x,h.z-p.z)<91
   if(!group.visible)return
   const done=!!(j.book.awakened&1<<i)
   const age=j.hidden===i?Math.max(0,(h.tick-j.revealTick)/60):10
   const burst=done?Math.min(1,age*1.33)*Math.exp(-age*.44):0
   for(const eye of eyes){
    eye.material.opacity=done?Math.min(1,age*2.5):0
    eye.scale.set(5+burst*6,done?(3+burst*8)*Math.min(1,age*2.2):0,1)
   }
   if(i===2){
    tracks.visible=done
    sparks.material.opacity=done&&age<3?.21+.79*Math.max(0,Math.cos(age*Math.PI*2))**2:1
   }
   bells.forEach((bell,n)=>bell.rotation.z=(.048+.77*burst)*Math.sin(t*3.92+n*.72))
   crystals.forEach((shard,n)=>{
    shard.position.y=floor(shard.position.x,shard.position.z)+(done?3:1)+.34*Math.sin(t+n)+2*burst
    shard.rotation.set(n*.3,t,n*.37)
   })
   for(let k=0;k<count;k++){
    const a=2.4*k+t*(.38+(k%3)*.084),d=2.61+1.76*Math.sin(k*19)
    if(k<55){
     const u=(k/55+t*.039)%1
     const x=(p.fromX-p.x)*(1-u)+Math.sin(a)*.85,z=(p.fromZ-p.z)*(1-u)+Math.cos(a)*.85
     pos.setXYZ(k,x,floor(x,z)+1+.42*Math.sin(t*3+k),z)
    }else if(i===3&&!done&&k<128){
     const orbit=(k-55)*Math.PI*2/73+t*.57
     const radius=1.77+.11*Math.sin(a)
     pos.setXYZ(k,radius*Math.cos(orbit),y+2.39+radius*Math.sin(orbit),.21*Math.cos(a))
    }else{
     const radius=d*(1+burst)
     const height=done?1.95+burst*(2+2*Math.cos(k))+.94*Math.sin(2*a):1.58+Math.sin(t+k*53)
     if(i===5&&done){
      const u=k*.041,phase=u*7+t*2
      pos.setXYZ(k,Math.cos(phase)*(1+u*.36),y+u+.47*Math.sin(t*2+u),Math.sin(phase)*(1+u*.36))
     }else pos.setXYZ(k,radius*Math.cos(a),y+height,radius*Math.sin(a))
    }
   }
   pos.needsUpdate=true
  }
 })
 return (h:RideState,t:number)=>{for(const f of updates)f(h,t)}
}
