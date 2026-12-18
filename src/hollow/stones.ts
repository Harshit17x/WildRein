import * as T from 'three'
import {Batch,randomSource} from '../view/geometry.ts'
import {glow} from '../jungle/gorge.ts'
import {line,rails} from './pursuit.ts'
import {abbey,floor,lane,pools} from './road.ts'
import type {GhostRoad} from './story.ts'
import {ease} from '../world/surface.ts'

const ash=0x514761,iron=0x302334,trim=0x937b69,gold=0xe5ab58,roof=0x273044
function arch(b:Batch,x:number,y:number,z:number,r:number){
 const spring=y+r*1.08
 for(const side of [-1,1]){
  const u=x+side*r
  b.box(u,y+r*.51,z,r*.22,r*1.29,r*.26,ash)
  for(const h of [.05,.28,1.035,1.12])b.box(u,y+r*h,z,r*.32,r*.062,r*.33,trim)
  b.beam([u,spring,z],[u,spring+r*.75,z],r*.163,roof,.015)
  for(let j=0;j<6;j++){
   const point=(a:number)=>[x+side*r*(1-Math.pow(a,1.55)),spring+r*(1.64*a-.52*a*a),z]
   b.beam(point(j/6),point((j+1)/6),r*.135,j%2?ash:trim)
  }
 }
 b.box(x,spring+1.12*r,z,r*.22,r*.22,r*.36,trim,0,0,.785)
}
function bell(b:Batch,x:number,y:number,z:number){
 b.beam([x,y,z],[x,y-1.4,z],.047,iron)
 b.beam([x,y-1.2,z],[x,y-2.35,z],.36,gold,.78)
 b.beam([x,y-2.29,z],[x,y-2.44,z],.86,0xfad080)
 b.rock(.18,.26,.18,gold,x,y-2.51,z)
}

function church(scene:T.Scene,w:GhostRoad,map:T.Texture){
 const z=-abbey-22,b=new Batch(),glass=new Batch()
 arch(b,0,0,z,6.5)
 for(const k of [-1,1]){
  const x=k*10
  b.box(x,10,z,6,20,6,ash)
  for(let h=0;h<24;h+=6)b.box(x,h,z,6.55,.58,6.55,trim)
  for(let h=2;h<21;h+=6){
   b.box(x,h+1,z+3,1.68,3.78,.19,iron)
   for(const f of [-1,1])glass.box(x+.35*f,h+1,z+3.11,.42,3.2,.04,h===14?0xb0fff6:0xffb35a)
  }
  b.add(new T.ConeGeometry(5.3,k===1?15:9,4),roof,x,k===1?27:24,z,0,.785)
  b.beam([x,22,z],[x,29+(k===1?7:0),z],.14,gold,.03)
  w.ground.block(x,-z,3.2)
  for(let j=0;j<6;j++){
   const u=k*(11+j*.64),v=z+8+j*8
   const h=6+4*Math.sin(j*37)
   b.beam([u,-1,v],[u,h,v],1.16,ash,.82)
   b.box(u,h,v,2.15,.55,2.15,trim)
   if(j<4)b.beam([u,h,v],[u-k*2.7,h+2.4,v],.56,ash)
   w.ground.block(u,-v,1)
  }
 }
 const y=9
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8,u=Math.sin(a),v=Math.cos(a)
  b.beam([0,y,z],[u*4.15,y+v*4.15,z],.105,iron)
  glass.rock(.5,1.52,.18,i%2?0xffcf6e:0xa9edff,2.32*u,y+2.32*v,z,0,0,-a)
  glass.rock(.24,.24,.15,0xfff8d7,3.8*u,y+3.8*v,z)
 }
 for(const r of [1.2,3.6,4.25])b.add(new T.TorusGeometry(r,.18,5,32),trim,0,y,z)
 glass.add(new T.CircleGeometry(1.17,32),0xfff6bf,0,y,z+.05)
 glow(scene,map,0,y,z+.5,0xffce90,21)
 bell(b,0,4.9,z)
 b.finish(scene);glass.finish(scene,false,new T.MeshBasicMaterial({vertexColors:true}))
}

export function landmarks(scene:T.Scene,w:GhostRoad,map:T.Texture){
 const r=randomSource(874),lamps:{x:number,y:number,z:number}[]=[]
 const halos:T.Sprite[]=[],ripples:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>[][]=[]
 function lamp(b:Batch,light:Batch,x:number,s:number){
  const y=floor(x,s),z=-s
  b.beam([x,y-.55,z],[x,y+1.63,z],.146,iron,.093)
  for(const v of [1.5,2.21])b.box(x,y+v,z,.64,.102,.63,gold)
  b.beam([x,y+2.24,z],[x,y+2.63,z],.47,iron,.06)
  light.box(x,y+1.87,z,.38,.67,.38,0xffdb7a)
  for(const k of [-1,1])b.box(x+k*.21,y+1.87,z+.21,.035,.7,.045,iron)
  const halo=glow(scene,map,x,y+1.85,z+.08,0xff872e,6.3)
  lamps.push({x,y:y+1.86,z});halos.push(halo)
  w.ground.block(x,s,.18)
 }
 const b=new Batch(),light=new Batch()
 const flood=new T.Mesh(new T.PlaneGeometry(217,112),new T.MeshPhongMaterial({color:0x164453,specular:0x91f3fd,shininess:38}))
 flood.rotation.x=-Math.PI/2;flood.position.set(0,-1.07,-519);scene.add(flood)
 for(let j=0;j<220;j++){
  const s=478+r()*82,x=202*r()-101
  if(floor(x,s)< -1.1)light.box(x,-1.054,-s,.24+r()*1.8,.015,.047,0x578da2)
 }
 const embers=new Batch()
 for(const k of [-1,1]){
  // The flooded nave has only its stone spine and the tops of the windows left.
  for(let j=0;j<5;j++){
   const s=488+j*15,x=k*(lane(s)-23)
   arch(b,x,-4,-s,5.6)
   for(const side of [-1,1])w.ground.block(x+5.6*side,s,.61)
  }
  for(let s=482;s<555;s+=3.5){
   const x=k*lane(s)
   for(const side of [-1,1]){
    const u=x+side*5.8,y=floor(u,s)
    b.box(u,y+.22,-s,.78,.49,3.55,ash,0,Math.atan2(k*(lane(s-2)-lane(s+2)),4))
    w.ground.block(u,s,.41,1.74)
   }
  }
  // Old post wheels at the bellmaker's yard.
  for(let i=0;i<4;i++){
   const s=183+i*12,x=k*(lane(s)+9),y=floor(x,s)+2.9
   b.add(new T.TorusGeometry(3.7,.31,6,18),0x573328,x,y,-s,0,0,k*.12)
   for(let j=0;j<10;j++)b.beam([x,y,-s],[x+3.7*Math.sin(j*.628),y+3.7*Math.cos(j*.628),-s],.134,trim)
   b.beam([x,y,-s-1],[x,y,-s+1],.49,iron)
   w.ground.block(x,s,3.7,.66)
  }
  // Foxfire Close. Dozens of paper lights carry notes in the branches.
  for(let j=0;j<89;j++){
   const s=720+r()*198,x=k*lane(s)+r()*19-9.5,y=floor(x,s)+4.9+r()*8.6
   embers.box(x,y,-s,.44,.73,.44,j%3?0xffb64b:0xffdec4)
   for(const u of [-1,1])b.box(x,y+.36*u,-s,.51,.089,.51,iron)
   b.beam([x,y+.4,-s],[x,y+5.5,-s],.014,iron)
   b.box(x,y-.78,-s,.2,.79,.067,0x9b2839,0,0,.21)
  }
 }
 embers.finish(scene,false,new T.MeshBasicMaterial({vertexColors:true}))
 arch(b,0,0,-16,5.7);bell(b,0,11.7,-16)
 for(const k of [-1,1]){
  b.box(k*4.85,3.94,-15,.76,3.8,.13,0x1da56c,0,0,-k*.08)
  b.box(k*4.85,3.58,-14.87,.41,.41,.13,gold,0,0,.785)
 }
 for(const k of [-1,1]){
  w.ground.block(k*5.7,16,.67)
  for(const s of [12,48,947,984])lamp(b,light,k*4.45,s)
 }
 // Low, layered silhouettes around the old burial ground.
 for(let i=0;i<105;i++){
  const x=(r()>.5?-1:1)*(7.9+r()*34),s=8+r()*70,y=floor(x,s),lean=(r()-.5)*.37
  const h=.75+r()*1.61
  b.box(x,y+h*.38,-s,.79,h,.39,ash,0,.21,lean)
  b.box(x,y+h*.62,-s,1.48,.24,.43,trim,0,.21,lean)
  b.rock(.45,.22,.53,0x354a41,x,y+h*.84,-s)
  w.ground.block(x,s,.46)
 }
 for(const [i,p] of pools.entries()){
  for(const k of [-1,1]){
   lamp(b,light,k*4.48,p.s+1);lamp(b,light,k*6.85,p.s+15)
   for(const d of [51,97,132,176,223,260]){
    const s=p.s+d
    lamp(b,light,k*(lane(s)+5.45),s)
   }
   const x=k*p.width,s=p.s+139,y=floor(x,s)
   arch(b,x,y,-s,6.1);bell(b,x,y+12.45,-s)
   for(const v of [-1,1]){
    const u=x+v*6.1
    w.ground.block(u,s,.72)
    for(let n=0;n<6;n++){
     const col=u+v*(1.7+n*2),rows=[10,8,6,7,5,3][n],top=y+rows*.76
     b.box(col,y-1.5,-s,2.07,3.1,1.21,ash)
     for(let row=0;row<rows;row++){
      const stone=[0x574b5d,0x625363,0x514760,0x453f53][(n*3+row*5+i)%4]
      b.box(col,y+row*.76+.38,-s,1.97,.743,1.24+.09*Math.sin(row*2+n),stone)
     }
     b.box(col,top,-s,2.09,.19,1.53,trim)
     for(let leaf=0;leaf<4;leaf++){
      const a=col+Math.sin(n+leaf*4)*.88
      b.rock(.44,.27,.46,0x34554a,a,top+.13,-s+.53)
      b.beam([a,top,-s+.77],[a+.23,top-1.15-.78*Math.cos(leaf+n),-s+.87],.092,0x246452,.019)
     }
     if(n===2){
      b.box(col,y+2.9,-s+.71,.96,2.68,.11,iron)
      for(const m of [-1,1])light.box(col+.18*m,y+2.9,-s+.78,.22,2.31,.09,i===1?0x91edfd:0xffc774)
     }
     w.ground.block(col,s,1,.71)
    }
    b.box(u-v*.93,y+4.6,-s,.84,3.2,.11,i===1?0x347876:0x852a44)
    light.box(u-v*.93,y+4.7,-s+.08,.38,.38,.04,0xffcf71,0,0,.785)
   }
  }
  const water=new T.Mesh(new T.CircleGeometry(7,64),new T.MeshBasicMaterial({color:0x142e49}))
  water.rotation.x=-Math.PI/2;water.position.set(0,.068,-p.s-10);scene.add(water)
  const rings=[]
  for(let n=0;n<4;n++){
   const ring=new T.Mesh(new T.RingGeometry(.985,1,62),new T.MeshBasicMaterial({color:0x74e6f8,transparent:true,depthWrite:false}))
   ring.rotation.x=-Math.PI/2;ring.position.set(0,.081,-p.s-10);scene.add(ring);rings.push(ring)
  }
  ripples.push(rings)
  for(let n=0;n<86;n++){
   const a=r()*6.28,rad=6.94+r()*.83
   if(Math.abs(Math.sin(a))>.54)b.rock(.64,.11+r()*.44,.47,ash,Math.sin(a)*rad,0,-p.s-10+Math.cos(a)*rad)
   const d=r()*6.85
   light.box(d*Math.cos(a),.087,-p.s-10+d*Math.sin(a),.046+r()*.21,.014,.038,0x73b5ba)
  }
  // Hanging strips of green post cloth mark the edge of the mirror.
  for(const k of [-1,1])for(let j=0;j<3;j++){
   const x=k*(7.1+j),s=p.s+9+j*1.9
   b.beam([x,-.3,-s],[x,5,-s],.11,iron)
   b.box(x,3.9,-s,.54,2.1,.065,0x179073,0,0,k*.1)
   b.box(x,3.5,-s+.06,.26,.26,.03,gold,0,0,.785)
  }
 }
 b.finish(scene);light.finish(scene,false,new T.MeshBasicMaterial({vertexColors:true}))
 church(scene,w,map)
 // Arches and luminous guide stones exist on both approaches. The silver
 // rails and the chain of mist appear only during the optional pursuit.
 const chain=new Batch()
 for(const s of rails){
  const x=line(s),y=floor(x,s)
  chain.beam([x-5.7,y+.48,-s],[x+5.7,y+.48,-s],.108,0xc5ffff)
  for(let k=-4;k<=4;k+=2)chain.box(x+k,y+.49,-s,.37,.37,.24,0x59c7ef,0,0,.785)
 }
 for(let s=26;s<abbey;s+=5){
  for(const k of [-1,1])chain.rock(.16,.23,.16,0x9decff,line(s)+4.24*k,floor(line(s),s)+.22,-s)
 }
 const fence=chain.finish(scene,false,new T.MeshBasicMaterial({vertexColors:true}))
 const flame=new T.PointLight(0xff963e,25,12,1.65)
 scene.add(flame)
 return (x:number,z:number,t:number)=>{
  fence.visible=!!w.run
  let nearest=Infinity,index=0
  for(const [i,p] of lamps.entries()){
   const d=(p.x-x)**2+(p.z-z)**2
   if(d<nearest){nearest=d;index=i}
   halos[i].visible=d<118*118
   if(halos[i].visible)halos[i].material.opacity=.88+.094*Math.cos(t*4+i)
  }
  flame.position.copy(lamps[index]);flame.intensity=(30+Math.sin(t*6)*3)*ease((13-Math.sqrt(nearest))/4)
  ripples.forEach((rows,i)=>rows.forEach((ring,j)=>{
   const u=(t*.42+j/4)%1
   ring.scale.setScalar(.07+6.92*u)
   ring.material.opacity=(1-u)*(w.fork===i?.83-.72*ease(w.hold/64):.68)
  }))
 }
}
