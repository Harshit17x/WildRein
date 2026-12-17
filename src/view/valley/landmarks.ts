import * as T from 'three'
import {B,F,M,halfDeck,deckW,railW,trailX,terrain,millX,millZ,fenceRuns,stoneFence} from '../../world/surface.ts'
import {pitchedRoof,voussoirs} from '../joinery.ts'
import {waymarks,signs} from './waymarks.ts'
import {survey} from '../../world/land.ts'
import {rocks} from '../../world/planting.ts'
import {Batch,randomSource} from '../geometry.ts'
import type {Maps} from './assets.ts'
import {wind} from './wind.ts'
import {pack,unpack} from '../generation/buffers.ts'

const wood=0x935934,oak=0x613923,dark=0x3c271d,red=0xba261b,cream=0xffedc7,iron=0x3d3830,brass=0xe3a849
const stone=[0x88765d,0x988671,0xaa9c85,0xb8a78b,0x867963]
const choose=(i:number)=>stone[Math.abs(i)%stone.length]
const tau=Math.PI*2
function grain(maps:Maps,rough=false){
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 mat.customProgramCacheKey=()=>rough?'mineral':'joinery'
 mat.onBeforeCompile=s=>{
  s.uniforms.dust={value:maps.grit}
  s.vertexShader='varying vec3 pt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npt=position;')
  s.fragmentShader='varying vec3 pt; uniform sampler2D dust;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 uvWood=vec2(pt.x*.13+pt.y*.27,pt.z*1.21+pt.y*.24);
   float v=texture2D(dust,`+(rough?'vec2(pt.x+pt.z,pt.y-pt.x*.3)*.21':'uvWood')+`).r;
   float speck=texture2D(dust,pt.xz*1.8+pt.xy*.36).r;
   diffuseColor.rgb*=clamp(.18+v+.28*speck,.42,1.34);`)
 }
 return mat
}

function bell(b:Batch,x:number,y:number,z:number,h:number){
 const profile=[[.16,.44],[.25,.36],[.31,.04],[.37,-.21],[.51,-.39],[.51,-.45],[.446,-.45],[.32,-.22],[.20,.23],[.016,.27]]
 b.add(new T.LatheGeometry(profile.reverse().map(([r,v])=>new T.Vector2(r*h,v*h)),16),brass,x,y,z)
 b.beam([x,y+.3*h,z],[x,y-.54*h,z],.042*h,dark)
 b.add(new T.SphereGeometry(.119*h,8,5),dark,x,y-.53*h,z)
 for(const [r,v] of [[.265,.31],[.496,-.395]])b.add(new T.TorusGeometry(r*h,.026*h,4,18),0x985021,x,y+v*h,z,Math.PI/2)
 b.box(x,y+h*.6,z,.08*h,.58*h,.08*h,iron)
}
function arch(scene:T.Scene,maps:Maps){
 const {x,s,height,span}=survey.arch,z=-s,y=terrain(x,z)
 const b=new Batch(),r=span/2+.69
 for(const side of [-1,1]){
  for(let j=0;j<17;j++){
   b.box(x+r*side,y-3.4+j,z,1.66+.19*Math.cos(j*.45),.991,2.84,choose(j+5),0,j*.005)
   if(!j)b.box(x+r*side,y+4.48,z,1.38,16.68,2.54,dark)
  }
  for(const top of [0,2,11.48,12.8])b.box(x+r*side,y+top,z,2.21,.49,3.04,cream)
 }
 voussoirs(b,x,y+height-3.84,z,r,1.58,3.1,17,stone)
 b.box(x,y+12.8,z,span+.14,.49,.43,wood)
 bell(b,x,y+10.68,z,2.53)
 const m=b.finish(scene,false,grain(maps,true));m.name='Bell arch'
 return m
}
export function mill(scene:T.Scene,maps:Maps,x=millX,z=millZ,y=terrain(x,z)){
 const b=new Batch()
 const hub=survey.mill.hub
 b.add(new T.CylinderGeometry(2.76,4.14,18,28),0xffe3b3,x,y+8,z)
 b.add(new T.ConeGeometry(3.62,4.86,24),0x343638,x,y+19.19,z)
 for(let i=0;i<7;i++)b.add(new T.CylinderGeometry(3.6-i*.45,3.74-i*.45,.36,24),0x524337,x,y+16.87+i*.595,z)
 for(const h of [3.88,4.23,16.56])b.add(new T.CylinderGeometry(h>6?3.35:4.38,h>6?3.35:4.38,.26,24),oak,x,y+h,z)
 for(let j=0;j<3;j++)for(let i=0;i<30;i++){
  const t=tau*(i+j*.49)/30
  b.box(x+4.01*Math.sin(t),y+.24+j*.55,z+4.01*Math.cos(t),.824,.53,.33,choose(i+3*j),0,t)
 }
 for(let j=0;j<4;j++){
  const wy=[1.5,6.64,10.6,14.57][j],r=[4.14,3.58,3.26,2.97][j]
  for(let i=0;i<4;i++){
   const t=i*Math.PI/2,px=x+r*Math.sin(t),pz=z+r*Math.cos(t)
   const w=j?.79:1.56,h=j?1.51:3.18
   b.box(px,y+wy,pz,w+.22,h+.21,.27,0xbc905c,0,t)
   b.box(px,y+wy,pz,w,h,.33,j?0x2b3230:dark,0,t)
   b.box(px,y+wy-h/2,pz,w+.47,.17,.67,cream,0,t)
   b.box(px,y+wy+h*.5,pz,w+.55,.17,.54,wood,0,t)
   b.box(px,y+wy,pz,.07,h,.38,wood,0,t)
   b.box(px,y+wy,pz,w,.07,.38,wood,0,t)
  }
 }
 for(let i=0;i<27;i++){
  const t=i*tau/27,dx=Math.sin(t),dz=Math.cos(t)
  b.beam([x+3.41*dx,y+2.55,z+3.41*dz],[x+4.27*dx,y+3.94,z+4.27*dz],.109,wood)
 }
 b.beam([x,y+21,z],[x,y+22.83,z],.08,iron)
 b.add(new T.SphereGeometry(.22,8,5),brass,x,y+22.31,z)
 const tower=b.finish(scene,true,grain(maps,true))
 tower.name='Red Sail Mill'
 const wheel=new T.Group()
 wheel.position.set(x,y+hub,z+4.88);scene.add(wheel)
 const hubMesh=new Batch()
 // A handrail on the maintenance deck, anchored by the diagonal struts.
 for(let j=0;j<24;j++){
  const a=j*tau/24,next=a+tau/24
  const p=(t:number,h:number)=>[x+4.24*Math.sin(t),y+h,z+4.24*Math.cos(t)]
  hubMesh.beam(p(a,4.22),p(a,5.29),.064,oak)
  hubMesh.beam(p(a,5.27),p(next,5.27),.065,wood)
 }
 hubMesh.finish(scene,false,grain(maps))

 hubMesh.beam([0,0,-2.6],[0,0,.54],.64,wood)
 hubMesh.beam([0,0,.51],[0,0,.81],.41,brass)
 const canvas=new Batch()
 for(let i=0;i<4;i++){
  const reach=survey.mill.reach
  const blade=new Batch()
  blade.box(0,reach*.5,0,.29,reach,.29,dark)
  for(let j=0;j<18;j++){
   const v=3.01+j*.563
   blade.box(.98,v,.072,2.59,.09,.11,wood)
  }
  for(let j=1;j<=4;j++)blade.box(j*.523,7.8,.13,.066,9.81,.09,oak)
  // A single billowed surface behind the lattice, with no overlapping panels.
  const sail=new T.PlaneGeometry(2.02,i===0?9.74:8.3,6,18),p=sail.attributes.position
  for(let k=0;k<p.count;k++){
   const u=sail.attributes.uv.getX(k),v=sail.attributes.uv.getY(k)
   p.setZ(k,-.027-.186*Math.sin(u*Math.PI)*Math.sin(v*Math.PI))
  }
  sail.computeVertexNormals()
  const cloth=new Batch()
  cloth.add(sail,i===0?red:0xffe6b3,1.077,i===0?7.83:7.11,0)
  hubMesh.append(blade,Math.PI*.5*i)
  canvas.append(cloth,Math.PI*.5*i)
 }
 hubMesh.finish(wheel)
 canvas.finish(wheel,true,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 return wheel
}
function cottages(scene:T.Scene,maps:Maps){
 // All cottages share one immutable facade. Only their placement varies.
 let cottage:T.Mesh|undefined
 for(const [x,s,r,a] of survey.houses){
  if(cottage){
   const m=cottage.clone()
   m.position.set(x,terrain(x,-s),-s);m.scale.setScalar(r);m.rotation.y=a
   scene.add(m)
   continue
  }
  const b=new Batch()
  b.box(0,1.37,0,8,5.44,5.7,0xf2d3a3)
  pitchedRoof(b,0,4.09,0,2.85,4,.78,Math.PI/2,0xdcb987,0x954429,oak)
  b.box(0,-.67,0,8.17,1.95,5.84,0x83705b)
  for(const side of [-1,1]){
   for(const k of [-1,1])b.box(k*3.91,2.08,2.79*side,.25,4.12,.26,oak)
   for(let j=-6;j<=6;j++)if(Math.abs(j)>1)b.box(j*.61,.26,2.91*side,.596,.46,.15,stone[Math.abs(j)%5])
   for(let j=-1;j<=1;j++){
    b.box(2.55*j,1.64,2.9*side,1.09,j?1.42:3.38,.15,0x3c3326)
    b.box(2.55*j,1.64,2.9*side,.082,j?1.44:3.4,.24,wood)
    b.box(2.55*j,1.64,2.9*side,1.12,.083,.23,wood)
    if(j){
     b.box(2.55*j,.91,3.02*side,1.41,.14,.54,oak)
     for(const hinge of [-1,1]){
      b.box(2.55*j+hinge*.85,1.64,2.94*side,.5,1.6,.16,0x356359)
      for(const v of [1.13,2.11])b.box(2.55*j+hinge*.85,v,3.04*side,.43,.09,.06,iron)
     }
    }else{
     for(let k=0;k<6;k++)b.box(-.48+k*.19,1.55,3.04*side,.179,3.01,.088,k%2?wood:oak)
     b.box(.33,1.49,3.13*side,.12,.12,.07,brass)
     b.box(0,.08,3.33*side,1.8,.28,.82,0xac9677)
    }
   }
   for(const k of [-1,1]){
    b.box(4*side,1.94,k*1.34,.12,1.54,1.23,dark)
    b.box(4.08*side,1.94,k*1.34,.08,1.31,1,0x66828a)
    b.box(4.14*side,1.94,k*1.34,.07,1.4,.082,cream)
    b.box(4.14*side,1.94,k*1.34,.07,.085,1.13,cream)
    b.box(4.12*side,1.16,k*1.34,.41,.133,1.42,oak)
   }
  }
  b.box(-2.3,7.48,-.98,.72,.045,.81,dark)
  b.box(-2.3,5.59,-.98,.9,3.72,1,0xcba57b)
  b.box(-2.3,7.32,-.98,1.07,.29,1.2,0x764334)
  const m=cottage=b.finish(scene,false,grain(maps,true))
  m.position.set(x,terrain(x,-s),-s);m.scale.setScalar(r);m.rotation.y=a
 }
}
function cloth(){
 const p:number[]=[],cols:number[]=[],idx:number[]=[],move:number[]=[]
 const banner=(x:number,y:number,z:number,tail:boolean)=>{
  const rows=8,n=24,w=tail?3.46:2.06,h=tail?1.05:.71
  for(let i=0;i<=n;i++)for(let j=0;j<=rows;j++){
   const u=i/n,v=j/rows,k=p.length/3
   p.push(x+w*u*(1-.23*(1-Math.abs(v*2-1))),y-h*v-.32*u,z+.19*u*Math.sin(u*9))
   const col=new T.Color(j===1||j===7?0xffbb53:u<.06?0x971614:0xdb2215).multiplyScalar(.89+.22*Math.sin(u*9))
   cols.push(col.r,col.g,col.b);move.push(u)
   if(i&&j)idx.push(k-rows-2,k-rows-1,k,k-rows-2,k,k-1)
  }
 }
 const finish=()=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  g.setAttribute('cloth',new T.Float32BufferAttribute(move,1));g.setIndex(idx)
  return pack(g)
 }
 return {banner,finish}
}

export function structures(){
 const rand=randomSource(1720),streamers=cloth()
 const b=new Batch(),masonry=new Batch()
 function post(x:number,y:number,z:number,h:number,gold=false){
  b.box(x,y+h*.45,z,.204,h*1.12,.204,oak)
  b.box(x,y+h,z,.23,.19,.23,iron)
  b.add(new T.SphereGeometry(.133,8,5),gold?brass:wood,x,y+h+.14,z)
 }
 const a=B-halfDeck
 for(let j=0;j<72;j++){
  const z=-a-(j+.5)*halfDeck/36
  b.box(0,-.117,z,deckW*2+.57,.244,halfDeck/36-.011,[0xb47b48,0xba895d,0xca9051,0xa97342][j%4],0,.0015*(rand()-.5))
  for(const side of [-1,1])b.box(side*3.81,.013,z,.067,.013,.067,dark)
 }
 for(const side of [-1,1]){
  const x=deckW*side
  for(let j=0;j<=10;j++){
   const z=-a-j*halfDeck/5
   b.box(x,.46,z,.25,1.77,.24,wood)
   b.box(x,1.23,z,.272,.12,.272,iron)
   b.box(x,1.36,z,.256,.13,.265,0xbb8247)
   b.box(x,1.45,z,.31,.071,.318,oak)
   b.box(x,.31,z,.268,.092,.263,iron)
   b.add(new T.CylinderGeometry(.17,.21,.128,4),0xbe8251,x,1.536,z,0,.785)
   if(j<10)b.beam([x,.18,z],[x,1.05,z-halfDeck/5],.067,oak)
   for(const v of [.24,1.03])b.box(x-.138*side,v,z,.04,.094,.094,dark)
   if(j%5===0){
    for(let k=0;k<6;k++)for(let l=0;l<3;l++)masonry.box(x,-.46-k*.46,z+(l-1)*.865+k%2*.19,1.26,.45,.83,choose(k+l))
   }
  }
  b.box(x,1.185,-B,.219,.083,halfDeck*2+.19,oak)
  for(const y of [.21,1.07])b.box(x,y,-B,.155,.17,halfDeck*2,wood)
  b.box(x,-.27,-B,.32,.38,halfDeck*2+.42,dark)
  post(x,0,-a,3.97,true);streamers.banner(x,3.87,-a,side>0)
  if(side<0){
   for(const s of [a+4.9,B]){
    b.box(x+.13,1.12,-s,.19,1.07,.99,0x63361d)
    bell(b,x+.35,1.21,-s,.53)
    for(let k=-1;k<=1;k++)b.box(x+.24,.839,-s+k*.17,.04,.15,.045,brass)
   }
  }
  const f=trailX(F)+side*railW
  post(f,terrain(f,-F),-F,2.61,true)
  streamers.banner(f,terrain(f,-F)+2.55,-F,false)
  for(const [s1,s2] of fenceRuns){
   let prev=[0,0,0]
   for(let k=0;k<=8;k++){
    const s=s1+k*(s2-s1)/8,x0=trailX(s)+side*6.6,y=terrain(x0,-s)
    b.box(x0,y+.51,-s,.16,1.18,.17,wood,0,rand()*.15,.03*side)
    if(k)for(const height of [.45,.94])b.beam([x0,y+height,-s],[prev[0],prev[1]+height,prev[2]],.069,wood)
    prev=[x0,y,-s]
   }
  }
 }
 for(let j=0;j<17;j++){
  const w=2*railW/17
  for(const y of [.14,.37])b.box(trailX(F)-railW+(j+.5)*w,terrain(trailX(F),-F)+y,-F,w,.16,.17,j%2?cream:red)
 }
 const markers=waymarks(b)
 const rubble=new Batch()
 for(const [x,s,r] of rocks()){
  const y=terrain(x,-s)
  rubble.rock(r,r*.71,r*.79,choose(Math.round(x+s)),x,y-.22*r,-s,rand(),s,rand()*.7)
 }
 for(let i=0;i<121;i++){
  const x=(5.7+rand()**2*51)*(rand()<.5?-1:1),s=B+(rand()-.5)*23
  const r=.35+rand()**3*1.17
  rubble.rock(r,r*.66,r,choose(i),x,Math.max(-1.4,terrain(x,-s)),-s,rand(),i)
 }
 const wall=new Batch()
 for(const [u,v,j] of stoneFence){
   const y=terrain(u,-v)
   for(let k=0;k<3;k++)wall.box(u,y+.31*k-.14,-v,.886,.324,.69,choose(k+j),0,.12*Math.cos(j*.4),.044*Math.sin(j))
   wall.box(u,y+.72,-v,.938,.142,.91,choose(j-2),0,.094*Math.cos(j*.4),.035)
 }
 return {markers,cloth:streamers.finish(),wood:pack(b.bake()),masonry:pack(masonry.bake()),
  rubble:pack(rubble.bake()),wall:pack(wall.bake())}
}

export function landmarks(scene:T.Scene,maps:Maps,time:{value:number}){
 arch(scene,maps)
 cottages(scene,maps)
 const wheel=mill(scene,maps)
 const woodMat=grain(maps),rockMat=grain(maps,true)
 function install(data:ReturnType<typeof structures>){
  signs(scene,data.markers)
  const m=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
  m.onBeforeCompile=s=>{
   s.uniforms.clock=time
   s.vertexShader='uniform float clock;attribute float cloth;\n'+wind+'\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float sway=gust(position,clock);
   transformed.z+=cloth*(.34*sway+.32*sin(11.*cloth-5.*clock+position.y));
   transformed.y+=cloth*(.23*sway+.14*sin(cloth*9.-clock*3.8));
   `)
  }
  scene.add(new T.Mesh(unpack(data.cloth),m))
  const bridge=new T.Mesh(unpack(data.wood),woodMat)
  bridge.castShadow=bridge.receiveShadow=true
  scene.add(bridge)
  for(const raw of [data.masonry,data.rubble,data.wall])scene.add(new T.Mesh(unpack(raw),rockMat))
 }
 return {wheel,install}
}
