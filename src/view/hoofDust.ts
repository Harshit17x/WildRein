import * as T from 'three'
import {hoofPoint,type RideEvent,type RideState} from '../ride/horse.ts'
import type {Foot} from '../ride/footfall.ts'
import {ease,F,pool,roadDistance,trailWidth,world} from '../world/surface.ts'
import {bypass,verge} from '../world/land.ts'
import {circuit,locate,route} from '../race/course.ts'
import {pathDistance} from '../discovery/sites.ts'
import {ground} from '../discovery/ford.ts'
import {streamEdge} from './regionArt.ts'
import {randomSource} from './geometry.ts'
import {shadeUV} from './ground.ts'
import {valleyClay,raceClay,shoreClay} from './soil.ts'
import type {Maps} from './valley/assets.ts'

// Keep the road coordinates of the strike. A drifting plume retains its original soil.
export function soilAt(h:RideState,foot:Foot){
 const {x,z}=hoofPoint(h,foot)
 if(h.jungle){
  const f=h.jungle.sampleSupport(x,z)
  if(f.material==='dirt')return {x,y:f.height,z,normal:f.normal,road:[0,0,0,0],region:'storm' in h.jungle?4:3}
  return
 }
 if(h.river){
  const d=pathDistance(x,z)
  if(z<0||Math.min(d,z*.96)>=3)return
  const normal={x:ground(x-.5,z)-ground(x+.5,z),y:1,z:ground(x,z-.5)-ground(x,z+.5)}
  return {x,y:ground(x,z),z,normal,road:[d,0,0,0],region:2}
 }
 if(h.racing){
  const floor=circuit.sampleSupport(x,z)
  if(!floor.valid||floor.material!=='dirt')return
  const {s,d,a}=locate(x,z)
  if(route===2&&s>=394&&s<=694&&d<streamEdge(s))return
  return {x,y:floor.height,z,normal:floor.normal,road:[d,s,a.w,0],region:1}
 }
 const floor=world.sampleSupport(x,z),s=-z
 if(!floor.valid||floor.material==='wood'||verge(x,s)>0)return
 if(((x-pool.x)/pool.width)**2+((s-pool.s)/pool.depth)**2<1.14**2)return
 return {x,y:floor.height,z,normal:floor.normal,road:[roadDistance(x,s),trailWidth(s),bypass(s),ease((33-Math.abs(s-F))/11)],region:0}
}

const vertexShader=`
 uniform float clock;
 uniform sampler2D grit,shadeTex;
 uniform vec3 lightTint;
 attribute vec4 strike,road,velocity,life,flow;
 varying vec4 tint;
 varying vec4 shape;
 varying vec2 swirl;
 ${shadeUV}
 vec4 soilAtStrike(vec3 p){
  vec4 sampleColor=vec4(0.);
  if(strike.w==4.)sampleColor=vec4(.64,.32,.13,.35);
  else if(strike.w==3.)sampleColor=vec4(.174,.086,.048,.38);
  else if(strike.w==1.){
   vec3 local=p;
   ${raceClay}
   sampleColor=vec4(clay*shade,margin);
  }else if(strike.w==2.){
   vec3 loc=vec3(p.xz,road.x);
   ${shoreClay}
   sampleColor=vec4(path*(.23+grain*1.09+stain*.77),1.-smoothstep(1.97,3.38,d));
  }else{
   ${valleyClay}
   sampleColor=vec4(clay*mix(vec3(.15,.24,.42),vec3(1.),shade),weight);
  }
  return sampleColor;
 }
 void main(){
  float t=clock-life.x;
  if(t<0.||t>=life.y){gl_Position=vec4(2.,2.,2.,1.);return;}
  float age=t/life.y;
  bool clod=life.z<0.;
  float drag=1.-exp(-5.6*t);
  vec3 delta=velocity.xyz*(clod?t:drag);
  if(clod)delta.y-=4.905*t*t;
  else{
   // Air pulled along by the passing horse catches only the suspended fines.
   delta.xz+=flow.xy*drag*drag;
   delta+=vec3(.34,.15,.12)*t*t;
  }
  vec3 slope=vec3(flow.z,1.,flow.w);
  delta.y-=dot(slope.xz,delta.xz);
  vec4 eye=viewMatrix*vec4(strike.xyz+delta,1.);
  float radius=clod?-life.z:life.z*(.105+.69*drag+.47*t);
  vec2 offset=position.xy*radius*vec2(1.,clod?1.24:.78);
  eye.xy+=offset;
  gl_Position=projectionMatrix*eye;
  vec4 soil=soilAtStrike(strike.xyz);
  float opacity=soil.a*life.w*smoothstep(.6,2.1,-eye.z);
  opacity*=clod?1.-smoothstep(.74,1.,age):smoothstep(0.,.025,t)*pow(1.-age,1.18);
  float height=dot(slope,delta)+dot((mat3(viewMatrix)*slope).xy,offset);
  shape=vec4(position.xy,height,clod? -1.:age);
  float seed=velocity.w;
  float a=seed*13.+t*(seed-.5)*2.5;
  swirl=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy+vec2(seed*89.,seed*43.-t*.45);
  vec3 base=soil.rgb*lightTint;
  // Freshly dislodged grit is dark. Fine suspended grains catch more skylight.
  tint=vec4(clod?base*(.22+seed*.48):mix(base,lightTint,.13+.18*drag)*(1.01+.32*seed),opacity);
 }
`
const fragmentShader=`
 uniform sampler2D noiseMap;
 varying vec4 tint;
 varying vec4 shape;
 varying vec2 swirl;
 void main(){
  float r=dot(shape.xy,shape.xy);
  if(r>1.||shape.z<0.)discard;
  gl_FragColor=tint;
  if(shape.w<0.){
   gl_FragColor.a*=1.-smoothstep(.46,1.,r);
  }else{
   // Roll the large eddies and let the fine turbulent edges shear past them.
   vec2 q=swirl/256.;
   float n=texture2D(noiseMap,3.2*q).r*.52
          +texture2D(noiseMap,7.3*q+shape.w*.017).r*.28
          +texture2D(noiseMap,17.*q).r*.14
          +texture2D(noiseMap,39.*q).r*.06;
   float density=1.-smoothstep(.02,.94,r+.68*(.5-n));
   gl_FragColor.a*=density*smoothstep(.13,.76,n)*smoothstep(0.,.105,shape.z);
   gl_FragColor.rgb*=(.85+.36*n+.18*shape.y)*mix(.62,1.,smoothstep(0.,.36,shape.z));
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`

// One world-space pool for the player and nearby rivals, including paired hoof beats.
export function hoofDust(maps:Pick<Maps,'grit'|'ao'>,noiseMap:T.Texture){
 const capacity=704,rand=randomSource(532)
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 g.setIndex([0,1,2,0,2,3])
 function attribute(name:string){
  const a=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
  g.setAttribute(name,a)
  return a
 }
 const strike=attribute('strike'),road=attribute('road'),velocity=attribute('velocity'),life=attribute('life')
 const flow=attribute('flow')
 const clock={value:0},lightTint={value:new T.Color()}
 const mesh=new T.Mesh(g,new T.ShaderMaterial({
  uniforms:{clock,lightTint,grit:{value:maps.grit},shadeTex:{value:maps.ao},noiseMap:{value:noiseMap}},
  transparent:true,depthWrite:false,vertexShader,fragmentShader
 }))
 mesh.name='Hoof dust';mesh.frustumCulled=false
 let index=0,until=0
 function reset(){
  g.instanceCount=index=until=0
  mesh.visible=false
 }
 reset()
 function burst(h:RideState,events:RideEvent[],time:number,rival=false){
  if(!h.grounded||(!h.rear&&h.speed<3))return
  for(const hit of events){
   const landing=hit.type==='land'
   if(!landing&&hit.type!=='hoof')continue
   const feet=landing?[h.lead<0?'LF':'RF']:hit.foot.split('+')
   for(const foot of feet){
    const p=soilAt(h,foot as Foot)
    if(!p)continue
    const hind=foot[1]==='H',side=foot[0]==='L'?-1:1
    const pace=ease((h.speed-3)/11)
    const force=h.rear?.56:Math.min(1.25,(.26+.74*pace)*(landing?1.55:hind?1.12:.88))
    const clouds=rival?4:hind||landing?9:6
    const grit=rival?2:hind?8:5
    const s=Math.sin(h.yaw),c=Math.cos(h.yaw)
    for(let i=0;i<clouds+grit;i++){
     const chip=i>=clouds
     const delay=i===0||h.rear?0:rand()*(hind?.075:.04)
     const lift=chip?.55+rand()*1.85*force:(.14+rand()*.76)*force
     const back=(.09+rand()*(hind?1.33:.88))*force*(chip?2.7:1)
     const spread=(rand()-.5+side*.24)*force*(chip?2.9:1.24)
     const span=chip?lift/4.905:.76+rand()*.67
     const size=chip?-.007-rand()*.016:(.58+rand()*.86)*(.52+.56*force)
     const opacity=(chip?.92:.79*force)*(rival?.79:1)
     const carry=chip?0:Math.max(0,rand()-.28)*h.speed*.29
     strike.setXYZW(index,p.x,p.y+.023,p.z,p.region)
     road.setXYZW(index,p.road[0],p.road[1],p.road[2],p.road[3])
     velocity.setXYZW(index,c*spread-s*back,lift,s*spread+c*back,rand())
     flow.setXYZW(index,s*carry,-c*carry,p.normal.x/p.normal.y,p.normal.z/p.normal.y)
     life.setXYZW(index,time+delay,span,size,opacity)
     until=Math.max(until,time+delay+span)
     g.instanceCount=Math.max(g.instanceCount,index+1)
     index=(index+1)%capacity
    }
    strike.needsUpdate=road.needsUpdate=velocity.needsUpdate=flow.needsUpdate=life.needsUpdate=true
   }
  }
 }
 function draw(scene:T.Scene,time:number){
  if(mesh.parent!==scene){
   scene.add(mesh)
   const sun=scene.children.find(o=>o instanceof T.DirectionalLight)
   const sky=scene.children.find(o=>o instanceof T.HemisphereLight)
   if(sun&&sky)lightTint.value.copy(sky.color).multiplyScalar(sky.intensity/Math.PI)
    .add(sun.color.clone().multiplyScalar(sun.intensity*.66/Math.PI))
  }
  clock.value=time
  mesh.visible=time<until
 }
 return {burst,draw,reset}
}
