import * as T from 'three'
import {B,trailX,terrain,trailWidth,halfDeck} from '../../world/surface.ts'
import {seed} from '../../world/planting.ts'
import {meshData} from '../geometry.ts'
import {wind} from './assets.ts'

// Retain all atmosphere in the same camera pass. The bird wings fold around the spine.
export function life(scene:T.Scene,clock:{value:number}){
 const rand=seed(732)
 const geo=new T.BufferGeometry(),pos:number[]=[],wing:number[]=[]
 const add=(x:number,y:number,z:number,w:number)=>{
  pos.push(x,y,z);wing.push(w)
 }
 for(const side of [-1,1]){
  add(0,0,-.19,0);add(.25*side,.084,0,.41);add(.73*side,.08,.23,1)
  add(0,0,-.19,0);add(.73*side,.08,.23,1);add(.24*side,.07,.19,.31)
  add(0,.01,-.29,0);add(.096*side,.051,.42,0);add(-.03*side,0,.164,0)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('wing',new T.Float32BufferAttribute(wing,1))
 const birds=new T.InstancedMesh(geo,new T.ShaderMaterial({side:T.DoubleSide,
  uniforms:{time:clock},vertexShader:`attribute float wing;uniform float time;
   void main(){
    vec3 p=position;float k=float(gl_InstanceID);
    float t=time*.115+k*.024;
    float flap=sin(10.*time+6.27*k)*.26*smoothstep(-.67,.22,sin(t*7.+k));
    p.y+=flap*wing+sin(t*3.4+k*.51)*1.36;
    vec3 v=(instanceMatrix*vec4(p,1.)).xyz;
    v.x+=sin(t)*43.;v.z+=cos(t)*32.;
    gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
   }`,fragmentShader:`void main(){gl_FragColor=vec4(.235,.267,.28,1.);}`}),17)
 const obj=new T.Object3D()
 for(let i=0;i<birds.count;i++){
  obj.position.set((i<10?-18:39)+i%10*2.72,17+rand()*4+(i<10?0:10),(i<10?-138:-305)+rand()*14)
  obj.rotation.y=Math.PI*.41;obj.rotation.z=rand()-.5;obj.updateMatrix()
  birds.setMatrixAt(i,obj.matrix)
 }
 birds.frustumCulled=false;scene.add(birds)
 const pollen=new T.BufferGeometry(),motes=[]
 for(let i=0;i<680;i++){
  const s=rand()*333-12,x=trailX(s)+rand()*26-13
  motes.push(x,Math.max(terrain(x,-s),-.4)+.32+rand()*3.92,-s)
 }
 pollen.setAttribute('position',new T.Float32BufferAttribute(motes,3))
 const glow=new T.Points(pollen,new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  uniforms:{clock},vertexShader:wind+`
  uniform float clock;varying float intensity;
  void main(){
   vec3 p=position;
   p.x+=1.2*sin(clock*.66+p.y)+gust(p,clock)*.21;
   p.y+=.27*sin(clock*1.38+p.z);
   vec4 view=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*view;
   gl_PointSize=clamp(23./max(.1,-view.z),1.1,4.7);
   intensity=(1.-smoothstep(8.,30.,-view.z))*(.42+.33*sin(2.*p.x+clock));
  }`,fragmentShader:`varying float intensity;
  void main(){gl_FragColor=vec4(1.,.77,.32,(1.-smoothstep(.09,.5,length(gl_PointCoord-.5)))*intensity);}`
 }))
 scene.add(glow)

 // Scattered chips just proud of the path. Their sub-centimetre relief is visual only.
 const p:number[]=[],c:number[]=[],idx:number[]=[]
 for(let i=0;i<4900;i++){
  const s=-12+rand()*340
  if(Math.abs(s-B)<halfDeck+.6)continue
  const dx=(trailWidth(s)-.11-rand()**2*3.55)*(i%2?1:-1)
  const x=trailX(s)+dx,y=terrain(x,-s)+.012
  const radius=.019+rand()**2*.085,k=p.length/3
  const tint=new T.Color(i%4===0?0xd8b990:i%3?0xa47651:0x705440)
  p.push(x-radius,y,-s,x+radius,y,-s,x+radius*.27,y,-s-radius,x,y,-s+radius*.86,x,y+.008,-s)
  for(const shade of [1.1,.58,1.24,.49,1.12])c.push(tint.r*shade,tint.g*shade,tint.b*shade)
  idx.push(k,k+4,k+2,k+4,k+1,k+2,k,k+3,k+4,k+3,k+1,k+4)
 }
 const chips=meshData(p,c,idx,new T.MeshBasicMaterial({vertexColors:true}))
 scene.add(chips)
 // Beams are strongest when facing the backlit canopy. Depth test cuts them at the ground.
 const streak=new T.PlaneGeometry(1,1)
 const light=new T.ShaderMaterial({depthWrite:false,transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,
  uniforms:{time:clock},vertexShader:`varying vec2 u;varying float facing;
  void main(){
   u=uv;
   vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
   facing=smoothstep(.4,3.,-v.z)*(1.-smoothstep(8.,21.,-v.z));
   gl_Position=projectionMatrix*v;
  }`,fragmentShader:`varying vec2 u;varying float facing;uniform float time;
  void main(){
   float a=pow(max(0.,1.-abs(u.x*2.-1.)),2.)*sin(u.y*3.14159);
   gl_FragColor=vec4(1.,.69,.29,.053*a*facing*(.86+.14*sin(time+u.x)));
  }`})
 const stands=[11,45,125,221,276]
 const shafts=new T.InstancedMesh(streak,light,stands.length*9)
 light.forceSinglePass=true
 const shaft=new T.Object3D()
 let index=0
 for(const s of stands){
  for(let i=0;i<9;i++){
   const x=trailX(s)-6.8+rand()*8.6,y=terrain(x,-s)
   shaft.position.set(x,y+3.87,-s+rand()*6);shaft.scale.set(.24+rand()*2,14,1)
   shaft.rotation.set(-.57,0,.88,'YXZ');shaft.updateMatrix()
   shafts.setMatrixAt(index++,shaft.matrix)
  }
 }
 scene.add(shafts)
 return (s:number,safe:boolean)=>{
  shafts.visible=glow.visible=chips.visible=!safe
  shafts.visible=!safe&&stands.some(at=>Math.abs(s-at)<34)
 }
}
