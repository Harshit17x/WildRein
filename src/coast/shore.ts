import * as T from 'three'
import {Batch,randomSource} from '../view/geometry.ts'
import {ease} from '../world/surface.ts'
import {bed,path,ridge,spur,reef,type Bay} from './bay.ts'

const noise=`
float grain(vec2 p){
 vec3 a=fract(vec3(p.xyx)*.1031);
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float n(vec2 p){
 vec2 a=floor(p),u=smoothstep(vec2(0.),vec2(1.),fract(p));
 return mix(mix(grain(a),grain(a+vec2(1.,0.)),u.x),
            mix(grain(a+vec2(0.,1.)),grain(a+1.),u.x),u.y);
}
float cloud(vec2 p){return .56*n(p)+.29*n(p*2.2)+.15*n(p*5.1);}
`
const end=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function shore(scene:T.Scene,g:Bay){
 const high=g.high,time={value:0},sea={value:g.sea}
 const sky=new T.Mesh(new T.SphereGeometry(888,48,26),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{time,night:{value:g.trail?1.22:high?1:0},cove:{value:g.trail?1:0}},
  vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 ray;uniform float time,night,cove;`+noise+`
  void main(){
   vec3 d=normalize(ray);
   vec3 sun=normalize(vec3(.38,.133,-1.));
   float y=max(0.,d.y),r=length(d-sun);
   vec3 mist=mix(vec3(1.,.68,.41),vec3(.72,.48,.51),night);
   vec3 zen=mix(vec3(.047,.32,.52),vec3(.055,.085,.245),night);
   vec3 c=mix(mist,zen,1.-exp(-5.*y));
   vec2 p=d.xz/(y+.09)*vec2(1.2,3.)+vec2(time*.016,0.);
   float m=smoothstep(.44,.77,cloud(p)+.09*n(p*9.))*smoothstep(.0,.17,y);
   c=mix(c,mix(vec3(1.,.87,.69),vec3(.47,.31,.45),night),m*.83);
   c+=vec3(1.,.49,.13)*exp(-5.8*r)*.8+vec3(1.,.85,.54)*(.023/(r+.012)+1.-smoothstep(.039,.042,r));
   float veil=sin(8.*d.x+17.*d.z+time*.12+n(6.*d.xz));
   c=mix(c,c*vec3(.32,.58,.83)+vec3(.03,.22,.18)*smoothstep(.4,1.,veil)*smoothstep(.05,.43,y),cove);
   gl_FragColor=vec4(c,1.);
  `+end
 }))
 sky.renderOrder=-5;scene.add(sky)
 const land=new T.PlaneGeometry(448,810,320,578).rotateX(-Math.PI/2).translate(-104,0,-330)
 const p=land.attributes.position,c=new T.Color(),leaf=new T.Color(0x67783c),rgb=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),s=-p.getZ(i),y=(g.trail?reef:bed)(x,s),distance=path(x,s)
  p.setY(i,y)
  const scrub=ease((distance-3.5+Math.sin(s*.62+x*.45)*.7)/4)*ease((y-4.8)/2)
  c.set(y<g.sea+.44?0xb68761:0xe4b679).lerp(leaf,scrub)
  c.multiplyScalar(.91+.07*Math.cos(x*.56+s*.37)+.06*Math.sin(x*.2-s*.15))
  if(g.trail&&x>48&&s>=134&&s<396)c.set(y<5.5?0x3f9180:0xa69663)
  if(x>21&&x<35&&s>269&&s<332)c.multiplyScalar(.5)
  c.toArray(rgb,i*3)
 }
 land.computeVertexNormals()
 land.setAttribute('color',new T.BufferAttribute(rgb,3))
 const sand=new T.MeshLambertMaterial({vertexColors:true})
 sand.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 beachPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbeachPos=position;')
  shader.fragmentShader='varying vec3 beachPos;\n'+noise+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 uvSand=beachPos.xz;
   float ripple=sin(uvSand.x*6.+uvSand.y*13.+n(uvSand*.7)*5.);
   float flecks=grain(floor(uvSand*39.));
   diffuseColor.rgb*=.71+.35*cloud(uvSand*.87)+.21*flecks+.064*ripple*(1.-smoothstep(1.,5.,beachPos.y));
  `)
 }
 const ground=new T.Mesh(land,sand);ground.receiveShadow=true;scene.add(ground)
 // The central patch follows the bed. Extend its edge out to the horizon.
 const seaGeo=land.clone(),v=seaGeo.attributes.position
 for(let i=0;i<v.count;i++){
  if(v.getX(i)>119||v.getX(i)<-327)v.setX(i,Math.sign(v.getX(i))*1400)
  if(v.getZ(i)>74||v.getZ(i)<-734)v.setZ(i,Math.sign(v.getZ(i))*1550)
 }
 const water=new T.Mesh(seaGeo,new T.ShaderMaterial({
  transparent:g.trail,depthWrite:!g.trail,
  uniforms:{time,sea,trail:{value:g.trail?1:0},night:{value:high?1:0}},
  vertexShader:`uniform float sea;varying float depth;varying vec3 pos;
  void main(){depth=sea-position.y;pos=vec3(position.x,sea,position.z);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);}`,
  fragmentShader:`uniform float time,night,trail;varying float depth;varying vec3 pos;`+noise+`
  void main(){
   vec2 p=pos.xz;
   vec3 eye=normalize(pos-cameraPosition);
   float d=length(pos-cameraPosition),t=time*.55;
   float waves=cloud(p*vec2(.62,2.6)+vec2(t,-t))+n(p*vec2(1.6,4.)-t)*.28;
   float crest=sin(depth*13.+waves*4.-t*4.);
   float foam=(1.-smoothstep(.02,.66,depth))*(.4+.45*crest+.4*waves);
   vec3 base=mix(vec3(.067,.57,.54),vec3(.008,.15,.23),smoothstep(.1,2.7,depth));
   base*=.74+.44*waves;
   float glare=pow(max(0.,dot(eye.xz,normalize(vec2(.38,-1.)))),34.);
   vec3 c=mix(base,vec3(.68,.87,.83),clamp(foam,0.,.94));
   c+=vec3(1.,.69,.32)*glare*(.22+1.8*smoothstep(.74,.86,waves));
   c+=.31*smoothstep(.84,.92,waves);
   c=mix(c,mix(vec3(1.,.68,.41),vec3(.72,.48,.51),night),smoothstep(44.,590.,d));
   float pool=trail*smoothstep(45.,56.,p.x)*(1.-smoothstep(27.,58.,d));
   c=mix(c,c*vec3(.3,.94,1.)+vec3(.006,.13,.12),pool);
   gl_FragColor=vec4(c,1.-pool*.58);
  `+end
 }))
 scene.add(water)
 const r=randomSource(932),b=new Batch()
 for(let i=0;i<60;i++){
  const a=i*2.4,d=515+r()*135,x=Math.cos(a)*d,z=Math.sin(a)*d-295
  const size=14+r()*52
  for(let j=0;j<6;j++){
   b.rock(40+r()*58,size*(.6+r()*.65),36+r()*49,j%2?0x425164:0x384355,x+r()*112,-13,z+r()*70,.19,a,.36)
  }
 }
 b.finish(scene,false)
 return (cam:T.Camera,t:number)=>{sky.position.copy(cam.position);time.value=t}
}

export function grove(scene:T.Scene,g:Bay){
 const b=new Batch(),r=randomSource(7821)
 function palm(x:number,s:number,h:number){
  const y=bed(x,s),z=-s,a=r()*6.28,dx=Math.sin(a)*h*.25,dz=Math.cos(a)*h*.25
  const crown=[x+dx,y+h,z+dz]
  b.beam([x,y-.42,z],[x+dx*.65,y+h*.48,z+dz*.65],.38,0x744529,.27)
  b.beam([x+dx*.65,y+h*.48,z+dz*.65],crown,.29,0x69412e,.18)
  g.wall(x,s,.72,.72,'trunk')
  for(let i=0;i<11;i++){
   const angle=i*2.4+a,u=Math.cos(angle),v=Math.sin(angle),len=h*(.27+r()*.23),rise=(i%3)*.78
   const color=[0x205445,0x548337,0x8ca435,0x326839][i%4]
   let last=crown
   for(let j=1;j<=5;j++){
    const f=j/5,m=len*f,q=[x+dx+u*m,y+h+f*(rise+2)-f*f*3.3,z+dz+v*m]
    b.beam(last,q,.045,color)
    for(const sign of [-1,1]){
     const k=.7*Math.sin(f*2.8)
     b.beam(last,[q[0]+sign*v*k,q[1]-.34,q[2]-sign*u*k],.23,color,.018)
    }
    last=q
   }
  }
 }
 for(let i=0;i<9;i++){
  for(let j=0;j<90;j++){
   const s=i*72+r()*72-18,side=r()<.5?1:-1
   const x=(j%3?ridge(s):spur(s))+side*(8+r()*28)
   const y=bed(x,s)
   if(y<5.9||path(x,s)<7||Math.abs(s-300)<12&&x> -81||s>482&&Math.abs(x)<26||s>597&&x> -75&&x<26||s<65&&Math.abs(x)<30)continue
   if(j%8===0)palm(x,s,6+r()*8)
   else if(j%4===0){
    const k=.7+r()*Math.min(6,path(x,s)*.34)
    b.rock(k,k*1.42,k,0x584a4b,x,y-.28,-s,.2,r(),.24)
    g.wall(x,s,k*1.68,k*1.68,'trunk')
   }
   for(let k=0;k<12;k++){
    const u=x+r()*5-2,v=s+r()*5-2
    b.beam([u,bed(u,v)-.15,-v],[u+r()-.5,bed(u,v)+r()*.88,-v+r()-.5],.14,k%2?0x708431:0xa49d39,.008)
   }
  }
  b.finish(scene)
 }
 for(const [x,s] of [[-7,8],[9,21],[-13,40],[9,54],[-13,73],[15,87],[34,119],[-42,270],[-73,310],[-21,521],[21,551],[-17,589]])palm(x,s,9+r()*4)
 b.finish(scene)
}
