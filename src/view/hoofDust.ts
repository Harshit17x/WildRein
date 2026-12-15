import * as T from 'three'
import {randomSource} from './geometry.ts'
import type {Sprint} from '../race/race.ts'

// One bounded pool of soft billboards for all hoof strikes and take-offs.
export function hoofDust(scene:T.Group){
 const n=176,positions=new T.Float32BufferAttribute(new Float32Array(n*3),3)
 const birth=new T.Float32BufferAttribute(new Float32Array(n*4).fill(-100),4)
 const g=new T.BufferGeometry()
 g.setAttribute('position',positions);g.setAttribute('life',birth)
 const time={value:0},rand=randomSource(532)
 const mat=new T.ShaderMaterial({
  uniforms:{time},transparent:true,depthWrite:false,
  vertexShader:`attribute vec4 life;uniform float time;varying float alpha;
    void main(){
     float age=clamp((time-life.x)*1.47,0.,1.);
     float radius=life.y*(.11+.53*age);
     vec3 p=position+vec3(life.z*age,age*(life.y*.38+.18),life.w*age);
     vec4 eye=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*eye;
     gl_PointSize=clamp(530.*radius/max(1.,-eye.z),1.,110.);
     alpha=.28*pow(1.-age,1.37)*smoothstep(.35,2.,-eye.z);
    }`,
  fragmentShader:`varying float alpha;
   void main(){
    vec2 xy=gl_PointCoord*2.-1.;
    float d=dot(xy,xy);
    gl_FragColor=vec4(.97,.79,.54,alpha*pow(max(0.,1.-d),2.));
   }`
 })
 const dust=new T.Points(g,mat);dust.frustumCulled=false;scene.add(dust)
 let index=0,previous:Sprint|undefined
 function burst(r:Sprint){
  if(r!==previous){birth.array.fill(-100);birth.needsUpdate=true;previous=r}
  for(let id=r.tick<0?0:1;id<6;id++){
   const e=r.pack[id],h=e.h
   if(Math.abs(e.s-r.player.s)>38||id!==0&&h.speed<6)continue
   for(const hit of r.events[id]){
    if(hit.type!=='hoof'&&hit.type!=='land'&&hit.type!=='brush')continue
    const count=!id?6:hit.type==='hoof'?3:10
    for(let i=0;i<count;i++){
     const side=(hit.foot.startsWith('L')?-.22:.22)+.12*(rand()-.5)
     const aft=hit.foot.endsWith('F')?-.56:.78
     const sin=Math.sin(h.yaw),cos=Math.cos(h.yaw)
     positions.setXYZ(index,h.x+side*cos-aft*sin,h.y+.054,h.z+side*sin+aft*cos)
     birth.setXYZW(index,r.tick/60,.62+rand()*.8,rand()-.5-sin*.42,rand()-.5+cos*.42)
     index=(index+1)%n
    }
    positions.needsUpdate=birth.needsUpdate=true
   }
  }
 }
 return {burst,draw:(t:number)=>{time.value=t}}
}
