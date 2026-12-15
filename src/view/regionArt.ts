import * as T from 'three'
import {route,contracts,type point} from '../race/course.ts'
import {Batch,randomSource,meshData} from './geometry.ts'

// The wet racing line and the visible bank share the race's cut limits.
export function streamEdge(s:number){
 const [start,end]=contracts.cut
 const reach=Math.max(0,Math.min(1,(s-start+31)/31,(end+34-s)/34))
 return -9+5.6*reach+(1-reach)*.22*Math.sin(.38*s)
}
export const streamBank=(s:number)=>-12.2+.48*Math.sin(s*.19)+.27*Math.cos(s*.36)

// Keep each relic at the road edge. All measurements share the support spline.
export function regionArt(scene:T.Scene,surface:typeof point,clock:{value:number}){
 const kit=new Batch(),rand=randomSource(3721),oak=0x64371d,linen=0xffedae,blue=0x135676,gold=0xffae39
 const block=(s:number,d:number,y:number,w:number,h:number,l:number,c:number)=>{
  const p=surface(s,d);kit.box(p.x,p.y+y,p.z,w,h,l,c,0,-p.yaw)
 }
 const ring=(s:number,d:number,y:number,r:number,c:number)=>{
  const p=surface(s,d)
  kit.add(new T.TorusGeometry(r,r*.13,6,28),c,p.x,p.y+y,p.z,0,-p.yaw-.45)
 }
 for(const {s,id,route:r} of contracts.finds){
  if(route!==r)continue
  const d=7.1
  block(s,d,1.7,.19,3.5,.21,oak)
  block(s,d,3.4,1.48,.14,.2,gold)
  for(let k=0;k<7;k++)block(s,d,3.21-.176*k,1.28-k*.14,.18,.15,k===1?gold:blue)
  ring(s-.2,d,1.67,.38,gold)
  if(id===5){
   for(let j=0;j<8;j++){
    const height=1.35+j*.25
    block(s+j*.57,9+j*.17,height,1.98,.32,.64,j%2?oak:0xb98346)
    if(j%2||!j)for(const side of [-1,1])block(s+j*.57,9+j*.17+side*.73,height*.5-.17,.17,height+.34,.24,oak)
    const p=surface(s+j-3,8+rand()*2)
    kit.add(new T.SphereGeometry(.56,9,6).scale(1,1.3,1),linen,p.x,p.y+.54,p.z)
   }
   ring(s-.7,9,2.4,1.31,oak)
  }else if(id===6){
   for(let i=-2;i<=2;i++){
    block(s+i*6,9,2,.21,4,.21,oak)
    block(s+i*6,9,3.56,.15,.13,6.1,oak)
    for(let j=0;j<3;j++){
     const x=s+i*6+j*1.88-1.88
     block(x,9,2.47,.07,2.2,1.58,[linen,blue,0xdb6829][j])
     block(x,8.94,1.59,.08,.14,1.58,gold)
    }
   }
  }else if(id===7){
   for(const side of [-1,1])block(s,8.1+side*.91,1.23,.23,3.07,.23,oak)
   block(s,8.1,2.54,3.45,.15,.19,oak)
   for(let i=0;i<4;i++)ring(s,8.1,2.54,.42+i*.41,i%2?linen:oak)
  }else if(id===8){
   for(let k=-1;k<=1;k+=2)block(s,10+k*1.92,2.4,.76,5,.98,0xc4a66f)
   ring(s,10,4,2.08,0x936544);ring(s,10,4,1.86,0xf1c780)
   for(let j=0;j<8;j++){
    const a=j*Math.PI/4
    ring(s,10+Math.sin(a)*1.18,4+Math.cos(a)*1.18,.58,0xf2bd66)
   }
  }else{
   for(let i=0;i<3;i++){
    const p=surface(s+i*6,11.5)
    kit.add(new T.CylinderGeometry(.83,3.36,9,24),0xb75b39,p.x,p.y+3.85,p.z)
    for(let j=0;j<6;j++)kit.add(new T.CylinderGeometry(3.28-j*.342,3.38-j*.342,.26,24),j%2?blue:0xf7bd72,p.x,p.y+j*1.23,p.z)
    block(s+i*6,8.4,.81,1.32,2.56,3.35,0x8f4b30)
    block(s+i*6,7.72,.81,.1,1.78,1.98,0x382419)
    for(let k=-1;k<2;k++)block(s+i*6+k*.54,7.63,.41,.14,.14,.42,0xffb345)
    for(let j=0;j<8;j++)block(s+i*6+j*.44-2,7.88,2.13,.28,.4,.41,j%2?0x158eb6:linen)
   }
  }
 }
 for(const s of (route===2?[0,1290]:[0,route?981:1252])){
  block(s,-7.48,2,.32,4,.32,oak)
  for(let j=0;j<3;j++)block(s,-7.48,3.73-.52*j,2.46,.39,.18,j===1?blue:gold)
  ring(s,-7.48,4.52,.48,gold)
 }
 if(route===1){
  // Lantern festival over the wheat.
  for(let j=0;j<13;j++){
   const s=44+j*72
   const base=surface(s,0)
   block(s,0,6.84,17.62,.104,.13,oak)
   for(const k of [-1,1]){
    block(s,k*8.7,3.36,.22,7.62,.22,oak)
    block(s,k*8.7,7.15,.31,.14,.31,gold)
    for(let l=0;l<5;l++){
     const d=k*(l+.5)*1.7
     const x=base.x+Math.cos(base.yaw)*d,z=base.z+Math.sin(base.yaw)*d
     // Suspend from the beam's datum even where the bank drops away.
     kit.box(x,base.y+6.736,z,.043,.21,.043,oak)
     const shell=new T.LatheGeometry([[.165,-.36],[.289,-.21],[.322,0],[.289,.21],[.165,.36]].map(([r,y])=>new T.Vector2(r,y)),8)
     kit.add(shell,(l+j)%2?gold:0xc63723,x,base.y+6.27,z)
     for(const u of [-1,1])kit.add(new T.CylinderGeometry(.198,.198,.084,8),oak,x,base.y+6.27+.356*u,z)
     kit.box(x,base.y+5.68,z,.062,.46,.062,gold)
    }
   }
  }
 }else if(route===2){
  // The inside of Willow is shorter and slick. Water turns to a shallow ford.
  const pos:number[]=[],col:number[]=[],index:number[]=[]
  for(let j=0;j<=300;j++){
   const s=394+j,edge=streamEdge(s),bank=streamBank(s)
   const taper=Math.min(1,j/12,(300-j)/12)
   const level=surface(s,0).y+.037
   for(let k=0;k<=6;k++){
    const t=.5+(k/6-.5)*taper
    const p=surface(s,edge+(bank-edge)*t)
    pos.push(p.x,level,p.z);col.push(t,taper,0)
    const i=pos.length/3-1
    if(k&&j>1)index.push(i-8,i-7,i)
    if(k&&j&&j<300)index.push(i-8,i,i-1)
   }
   if(j%4===0){
    const p=surface(s,bank+.29)
    const radius=.23+.26*rand()
    kit.add(new T.DodecahedronGeometry(radius).scale(1.24,.67,1),j%8?0x66635b:0x948577,p.x,p.y+.043,p.z,.3,j,.15)
    for(let l=0;l<8;l++)kit.beam([p.x,p.y,p.z],[p.x+rand()-.5,p.y+.4+rand(),p.z+rand()-.5],.038,0x82954b,.01)
   }
  }
  const water=meshData(pos,col,index,new T.ShaderMaterial({
   uniforms:{time:clock},side:T.DoubleSide,vertexColors:true,
   vertexShader:'varying vec3 p;varying vec2 shore;void main(){p=position;shore=color.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
   fragmentShader:`varying vec3 p;varying vec2 shore;uniform float time;
    void main(){
     vec2 q=vec2(p.x+.31*sin(p.z*2.+time),p.z+.26*cos(p.x+time*.81));
     float r=sin(q.x*3.7+q.y*1.9+time*1.52)*cos(q.y*7.3-q.x*.75-time*1.97);
     float bank=smoothstep(0.,.17,min(shore.x,1.-shore.x)*shore.y);
     float shine=.53+.21*r+.13*sin(q.y*.54+q.x*.34);
     vec3 c=mix(vec3(.032,.146,.16),vec3(.27,.59,.63),shine);
     c=mix(vec3(.21,.29,.21),c,bank);
     c+=vec3(.57,.58,.54)*smoothstep(.84,1.,r)*bank;
     gl_FragColor=vec4(mix(c,vec3(.42,.58,.63),smoothstep(60.,240.,distance(cameraPosition,p))),1.);
     #include <colorspace_fragment>
    }`
  }))
  water.name='Willow stream'
  scene.add(water)
 }
 kit.finish(scene,false)
}
