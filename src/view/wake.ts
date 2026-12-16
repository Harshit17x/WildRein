import * as T from 'three'
import type {RideState} from '../ride/horse.ts'
import {ease,world} from '../world/surface.ts'
import {circuit} from '../race/course.ts'
import {Ford} from '../discovery/ford.ts'

// Two small meshes follow the existing mount between scenes. No texture or second pass.
export function wake(root:T.Group){
 const ford=new Ford(),normal=new T.Vector3(),up=new T.Vector3(0,1,0)
 const shade=new T.Mesh(new T.CircleGeometry(1,20).rotateX(-Math.PI/2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{strength:{value:0}},
  vertexShader:`varying vec2 p;
   void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform float strength;
   void main(){gl_FragColor=vec4(.111,.066,.032,strength*(1.-smoothstep(.03,1.,dot(p,p))));}`
 }))
 shade.scale.set(.82,1,1.56)
 const geo=new T.BufferGeometry(),points:number[]=[]
 // Seed independent, feathered streaks along both screen edges. The middle stays clear.
 for(let i=0;i<36;i++)for(const [x,y] of [[0,-1],[1,-1],[0,1],[0,1],[1,-1],[1,1]])points.push(x,y,i)
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const uniforms={distanceTravelled:{value:0},power:{value:0},pan:{value:0}}
 const trails=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`uniform float distanceTravelled,power,pan;
   varying vec2 v; varying float alpha;
   void main(){
    float seed=position.z;
    float side=mod(seed,2.)*2.-1.;
    float rnd=fract(seed*.618034+.25);
    float life=fract(distanceTravelled*(.105+.052*rnd)+seed*.371);
    vec2 origin=vec2(pan,.33);
    vec2 delta=vec2(side,fract(.791*seed)*2.1-1.05)-origin;
    v=position.xy;
    float radius=.58+.44*life-v.x*(.05+.16*rnd)*power;
    vec2 p=origin+delta*radius;
    p.y+=v.y*(.004+.007*rnd);
    alpha=power*life*(1.-life)*(1.05+.65*rnd);
    gl_Position=vec4(p,0.,1.);
   }`,
  fragmentShader:`varying vec2 v;varying float alpha;
   void main(){
    float opacity=4.*v.x*(1.-v.x)*(1.-abs(v.y));
    gl_FragColor=vec4(1.,.926,.761,alpha*opacity*opacity);
   }`
 }))
 trails.frustumCulled=false;trails.renderOrder=100
 trails.name='Gallop trails';shade.name='Hoof shade'
 root.add(shade,trails)
 return (h:RideState,visible:boolean,motion:boolean,orbit:number)=>{
  shade.visible=visible
  trails.visible=visible&&motion&&h.speed>10&&Math.abs(orbit)<1.15
  if(!visible)return
  const floor=(h.river?ford:h.racing?circuit:world).sampleSupport(h.x,h.z)
  const {x,y,z}=floor.normal
  normal.set(x,y,z).normalize().applyAxisAngle(up,h.yaw)
  shade.quaternion.setFromUnitVectors(up,normal)
  shade.position.y=floor.height-h.y+.036
  shade.material.uniforms.strength.value=.55-.33*ease(h.y-floor.height)
  uniforms.distanceTravelled.value=h.distance
  uniforms.power.value=ease((h.speed-10)/7)*ease((1.15-Math.abs(orbit))/.8)
  uniforms.pan.value=-.3*orbit+.13*h.turn
 }
}
