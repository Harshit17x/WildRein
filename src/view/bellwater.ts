import * as T from 'three'
import {Batch,meshData,randomSource} from './geometry.ts'
import {horizon} from './sky.ts'
import type {Maps} from './valley/assets.ts'
import {buildings,ground,type Ford} from '../discovery/ford.ts'
import {pathDistance} from '../discovery/sites.ts'
import type {RideState} from '../ride/horse.ts'
import {hamlet} from './hamlet.ts'

function evening(scene:T.Scene,maps:Maps){
 const sky=horizon(scene,maps)
 sky.material.fragmentShader=`uniform sampler2D image;varying vec3 ray;
 void main(){
  vec3 d=normalize(ray);
  float h=asin(d.y),a=atan(d.x,-d.z);
  vec3 paint=texture2D(image,vec2(a*.3183+.698,.234+h*1.20)).rgb;
  float v=dot(paint,vec3(.26,.52,.22));
  vec3 peach=vec3(1.,.619,.41),indigo=vec3(.18,.18,.425);
  vec3 grad=mix(peach,indigo,smoothstep(.035,.67,h));
  vec3 c=mix(vec3(.235,.215,.4),grad,smoothstep(.27,.81,v));
  c+=vec3(.52,.26,.24)*max(0.,paint.r-paint.b);
  c+=vec3(.28,.22,.17)*smoothstep(.61,.97,v);
  c=mix(c,indigo*.67,smoothstep(.59,1.27,h));
  float r=length(d-normalize(vec3(-.285,.146,-1.)));
  c+=vec3(1.,.65,.18)*(.21*exp(-r*3.)+.6*exp(-r*13.)+1.-smoothstep(.035,.037,r));
  vec2 cell=vec2(a,h)*166.;
  float star=step(.991,fract(sin(dot(floor(cell),vec2(21.1,43.7)))*28711.));
  c+=smoothstep(.19,.54,h)*star*(1.-smoothstep(.04,.23,length(fract(cell)-.5)));
  gl_FragColor=vec4(c,1.);
 }`
 return sky
}
function ripple(scene:T.Scene,maps:Maps,time:{value:number}){
 const wake={value:new T.Vector3(0,0,-20)}
 const river=new T.Mesh(new T.PlaneGeometry(1150,880).rotateX(-Math.PI/2),new T.ShaderMaterial({
  uniforms:{clock:time,grain:{value:maps.grit},wake},
  vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 p;uniform sampler2D grain; uniform float clock;uniform vec3 wake;
   void main(){
    vec2 q=p.xz;
    float t=clock*.43;
    vec3 ray=normalize(p-cameraPosition);
    float range=length(cameraPosition-p);
    float bank=min(-p.z,length(q-vec2(0.,-112.))-14.);
    float s=sin(q.x*2.+q.y*4.8+t*3.)+.6*sin(q.y*9.-q.x*1.3-t*4.);
    vec2 uv=q*vec2(.052,.21);
    float n=texture2D(grain,uv+vec2(.027,-.037)*t).g;
    float m=texture2D(grain,uv*.45+vec2(.009*t,s*.013+.027*t)).r;
    float wave=(n+m-1.31)+.084*s;
    float ring=length(q-wake.xy)-(clock-wake.z)*2.6;
    float pulse=(1.-smoothstep(0.,.23,abs(ring)))*max(0.,1.-(clock-wake.z)*.71);
    float froth=(1.-smoothstep(.21,1.33,abs(bank+.24*sin(q.x+wave*6.+t))))*smoothstep(.01,.3,wave+.13);
    vec3 deep=mix(vec3(.021,.165,.216),vec3(.077,.44,.43),smoothstep(-.6,.49,wave));
    vec3 c=mix(deep,vec3(.405,.365,.573),pow(1.-abs(ray.y),5.));
    float band=abs(ray.x+.268)+.17*max(0.,ray.z);
    float gleam=exp(-band*9.)*max(-ray.z,0.);
    c+=vec3(.72,.25,.061)*gleam;
    float flash=smoothstep(.17,.285,wave+.10*gleam)*smoothstep(.05,.3,gleam);
    c+=vec3(1.,.756,.395)*flash;
    c+=vec3(.35,.57,.46)*(froth+.76*pulse+.41*smoothstep(.29,.35,wave));
    c=mix(c,vec3(.77,.57,.59),smoothstep(93.,335.,range));
    gl_FragColor=vec4(c,1.);
   }`
 }))
 river.position.y=-.24;scene.add(river)
 return wake
}
function shore(scene:T.Scene,maps:Maps){
 const pos:number[]=[],colors:number[]=[],index:number[]=[],edge:number[]=[]
 const count=193
 for(let j=0;j<96;j++)for(let i=0;i<count;i++){
  const x=(i-96)*2,z=j*2,y=ground(x,z),k=pos.length/3
  pos.push(x,y,z)
  const d=pathDistance(x,z)
  const c=new T.Color(0x356552).lerp(new T.Color(0x9c923b),.45+.24*Math.sin(x*.192)+.28*Math.cos(z*.169+x*.1))
  colors.push(c.r,c.g,c.b);edge.push(d)
  if(i*j)index.push(k-count-1,k-1,k,k-count-1,k,k-count)
 }
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 material.onBeforeCompile=s=>{
  s.uniforms.grit={value:maps.grit}
  s.vertexShader='attribute float edge;varying vec3 loc;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nloc=vec3(position.xz,edge);')
  s.fragmentShader='uniform sampler2D grit;varying vec3 loc;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   vec3 grain=texture2D(grit,loc.xy*.143).rgb;
   float stain=texture2D(grit,loc.xy*.034).g-.64;
   float d=min(loc.z,loc.y*.96)+1.85*stain+.62*(grain.r-.67);
   vec3 path=vec3(.59,.329,.191)*(.79+.17*cos(d*3.)+.37*stain);
   diffuseColor.rgb*=mix(path,vColor.rgb,smoothstep(1.97,3.38,d))*(.23+grain*1.09+stain*.77);
  `)
 }
 const field=meshData(pos,colors,index,material)
 field.geometry.setAttribute('edge',new T.Float32BufferAttribute(edge,1))
 field.receiveShadow=true;scene.add(field)
}
function stones(scene:T.Scene,maps:Maps){
 const b=new Batch()
 for(let i=0;i<33;i++){
  const z=-1.5-i*3
  for(const side of [-1,1]){
   b.box(1.39*side,-.255,z,2.775,.51,2.974,i%3===0?0x718493:0x94a5a5)
   b.box(2.52*side,.007,z,.055,.013,2.9,0xd3a763)
   b.box(2.32*side,.009,z,.023,.015,2.9,0xf6deab)
  }
  b.box(0,.009,z,.39,.013,.39,0xe4b357,0,.785)
  b.box(0,.016,z,.25,.012,.25,0x345168,0,.785)
 }
 const rise={value:0},dir={value:1}
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 mat.onBeforeCompile=s=>{
  s.uniforms.grit={value:maps.grit}
  s.vertexShader='varying vec3 slab;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nslab=position;')
  s.fragmentShader='varying vec3 slab;uniform sampler2D grit;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 uv=slab.xz;
   float fleck=texture2D(grit,uv*.19).r;
   float patina=texture2D(grit,uv*.07).g;
   float joint=min(abs(mod(uv.y+fleck*.067,3.)-.034),abs(uv.x));
   float chisel=smoothstep(.011,.063,joint);
   float rim=1.-smoothstep(.07,.21,abs(abs(uv.x)-2.07));
   float wave=sin(uv.y*8.38+uv.x*6.);
   diffuseColor.rgb*=(.31+.77*fleck+.22*patina)*(.39+.61*chisel);
   diffuseColor.rgb+=rim*vec3(.032,.142,.159)*(.6+.4*wave);
  `)
  s.uniforms.progress=rise;s.uniforms.directionFord=dir
  s.vertexShader='uniform float progress;uniform float directionFord;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float i=floor(abs(position.z)/3.);
   float t=directionFord>0.?i:32.-i;
   transformed.y-=.66*(1.-smoothstep(t,t+8.,progress*40.));
  `)
 }
 const road=b.finish(scene,false,mat);road.receiveShadow=true
 return (ford:Ford,z:number)=>{
  if(ford.raised<4)dir.value=z< -50?-1:1
  rise.value=ford.raised/120
  road.visible=ford.active
 }
}
function meadow(scene:T.Scene,maps:Maps,time:{value:number}){
 const rand=randomSource(522)
 const rows:number[][]=[]
 function plant(x:number,z:number,h:number,cell:number){
  const a=rand()*3.14
  const y=z<0?(Math.abs(x)>32?.46:-.22):ground(x,z)-(h>2?.46:.061)
  for(let i=0;i<2;i++)rows.push([x,y,z,h*(cell===13?.37:1.23),h,cell,a+i*1.57,.62+rand()*.38])
 }
 for(let i=0;i<11300;i++){
  const x=(rand()-.5)*211,z=rand()*141,d=pathDistance(x,z)
  if(d<2.64||buildings.some(([a,b])=>Math.hypot(x-a,z-b)<6))continue
  if(i<1300){
   if((Math.abs(x)<85&&z<127)||d<6)continue
   plant(x,z,5+rand()*10,rand()<.35?13:12)
  }else plant(x,z,.24+.45*rand(),i%7===0?7:i%3?5:4)
 }
 for(const side of [-1,1]){
  for(let i=0;i<185;i++)plant(side*(4+rand()*86),-.8+rand()*3,.55+rand(),5)
  for(let i=0;i<29;i++)plant(side*(6.9+rand()*3.3),-105-rand()*13,2+rand()*6,i%3?13:2)
  for(let i=0;i<115;i++){
   const z=-16-rand()*177,x=side*(39+Math.sin(z*.061)*6+rand()*5)
   plant(x,z,6+rand()*14,i%4?12:13)
  }
 }
 const mat=new T.MeshBasicMaterial({map:maps.flora,side:T.DoubleSide,alphaTest:.45})
 mat.onBeforeCompile=s=>{
  s.uniforms.clock=time
  s.vertexShader='attribute vec2 cell; varying vec3 tint;uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vMapUv=(clamp(uv,.014,.986)+vec2(mod(cell.x,4.),3.-floor(cell.x/4.)))*.25;
   vec3 p=instanceMatrix[3].xyz;
   transformed.x+=.058*uv.y*uv.y*sin(clock*1.69+p.x*.67+p.z*.3);
   if(length(instanceMatrix[1].xyz)<2.)transformed.y*=1.-smoothstep(53.,78.,distance(p,cameraPosition));
   tint=cell.y*mix(vec3(.26,.255,.43),vec3(1.38,.933,.85),uv.y);
  `)
  s.fragmentShader='varying vec3 tint;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=tint;')
 }
 const g=new T.PlaneGeometry(1,1).translate(0,.5,0),mesh=new T.InstancedMesh(g,mat,rows.length)
 const cells:number[]=[],o=new T.Object3D()
 rows.forEach(([x,y,z,w,h,c,a,v],i)=>{
  o.position.set(x,y,z);o.scale.set(w,h,1);o.rotation.y=a;o.updateMatrix()
  mesh.setMatrixAt(i,o.matrix);cells.push(c,v)
 })
 g.setAttribute('cell',new T.InstancedBufferAttribute(new Float32Array(cells),2))
 scene.add(mesh)
}
export function bellwater(maps:Maps){
 const scene=new T.Scene(),time={value:0}
 scene.fog=new T.FogExp2(0xb995a0,.0069)
 const sky=evening(scene,maps),wake=ripple(scene,maps,time),road=stones(scene,maps)
 shore(scene,maps);meadow(scene,maps,time)
 const decor=hamlet(scene,time)
 const sun=new T.DirectionalLight(0xffbd82,2.2)
 sun.castShadow=true;sun.shadow.mapSize.setScalar(1024)
 Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:1,far:120})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.03;sun.shadow.bias=-.00026
 scene.add(sun,sun.target,new T.HemisphereLight(0xffecff,0xc8adce,1.63))
 function update(h:RideState,p:T.Vector3,ford:Ford,t:number,answered:boolean){
  time.value=t;sky.position.copy(p);road(ford,h.z);decor(t,answered)
  sun.target.position.set(Math.round(p.x),0,Math.round(p.z))
  sun.position.copy(sun.target.position).add(offset)
  if(h.z<1&&h.z> -100&&Math.abs(h.speed)>1&&t-wake.value.z>.44)
   wake.value.set(h.x+(Math.floor(t*2)%2?2.96:-2.96),h.z,t)
 }
 const offset=new T.Vector3(-34,37,-46)
 return {scene,update}
}
