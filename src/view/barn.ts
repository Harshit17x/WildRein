import * as T from 'three'
import {horse} from '../ride/horse.ts'
import {Batch,randomSource} from './geometry.ts'
import {mount,type mareAsset} from './horse.ts'
import {livery} from './livery.ts'
import {horizon} from './sky.ts'
import type {Maps} from './valley/assets.ts'
import type {Profile} from '../progress/profile.ts'
export function barn(asset:Awaited<ReturnType<typeof mareAsset>>,maps:Maps){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.05,850)
 scene.fog=new T.FogExp2(0xffe4ae,.014)
 const sky=horizon(scene,maps)
 const key=new T.DirectionalLight(0xffdb9f,2.92)
 key.position.set(3.4,5,-3.6);key.castShadow=true
 key.shadow.mapSize.setScalar(1024)
 Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:16})
 key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.009;key.shadow.bias=-.00022
 const rim=new T.DirectionalLight(0xffbd71,1.98)
 rim.position.set(-4,3,2)
 scene.add(key,key.target,rim,new T.HemisphereLight(0xfff3d9,0xd8a987,1.2))
 const b=new Batch(),light=new Batch(),rand=randomSource(711)
 const wood=0x633b27,oak=0x93603b,tar=0x321f1b,iron=0x292329,bronze=0xc98a42
 const grain=new T.MeshLambertMaterial({vertexColors:true})
 grain.onBeforeCompile=s=>{
  s.uniforms.grit={value:maps.grit}
  s.vertexShader='varying vec3 board;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nboard=position;')
  s.fragmentShader='varying vec3 board;uniform sampler2D grit;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 uv=vec2(board.x+board.z,board.y);
   if(board.y<.02)uv=board.xz;
   float grain=texture2D(grit,uv*vec2(.21,2.41)).r;
   float stain=texture2D(grit,uv*.29).g;
   float streak=sin(uv.y*105.+4.*stain+grain*4.);
   diffuseColor.rgb*=.18+.73*grain+.37*stain+.049*streak;
   diffuseColor.rgb*=1.-.42*exp(-abs(board.y)*3.);
   vec3 lampDist=vec3(abs(board.x)-1.79,board.y-2.18,board.z+3.6);
   diffuseColor.rgb+=vec3(.8,.34,.08)*.17/(.15+dot(lampDist,lampDist));
   if(board.y<.025){
    float sun=1.-smoothstep(1.3,1.96,abs(board.x+.54*(board.z+3.95)));
    diffuseColor.rgb+=vec3(.36,.19,.06)*sun*(1.-smoothstep(-.9,1.8,board.z))*(.3+grain);
   }
  `)
 }
 for(let j=-27;j<=27;j++)b.box(0,-.085,j*.236,15,.16,.231,rand()<.48?0x865239:0x9e6841)
 const lamp=(x:number,y:number,z:number)=>{
  for(const k of [-1,1]){
   b.box(x,y+k*.205,z,.326,.05,.32,iron)
   b.box(x+k*.138,y,z+.139,.018,.4,.018,bronze)
  }
  light.box(x,y,z,.273,.37,.26,0xffda8a)
  b.add(new T.ConeGeometry(.249,.172,4),iron,x,y+.305,z,0,.785)
  b.beam([x,y+.38,z],[x,3.32,z],.012,iron)
  for(const level of [-.12,.12])b.box(x,y+level,z+.14,.29,.019,.018,bronze)
 }
 for(const k of [-1,1]){
  const z=k*3.95
  for(let i=-26;i<=26;i++){
   const x=i*.287
   if(Math.abs(x)<1.73)continue
   b.box(x,2.62,z,.281,5.3,.15,[wood,oak,0x704328][i*i%3])
  }
  for(const j of [-1,1]){
   b.box(j*1.84,2,z,.24,4.2,.38,wood)
   b.box(j*1.84,.37,z,.27,.74,.42,iron)
   b.beam([j*1.8,2.36,z],[j*.95,3.18,z],.115,oak)
   lamp(j*1.79,2.18,z-k*.35)
   b.box(j*2.98,1.05,z-k*.14,2.14,1.97,.21,0x20534b)
   b.box(j*2.98,1.07,z-k*.26,.115,2.7,.11,oak,0,0,j*.81)
  }
  b.box(0,3.32,z,15,.38,.39,wood)
  b.box(0,4.28,z,15,1.6,.2,tar)
  for(let i=0;i<9;i++){
   b.box(k*(1.98+.243*i),1.05,-3.69,.226,1.85,.045,i%2?0x20584e:0x1d504b)
  }
  for(const y of [.22,1.87]){
   b.box(k*2.97,y,-3.62,2.16,.12,.11,oak)
   for(let i=0;i<6;i++)b.add(new T.IcosahedronGeometry(.032),bronze,k*(2.02+.38*i),y,-3.55)
  }
  for(let bay=-1;bay<=1;bay++){
   const x=k*3.64,a=bay*2.58
   for(let j=-4;j<=4;j++){
    b.box(x,.69,a+j*.28,.19,1.37,.27,rand()<.35?0x784227:oak)
    b.beam([x,1.38,a+j*.28],[x,2.64,a+j*.28],.024,iron)
   }
   for(const y of [.12,1.37,2.64,3.36])b.box(x,y,a,.28,.147,2.6,wood)
   b.box(x,2.14,a+1.25,.33,4.39,.3,wood)
   for(const y of [.41,1.45,2.89])b.box(x,y,a+1.25,.357,.129,.33,iron)
   for(let i=0;i<2;i++){
    const loop=new T.TorusGeometry(.197+i*.037,.016,6,32).scale(1,1.58,1)
    b.add(loop,tar,x-k*.203,1.49,a+.66,0,1.57)
   }
   b.box(x-k*.22,1.11,a+.66,.042,.123,.095,bronze)
   b.box(k*6,2,a,.13,5,2.62,0x40261d)
  }
  for(let i=0;i<44;i++){
   const x=(rand()-.5)*38,y=.4+rand()*2.6
   b.add(new T.IcosahedronGeometry(1,1).scale(3,y,2.6),i%2?0x769342:0x355449,x,-.55,k*(11+rand()*14))
  }
  for(let i=0;i<3;i++){
   const x=k*(2.55+.31*rand()),z=-2.85+i*.69,y=.35
   b.add(new T.CylinderGeometry(.326,.33,.73,14),oak,x,y,z)
   for(const h of [.11,.56,.72])b.add(new T.CylinderGeometry(.343,.343,.059,14),iron,x,h,z)
  }
 }
 b.box(0,-.26,0,90,.37,90,0x829e4d)
 b.box(0,4.34,0,15,.5,9,tar)
 for(let i=-3;i<=3;i++)b.box(0,3.71,i*1.1,12,.26,.21,wood)
 // Two flat, upward-facing triangles per straw, baked straight into the room batch.
 const straw:number[][]=[[],[]]
 for(let i=0;i<1250;i++){
  const a=rand()*6.283,r=1.1+rand()*2.55
  const x=Math.cos(a)*r,y=.005+rand()*.009,z=Math.sin(a)*r
  const half=.022+rand()*.11,out=straw[rand()<.5?0:1],theta=rand()*3
  const c=Math.cos(theta),s=Math.sin(theta),u=half*c,v=-half*s,w=.005*s,t=.005*c
  out.push(x-u-w,y,z-v-t,x-u+w,y,z-v+t,x+u+w,y,z+v+t,
           x-u-w,y,z-v-t,x+u+w,y,z+v+t,x+u-w,y,z+v-t)
 }
 straw.forEach((points,i)=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.computeVertexNormals()
  b.add(g,i?0xdea54b:0xc09a58,0,0,0)
 })
 b.finish(scene,false,grain).receiveShadow=true
 light.finish(scene,false,new T.MeshBasicMaterial({vertexColors:true}))
 // Twin lantern halos share one draw. Depth keeps both behind the horse.
 const glows=new T.BufferGeometry()
 glows.setAttribute('position',new T.Float32BufferAttribute([-1.79,2.18,-3.37,1.79,2.18,-3.37],3))
 const glowSize={value:150}
 scene.add(new T.Points(glows,new T.ShaderMaterial({
  uniforms:{size:glowSize},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'uniform float size;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=size;}',
  fragmentShader:'void main(){float l=max(0.,1.-2.*length(gl_PointCoord-.5));gl_FragColor=vec4(1.,.58,.17,.55*l*l*l);}'
 })))
 const trophy=new Batch()
 for(let k=0;k<8;k++)trophy.box(-2.41,1.79-.109*k,-3.46,.71-k*.064,.113,.048,k===1||k===6?0xffbf42:0x693799)
 const banner=trophy.finish(scene,false)
 const bells:T.Mesh[]=[]
 for(let i=0;i<10;i++){
  const x=-1.35+i*.30
  const metal=new Batch()
  metal.beam([x,3.21,-3.55],[x,2.94,-3.55],.016,bronze)
  metal.add(new T.CylinderGeometry(.048,.117,.158,12),0xffc35b,x,2.91,-3.55)
  metal.add(new T.IcosahedronGeometry(.049,1),bronze,x,2.815,-3.55)
  bells.push(metal.finish(scene,false))
 }
 const shade=new T.Mesh(new T.PlaneGeometry(2.6,3.69).rotateX(-Math.PI/2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.045,.018,.016,.63*(1.-smoothstep(.0,.51,length(v-.5))));}'
 }))
 shade.position.y=.016;scene.add(shade)
 const dust=new T.BufferGeometry(),points=[]
 for(let i=0;i<250;i++)points.push(rand()*6-3,rand()*3,rand()*6-3)
 dust.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const clock={value:0}
 scene.add(new T.Points(dust,new T.ShaderMaterial({
  uniforms:{time:clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'uniform float time;void main(){vec3 p=position;p.x+=sin(p.y*3.+time*.41)*.21;p.y+=sin(time*.6+p.x)*.18;vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(12./-v.z,1.,6.);gl_Position=projectionMatrix*v;}',
  fragmentShader:'void main(){gl_FragColor=vec4(1.,.71,.32,.32*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));}'
 })))
 const show=mount(scene,asset,false),dress=livery(show),h=horse()
 h.y=0
 const focus=new T.Vector3(0,1.04,-.13)
 let angle=2.06,marks=0,pet=-100,last=0
 cam.position.set(0,1.44,3.42);cam.lookAt(focus)
 sky.position.copy(cam.position)
 function frame(renderer:T.WebGLRenderer,now:number,area:DOMRect,spin:boolean,quiet:boolean){
  const dt=Math.min(.05,(now-last)*.001);last=now
  if(spin)angle+=dt*.34
  clock.value+=dt
  const t=clock.value
  const nod=Math.max(0,1-Math.abs(t-pet-1))*(marks>=2?.43:.26)
  h.yaw=angle;h.listen=Math.max(0,Math.sin(t*1.31))**10;h.braking=nod
  show.draw(h,t,quiet?.2:1,0,false)
  show.motion.b.Neck.rotation.x+=nod+(marks>=14?.09*Math.sin(t*.81):0)
  show.root.updateMatrixWorld(true);shade.rotation.y=-angle
  const w=innerWidth,ht=innerHeight
  cam.aspect=w/ht
  const usable=Math.min(area.height*.88,area.width*.63)
  glowSize.value=usable*.48
  cam.fov=Math.atan(1.21*ht/(3.46*usable))*360/Math.PI
  cam.setViewOffset(w,ht,w/2-area.left-area.width/2,ht/2-area.top-area.height/2,w,ht)
  renderer.render(scene,cam)
 }
 return {frame,rotate:(dx:number)=>angle+=dx,pet:()=>{pet=clock.value},show,
  apply:(p:Profile,id:number,dye:number,outfit:number)=>{marks=p.bonds[id].length
   banner.visible=!!p.challenge
   bells.forEach((bell,i)=>bell.visible=p.seals.includes(i+1))
   dress(p,id,dye,outfit)}}
}
