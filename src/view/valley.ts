import * as T from 'three'
import {B,F,M,halfDeck,deckW,railW,trailX,terrain,trees,millX,millZ,fenceRuns} from '../world/surface.ts'
import {Batch,randomSource} from './geometry.ts'
import {ground,meadow} from './ground.ts'
import {horizon} from './sky.ts'
const wood=0x85502d, dark=0x55321e,red=0xb93018,cream=0xf6dfac
function structures(scene:T.Scene){
 const b=new Batch(),rand=randomSource(911)
 function banner(x:number,y:number,z:number){
  b.beam([x,y,z],[x,y+3.35,z],.069,dark,.046)
  b.add(new T.SphereGeometry(.094,6,4),0xe4a23c,x,y+3.37,z)
  for(let j=0;j<13;j++){
   b.box(x+.108*j,y+2.92+Math.sin(j*.6)*.099,z+Math.sin(j*.63)*.11,.155,.63-j*.034,.054,red,0,-.16)
  }
 }
 for(let j=0;j<72;j++){
  b.box(0,-.105,-B-halfDeck+(j+.5)*halfDeck/36,deckW*2+.5,.23,halfDeck/36-.012,[0xbf8853,0xab774b,0xb78252][j%3])
 }
 for(const sign of [-1,1]){
  const x=sign*deckW
  for(let j=0;j<=10;j++){
   const z=-B-halfDeck+j*halfDeck/5
   b.box(x,.48,z,.23,1.62,.24,wood)
   b.box(x,1.25,z,.26,.1,.27,dark)
   if(j<10)b.beam([x,.18,z],[x,1.05,z+halfDeck/5],.067,wood)
  }
  for(const y of [.21,1.07])b.box(x,y,-B,.155,.17,halfDeck*2,wood)
  const f=trailX(F)+sign*railW
  banner(f,terrain(f,-F),-F)
  b.box(f,.38+terrain(f,-F),-F,.24,1.27,.26,cream)
  banner(x,0,-B+halfDeck)
  banner(trailX(M)+sign*5,terrain(trailX(M)+sign*5,-M),-M)
  for(const [s1,s2] of fenceRuns){
   const offset=sign*6.6
   let prev=[0,0,0]
   for(let k=0;k<=8;k++){
    const s=s1+k*(s2-s1)/8,x0=trailX(s)+offset,y=terrain(x0,-s)
    b.box(x0,y+.51,-s,.16,1.18,.17,wood,0,rand()*.15,.03*sign)
    if(k){
     for(const height of [.45,.94])b.beam([x0,y+height,-s],[prev[0],prev[1]+height,prev[2]],.075,wood)

    }
    prev=[x0,y,-s]
   }
  }
 }
 for(let j=0;j<17;j++){
  const w=2*railW/17
  for(const y of [.14,.37])b.box(trailX(F)-railW+(j+.5)*w,terrain(trailX(F),-F)+y,-F,w,.16,.17,j%2?cream:red)
 }
 const mx=millX,my=terrain(mx,millZ),mz=millZ
 b.add(new T.CylinderGeometry(2.4,3.65,13,14),0xffefd0,mx,my+6,mz)
 b.add(new T.ConeGeometry(3.46,4.8,14),0x714132,mx,my+14.6,mz)
 for(const y of [4.5,11.9])b.add(new T.CylinderGeometry(3.35,3.35,.26,16),wood,mx,my+y,mz)
 for(const y of [1.25,7.8])b.box(mx,my+y,mz+(y<3?3.48:2.79),1.3,y<3?2.55:1.6,.38,dark)
 const wheel=new T.Group()
 wheel.position.set(mx,my+10.6,mz+3.65);scene.add(wheel)
 for(let i=0;i<4;i++){
  const arm=new T.Group(),s=new Batch()
  arm.rotation.z=Math.PI*.5*i
  s.box(0,4,0,.18,8,.21,dark)
  s.box(.74,5.16,.1,1.26,5.7,.07,i===0?red:cream)
  for(let j=0;j<10;j++)s.box(.74,2.3+.63*j,.17,1.5,.064,.08,wood)
  s.box(1.37,5.16,.2,.09,5.86,.08,dark)
  s.finish(arm);wheel.add(arm)
 }
 b.finish(scene)
 return wheel
}
function grove(scene:T.Scene){
 const rand=randomSource(171)
 for(let i=0;i<4;i++){
  const b=new Batch()
  for(const [x,z,r] of trees){
   if(Math.floor((-z+15)/85)!==i)continue
   const y=terrain(x,z),h=r*8
   b.beam([x,y-.3,z],[x-.58,y+h*.76,z],r*.58,0x4c301b,r*.31)
   for(let j=0;j<7;j++){
    const a=6.28*j/7
    const tx=x+r*3.26*Math.sin(a),tz=z+r*3.26*Math.cos(a),ty=y+h*(.8+.3*rand())
    b.beam([x-.39,y+h*.41,z],[tx,ty,tz],r*.26,dark,r*.11)
    for(let l=0;l<6;l++){
     const shape=new T.DodecahedronGeometry(r*(1+rand()*1.75),0).scale(1.35,.82,1)
     const col=[0x364f26,0x576c26,0x71862c,0x899435,0x495d23,0x9b9e33][l]
     b.add(shape,col,tx+(rand()-.5)*3,ty+l*.46,tz+(rand()-.5)*2,rand(),rand())
    }
   }
  }
  b.finish(scene)
 }
 const hills=new Batch()
 for(let i=0;i<630;i++){
  const s=rand()*460-73,d=25+rand()**1.5*139,x=trailX(s)+(rand()<.5?d:-d)
  if(Math.abs(s-B)<halfDeck)continue
  const h=4+rand()*10, y=terrain(x,-s)-.45
  const tone=new T.Color([0x375e3b,0x395a43,0x567a44,0x57734b][i%4])
  hills.beam([x,y-1,-s],[x,y+h*.45,-s],.03*h,dark,.018*h)
  for(let k=0;k<4;k++){
   const g=new T.ConeGeometry(h*(.23-.034*k),h*.42,7,1,true)
   const pos=g.attributes.position
   for(let j=8;j<16;j++)pos.setY(j,pos.getY(j)-rand()*h*.13)
   hills.add(g,tone.clone().multiplyScalar(.78+k*.13),x,y+h*(.3+.18*k),-s,0,k*.57)
  }
 }
 hills.finish(scene,false)
}
export function valley(scene:T.Scene){
 scene.fog=new T.FogExp2(0xf5deba,.00395)
 const sky=horizon(scene)
 ground(scene)
 const grass=meadow(scene)
 const mill=structures(scene)
 grove(scene)
 const sun=new T.DirectionalLight(0xffe0a5,2.55)
 sun.castShadow=true
 sun.shadow.mapSize.setScalar(1024)
 Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:1,far:141})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.038;sun.shadow.bias=-.00035
 const hemi=new T.HemisphereLight(0xfff5ef,0xcaa583,1.81)
 scene.add(sun,sun.target,hemi)
 return (p:T.Vector3,time:number)=>{
  grass(p.z)
  sky.position.copy(p)
  mill.rotation.z=.68+time*.29
  sun.target.position.set(Math.round(p.x),0,Math.round(p.z-7))
  sun.position.copy(sun.target.position).add(offset)
 }
}
const offset=new T.Vector3(-46,46,-39)
