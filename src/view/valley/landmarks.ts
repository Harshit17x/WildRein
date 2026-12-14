import * as T from 'three'
import {B,F,M,halfDeck,deckW,railW,trailX,terrain,millX,millZ,fenceRuns,stoneFence} from '../../world/surface.ts'
import {survey} from '../../world/land.ts'
import {rocks} from '../../world/planting.ts'
import {Batch,randomSource} from '../geometry.ts'
import {wind,type Maps} from './assets.ts'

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
 b.add(new T.CylinderGeometry(.27*h,.44*h,h*.8,12),brass,x,y,z)
 b.add(new T.CylinderGeometry(.46*h,.52*h,h*.12,12),0x985021,x,y-.39*h,z)
 b.add(new T.SphereGeometry(.122*h,8,5),dark,x,y-.54*h,z)
 b.box(x,y+h*.6,z,.08*h,.58*h,.08*h,iron)
}
function arch(scene:T.Scene,maps:Maps){
 const {x,s,height,span}=survey.arch,z=-s,y=terrain(x,z)
 const b=new Batch(),r=span/2+.69
 for(const side of [-1,1]){
  for(let j=0;j<17;j++){
   b.box(x+r*side,y-3.4+j,z,1.66+.32*Math.cos(j*.45),.98,2.84,choose(j+5),.012,j*.012,.01)
  }
  for(const top of [0,2,11.48,12.8])b.box(x+r*side,y+top,z,2.21,.49,3.04,cream)
 }
 for(let i=0;i<17;i++){
  const angle=(i+.5)*Math.PI/17
  b.box(x+Math.cos(angle)*r,y+height-3.84+r*Math.sin(angle),z,i===8?2.17:1.58,.744,3.1,choose(i+3),0,0,angle)
 }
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
 hubMesh.beam([0,0,-2.6],[0,0,.54],.64,wood)
 hubMesh.beam([0,0,.51],[0,0,.81],.41,brass)
 hubMesh.finish(wheel)
 for(let i=0;i<4;i++){
  const s=new Batch()
  const reach=survey.mill.reach
  s.box(0,reach*.5,0,.29,reach,.29,dark)
  for(let j=0;j<18;j++){
   const v=3.01+j*.57
   s.box(.98,v,.05,2.59,.09,.11,wood)
   if(i===0||j<15)s.box(1.06,v,.014,2.02,.59,.035,i===0?red:0xffe6b3,0,.045*Math.cos(j),.012)
  }
  for(let j=1;j<=4;j++)s.box(j*.523,7.86,.09,.066,9.81,.09,oak)
  const sail=s.finish(wheel)
  sail.rotation.z=Math.PI*.5*i
 }
 return wheel
}
function cottages(scene:T.Scene,maps:Maps){
 for(const [x,s,r,a] of survey.houses){
  const b=new Batch()
  b.box(0,1.37,0,8,5.44,5.7,0xf2d3a3)
  for(const side of [-1,1]){
   b.box(0,5.18,side*1.62,9.26,.33,4.37,0x864129,-side*.656)
   for(let k=0;k<9;k++)b.box(0,6.58-k*.322,side*(.075+k*.412),9.32,.118,.23,0xa05133,-side*.65)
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
   b.add(new T.CylinderGeometry(3.22,3.22,.23,3,1,false,Math.PI/2),0xcfb080,side*3.89,3.76,0,0,0,Math.PI/2)
  }
  for(let j=0;j<13;j++)b.box(j*.61-3.66,.26,2.86,.596,.46,.15,stone[j%5])
  b.box(-2.3,5.59,-.98,.9,3.72,1,0xcba57b)
  b.box(-2.3,7.32,-.98,1.07,.29,1.2,0x764334)
  const m=b.finish(scene,false,grain(maps,true))
  m.position.set(x,terrain(x,-s),-s);m.scale.setScalar(r);m.rotation.y=a
 }
}
function cloth(scene:T.Scene,time:{value:number}){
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
  scene.add(new T.Mesh(g,m))
 }
 return {banner,finish}
}

export function landmarks(scene:T.Scene,maps:Maps,time:{value:number}){
 const rand=randomSource(1720),streamers=cloth(scene,time),woodMat=grain(maps),rockMat=grain(maps,true)
 const tower=arch(scene,maps)
 cottages(scene,maps)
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
   b.box(x,1.23,z,.27,.12,.27,iron)
   b.box(x,1.36,z,.256,.13,.265,0xbb8247)
   if(j<10)b.beam([x,.18,z],[x,1.05,z-halfDeck/5],.067,oak)
   for(const v of [.24,1.03])b.box(x-.138*side,v,z,.04,.094,.094,dark)
   if(j%5===0){
    for(let k=0;k<6;k++)for(let l=0;l<3;l++)masonry.box(x,-.46-k*.46,z+(l-1)*.865+k%2*.19,1.26,.45,.83,choose(k+l))
   }
  }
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
  const mx=trailX(M)+side*5,my=terrain(mx,-M)
  post(mx,my,-M,4.5,true);streamers.banner(mx,my+4.35,-M,true)
  // Paired posts frame the fast line. Low arrows lead around both ends of the rail.
  for(const dir of [-1,1]){
   const s=F+dir*11,x=trailX(s)+side*5.67,y=terrain(x,-s)
   b.box(x,y+.65,-s,.133,1.54,.14,wood)
   b.box(x,y+1.34,-s,1.52,.48,.15,oak,0,0,-dir*side*.09)
   b.box(x,y+1.34,-s,.95,.071,.175,cream)
   for(const v of [-1,1]){
    b.box(x+side*.42,y+1.34+v*.084,-s,.39,.087,.187,cream,0,0,-v*side*.53)
   }
  }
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
 streamers.finish()
 b.finish(scene,true,woodMat);masonry.finish(scene,false,rockMat)
 const rubble=new Batch()
 for(const [x,s,r] of rocks()){
  const y=terrain(x,-s)
  rubble.add(new T.DodecahedronGeometry(1).scale(r,r*.71,r*.79),choose(Math.round(x+s)),x,y-.22*r,-s,rand(),s,rand()*.7)
 }
 for(let i=0;i<121;i++){
  const x=(5.7+rand()**2*51)*(rand()<.5?-1:1),s=B+(rand()-.5)*23
  const r=.35+rand()**3*1.17
  rubble.add(new T.DodecahedronGeometry(r).scale(1,.66,1),choose(i),x,Math.max(-1.4,terrain(x,-s)),-s,rand(),i)
 }
 rubble.finish(scene,false,rockMat)
 const wall=new Batch()
 for(const [u,v,j] of stoneFence){
   const y=terrain(u,-v)
   for(let k=0;k<3;k++)wall.box(u,y+.31*k-.14,-v,.886,.324,.69,choose(k+j),0,.12*Math.cos(j*.4),.044*Math.sin(j))
   wall.box(u,y+.72,-v,.938,.142,.91,choose(j-2),0,.094*Math.cos(j*.4),.035)
 }
 wall.finish(scene,false,rockMat)
 const wheel=mill(scene,maps)
 return {wheel,tower}
}
