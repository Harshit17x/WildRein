import * as T from 'three'
import {route,contracts,type point} from '../race/course.ts'
import {Batch,randomSource,meshData} from './geometry.ts'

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
    block(s+j*.57,9+j*.17,1.35+j*.25,1.98,.32,.64,j%2?oak:0xb98346)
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
   for(const k of [-1,1]){
    block(s,k*8.7,3.5,.22,7.2,.22,oak)
    block(s,k*4.35,6.84,8.9,.08,.12,oak)
    for(let l=0;l<5;l++){
     const d=k*(l+.5)*1.7
     block(s,d,6.31,.44,.74,.44,(l+j)%2?gold:0xb73427)
     block(s,d,5.91,.49,.08,.49,oak)
     block(s,d,5.65,.067,.5,.067,gold)
    }
   }
  }
 }else if(route===2){
  // The inside of Willow is shorter and slick. Water turns to a shallow ford.
  const pos:number[]=[],col:number[]=[],index:number[]=[]
  for(let j=0;j<=300;j++){
   const s=394+j,edge=Math.max(0,Math.min(1,(s-491)/31,(663-s)/34))
   for(let k=0;k<=6;k++){
    const d=-9+5.6*edge-k*2.4,p=surface(s,d)
    pos.push(p.x,p.y+.051,p.z);col.push(.11,.52,.51)
    const i=pos.length/3-1
    if(k&&j)index.push(i-8,i-7,i,i-8,i,i-1)
   }
   if(j%4===0){
    const p=surface(s,-8.4)
    for(let l=0;l<8;l++)kit.beam([p.x,p.y,p.z],[p.x+rand()-.5,p.y+.4+rand(),p.z+rand()-.5],.038,0x82954b,.01)
   }
  }
  const water=meshData(pos,col,index,new T.ShaderMaterial({
   uniforms:{time:clock},side:T.DoubleSide,
   vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
   fragmentShader:`varying vec3 p;uniform float time;
    void main(){
     float r=sin(p.x*4.+sin(p.z*2.+time)+time*2.)*cos(p.z*7.-time*2.);
     vec3 c=mix(vec3(.017,.17,.19),vec3(.23,.62,.61),.46+.24*r+.24*sin(p.z*.6+p.x));
     c+=vec3(.8,.76,.55)*smoothstep(.84,1.,r);
     gl_FragColor=vec4(mix(c,vec3(.42,.58,.63),smoothstep(60.,240.,distance(cameraPosition,p))),1.);
     #include <colorspace_fragment>
    }`
  }))
  scene.add(water)
 }
 kit.finish(scene,false)
}
