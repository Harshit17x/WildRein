import * as T from 'three'
import {Batch,randomSource} from './geometry.ts'
import {pitchedRoof,voussoirs} from './joinery.ts'
import {buildings,ground} from '../discovery/ford.ts'
import {pathDistance} from '../discovery/sites.ts'

const wood=0x66372b,brass=0xe7ac56,cream=0xffe5b6,blue=0x136074
export function hamlet(scene:T.Scene,time:{value:number}){
 const b=new Batch(),shine=new Batch(),rand=randomSource(173)
 const spots:number[]=[]
 function lamp(x:number,y:number,z:number,k=1){
  for(const d of [-1,1]){
   b.box(x,y+d*.225*k,z,.36*k,.075*k,.36*k,wood)
   for(const side of [-1,1])b.box(x+side*.14*k,y,z+d*.14*k,.034*k,.43*k,.034*k,brass)
  }
  shine.box(x,y,z,.266*k,.421*k,.266*k,0xffd38b)
  spots.push(x,y,z)
 }
 function bell(parent:T.Object3D,x:number,y:number,z:number,k:number){
  const root=new T.Group()
  parent.add(root);root.position.set(x,y,z);root.scale.setScalar(k)
  const p=new Batch()
  const section=[[.06,0],[.35,-.15],[.65,-.35],[.69,-.64],[.74,-1.07],[.85,-1.37],[1.04,-1.61],[1.07,-1.7],[.91,-1.72],[.6,-1.22],[.01,-.47]]
  p.add(new T.LatheGeometry(section.reverse().map(([u,v])=>new T.Vector2(u,v)),36),0x9d6840,0,0,0)
  for(const [r,h] of [[.64,.36],[.71,.69],[.82,1.28],[1.055,1.67]])
   p.add(new T.TorusGeometry(r,.046,6,32),brass,0,-h,0,1.57)
  p.beam([0,0,0],[0,-1.96,0],.067,wood)
  p.add(new T.SphereGeometry(.189,12,8),brass,0,-1.91,0)
  for(let i=0;i<15;i++)p.box(.733*Math.sin(i*.419),-.92,.733*Math.cos(i*.419),.136,.136,.08,brass,0,i*.419,.785)
  p.finish(root)
  return root
 }
 // Bricked island causeway, two piers and a double archivolt.
 b.add(new T.CylinderGeometry(13.1,15,1.6,48),0x786364,0,-.81,-112)
 for(let u=-7;u<=7;u++)for(let v=-6;v<=6;v++){
  const x=u*1.62+(v%2)*.81,zz=v*1.94
  if(Math.hypot(x,zz)<12.85)b.box(x,-.106,zz-112,1.606,.22,1.924,[0x9e8981,0x8d8386,0xa09591,0x82777a][Math.floor(rand()*4)])
 }
 for(const r of [1.96,2.18,3.47])b.add(new T.TorusGeometry(r,.034,5,64),brass,0,.026,-105,1.57)
 for(let i=0;i<12;i++){
  const a=i*.5236
  b.box(2.78*Math.cos(a),.02,-105+2.78*Math.sin(a),.58,.024,.58,0xc1a365,0,.785-a)
 }
 for(let i=0;i<55;i++){
  const a=i*6.283/55
  b.box(13.6*Math.cos(a),-.39,-112+13.6*Math.sin(a),1.15,.72,1.48,i%3?0x967d71:0x867675,0,-a)
 }
 const z=-110,palette=[0xa48172,0xaa9186,0xb6a090,0x877576,0xc8a680]
 for(const side of [-1,1]){
  const x=side*4.43
  b.box(x,2.9,z,1.55,5.9,2.11,wood)
  for(let i=0;i<11;i++)b.box(x,.27+i*.54,z,1.66,.528,2.19,palette[i%5])
  for(const y of [.23,.74,5.4,5.86])b.box(x,y,z,2.14,.32,2.66,0xe0b68f)
  b.beam([x,0,z+1.2],[x,5.52,z+1.2],.36,0x97766b)
  b.box(x,4.3,z+1.64,1.14,3.11,.07,blue)
  b.box(x,4.2,z+1.71,.53,.53,.08,brass,0,0,.785)
  b.box(x,4.2,z+1.79,.36,.36,.07,blue,0,0,.785)
  for(const d of [-1,1])b.box(x+d*.49,4.3,z+1.7,.044,3.1,.09,brass)
  b.box(x,1.44,z+1.59,1.04,.18,1.35,wood)
  lamp(x,2.06,z+1.73,2.3)
  for(let i=0;i<3;i++){
   const zz=-100.5-3.13*i
   b.box(side*2.99,.46,zz,.66,1.08,.66,0x78575a)
   b.box(side*2.99,1.03,zz,.88,.16,.88,brass)
   lamp(side*2.99,1.53,zz,1.7)
  }
 }
 voussoirs(b,0,5.8,z,4.41,1.68,2.16,25,palette)
 for(let i=0;i<25;i++){
  const a=(i+.5)*Math.PI/25
  for(const [r,depth,h] of [[5.34,2.33,.21],[3.58,2.37,.21]]){
   b.box(r*Math.cos(a),5.8+r*Math.sin(a),z,h,.128*r,depth,h<1?0xf0cc9a:palette[i%5],0,0,a)
  }
  shine.add(new T.IcosahedronGeometry(.081),0xffda84,4.42*Math.cos(a),5.8+4.42*Math.sin(a),z+1.1)
 }
 b.box(0,7.53,z,7.2,.42,.61,wood)
 b.box(0,10.41,z,1.08,1.85,2.55,brass)
 shine.box(0,10.46,z+1.3,.65,.65,.09,0xfff6be,0,0,.785)
 const main=bell(scene,0,7.42,z,1.48)
 // Shore lanterns and a procession of old marker posts.
 for(const side of [-1,1]){
  for(let i=0;i<=11;i++){
   const x=side*(3.48+.17*Math.sin(i)),zz=-9*i
   b.beam([x,-1,zz],[x,1.22,zz],.148,wood,.113)
   b.box(x,.77,zz,.29,.18,.29,brass)
   lamp(x,1.47,zz,1.22)
  }
  for(let i=0;i<162;i++){
   const x=side*(4.8+rand()*70),zz=rand()*2-1.52,h=.49+rand()*1.5
   b.beam([x,-.43,zz],[x+.15,h,zz],.032,0x5f6939,.014)
   if(i%2)b.beam([x+.15,h-.24,zz],[x+.176,h+.093,zz],.066,0xa95127)
  }
  for(let i=0;i<67;i++){
   const x=side*(5+rand()*82),zz=rand()*3.9-3
   b.add(new T.DodecahedronGeometry(.24+rand()*.67).scale(1.3,.67,1),palette[i%5],x,-.24,zz,0,rand()*3)
  }
  for(let i=0;i<36;i++){
   const q=-11-5.4*i,x=side*(43+Math.sin(q*.061)*6)
   b.add(new T.DodecahedronGeometry(1,0).scale(10,3+rand()*2,10),0x4d5857,x,-1.08,q)
   b.add(new T.DodecahedronGeometry(1).scale(5,1.7,5),0x695863,x-side*8,-.57,q)
  }
  for(let i=0;i<20;i++){
   const x=side*(78+rand()*84),zz=-10-rand()*214
   b.add(new T.IcosahedronGeometry(1,1).scale(22+rand()*33,5+rand()*18,25+rand()*36),0x33465a,x,-6,zz)
  }
 }
 for(const [x,z,w,d] of buildings){
  const y=ground(x,z),h=4.33
  b.box(x,y+1.62,z,w*2,h+1,d*2,cream)
  pitchedRoof(b,x,y+4.28,z,w,d,.58,0,0xe1ab78,0x863f3c,0x502c2c)
  b.box(x,y-.65,z,w*2.03,1.93,d*2.03,0x776051)
  for(const side of [-1,1]){
   for(let i=-1;i<=1;i++){
    b.box(x+side*w,y+2.25,z+i*d*.6,.13,1.83,1.34,wood)
    for(const j of [-1,1])shine.box(x+side*(w+.08),y+2.25,z+i*d*.6+j*.289,.12,1.39,.47,0xffc374)
   }
   for(const k of [-1,1])b.box(x+k*w*.96,y+2,z+side*d*.96,.23,4.55,.23,wood)
   b.box(x,y+4,z+side*d*.99,w*2,.31,.24,wood)
   b.box(x,y+1.44,z+side*d,2,3,.18,blue)
   b.box(x-1.55,y+2.91,z+side*d,.094,.096,.62,wood)
   lamp(x-1.55,y+2.68,z+side*(d+.24))
   for(const k of [-1,1]){
    const mx=x+k*w*.64,mz=z+side*d
    b.box(mx,y+2.12,mz,1.26,1.72,.18,wood)
    for(const u of [-1,1])for(const v of [-1,1])
     shine.box(mx+u*.261,y+2.12+v*.36,mz+side*.08,.437,.634,.085,0xffc374)
    b.box(mx,y+1.21,mz,1.52,.14,.49,wood)
   }
   b.box(x,y+.12,z+side*(d+.35),2.68,.31,.76,0xb49877)
   b.box(x,y+2.83,z+side*(d+.12),2.28,.21,.46,wood)
   b.box(x+side*.83,y+1.29,z+side*(d+.14),.12,.26,.12,brass)
   for(const height of [.48,3.46])b.box(x+side*w,y+height,z,.14,.108,d*1.96,0x987258)
   for(let i=-1;i<=1;i++)b.box(x+side*w,y+1.34,z+i*d*.6,.33,.105,1.53,wood)
   for(const k of [-1,1])b.beam([x+k*1.13,y+.15,z+side*(d+.07)],[x-k*1.13,y+2.74,z+side*(d+.07)],.065,brass)
  }
  b.box(x+2,y+5.5,z-1,.84,3.1,.89,0x945347)
  b.box(x+2,y+7.05,z-1,1.04,.21,1.08,wood)
 }
 // Wind-blown linen, orchard fruit and the smaller answering bell.
 const cloth=new Batch()
 const line=ground(-56,83)+3.74
 for(const x of [-63,-49])b.beam([x,line-4,83],[x,line+.3,83],.125,wood)
 b.beam([-63,line,83],[-49,line,83],.044,wood)
 for(let i=0;i<9;i++){
  const x=-62+i*1.5
  for(const k of [-1,1])b.box(x+k*.48,line,83,.062,.24,.12,wood)
  cloth.add(new T.PlaneGeometry(1.25,1.31,9,8),i%3===0?blue:cream,x,line-.655,83)
  cloth.add(new T.PlaneGeometry(1.25,.069,9,1),brass,x,line-1.18,83.008)
  cloth.add(new T.PlaneGeometry(1.25,.035,9,1),blue,x,line-1.07,83.008)
 }
 const linen=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 linen.onBeforeCompile=s=>{
  s.uniforms.clock=time
  s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float hem=clamp((`+line.toFixed(3)+`-position.y)*.78,0.,1.);
   transformed.z+=hem*(.155*sin(position.x*1.9+clock*2.3)+.086*sin(position.x*12.+clock)+.149);
   transformed.y+=hem*.04*sin(clock+position.x*5.);
  `)
 }
 cloth.finish(scene,false,linen)
 // The shell relief repeats the symbol stitched into the journal.
 const sy=ground(-4,4)
 b.add(new T.DodecahedronGeometry(1).scale(1.26,.83,.68),0x806055,-4,sy+.42,4)
 for(let j=-4;j<=4;j++){
  const a=j*.252
  b.beam([-4,sy+.27,4.64],[-4+.73*Math.sin(a),sy+.39+.69*Math.cos(a),4.61],.04,j%2?brass:cream,.09)
 }
 for(let i=0;i<17;i++){
  const x=47+(i%6)*5,z=39+Math.floor(i/6)*12
  if(pathDistance(x,z)<4)continue
  const y=ground(x,z)
  b.beam([x,y,z],[x+.26,y+3.54,z],.22,wood,.14)
  for(let j=0;j<4;j++)b.add(new T.DodecahedronGeometry(1.78),j%2?0x728438:0x586934,x+Math.cos(j*1.57),y+3.5+rand(),z+Math.sin(j*1.57))
  for(let j=0;j<16;j++)b.add(new T.IcosahedronGeometry(.141),0xdf4824,x+Math.cos(j)*2.22,y+2.8+rand(),z+Math.sin(j)*2.22)
 }
 const oy=ground(62,52)
 for(const x of [60,64])b.beam([x,oy-.4,52],[x,oy+5,52],.17,wood)
 b.box(62,oy+4.73,52,5,.34,.41,wood);bell(scene,62,oy+4.6,52,.72)
 for(const [x,z] of [[-59,86],[-5.42,4],[65,55],[14,16],[-21,77],[22,66],[-32,48],[36,30]]){
  const y=ground(x,z)
  b.box(x,y+1.42,z,.19,2.94,.19,wood)
  b.box(x,y+2,z,1.28,1.28,.145,blue,0,0,.785)
  for(const side of [-1,1]){
   for(let i=-1;i<=1;i++)b.box(x+i*.284,y+2,z+side*.105,.115,.94-.28*Math.abs(i),.1,brass,0,0,-i*.33)
  }
  lamp(x,y+3.13,z,1.43)
 }
 // Bright field of floating lamps, glints and fireflies.
 b.finish(scene);shine.finish(scene,false,new T.MeshBasicMaterial({vertexColors:true}))
 const count=spots.length/3
 for(let i=0;i<600;i++)spots.push((rand()-.5)*144,rand()*4.6+.4,rand()*214-115)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(spots,3))
 const flash={value:-50}
 const glow=new T.Points(g,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{t:time,flash},
  vertexShader:`uniform float t; uniform float flash;varying float pulse;varying float fire;
   void main(){
    vec3 p=position;
    fire=step(float(`+count+`),float(gl_VertexID));
    p.y+=fire*.35*sin(t+p.x);p.x+=fire*.53*cos(t+p.z);
    vec4 v=modelViewMatrix*vec4(p,1.);
    float a=max(.0,1.-abs(length(p.xz-vec2(0.,-106.))-(t-flash)*24.)*.11);
    v.z+=mix(.46,.0,fire);gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(mix(1520.,187.,fire)/max(1.,-v.z),3.,210.);
    pulse=mix(.48,.68*pow(.5+.5*sin(t*2.+p.z*23.),3.),fire)+a;
   }`,
  fragmentShader:`varying float pulse;varying float fire;void main(){
   float r=length(gl_PointCoord-.5)*2.;
   gl_FragColor=vec4(1.,.69+.26*fire,.25+.44*fire,pulse*(exp(-r*4.)+fire*exp(-r*19.))*(1.-smoothstep(.7,1.,r)));
  }`
 }))
 scene.add(glow)
 let rung=false
 return (t:number,answered:boolean)=>{
  if(answered&&!rung){flash.value=t;rung=true}
  main.rotation.z=Math.sin((t-flash.value)*4.3)*.59*Math.exp(-Math.max(0,t-flash.value)*.56)
 }
}
