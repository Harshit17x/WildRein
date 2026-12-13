import * as T from 'three'
import {meshData,randomSource} from './geometry.ts'
export function horizon(scene:T.Scene){
 const random=randomSource(1703),noise=new Uint8Array(256*256)
 for(let i=0;i<noise.length;i++)noise[i]=random()*255
 const map=new T.DataTexture(noise,256,256,T.RedFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=map.minFilter=T.LinearFilter
 map.needsUpdate=true
 const sky=new T.Mesh(new T.SphereGeometry(820,32,16),new T.ShaderMaterial({
  uniforms:{map:{value:map}},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;void main(){dir=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`uniform sampler2D map; varying vec3 dir;
  float noiseAt(vec2 p){return texture2D(map,p/256.).r;}
  void main(){
   vec3 d=normalize(dir);
   float h=max(d.y,0.);
   float delta=distance(d,normalize(vec3(-.68,.39,-1.)));
   vec3 c=mix(vec3(.99,.856,.65),vec3(.26,.60,.82),smoothstep(-.03,.48,h));
   c=mix(c,vec3(.09,.35,.64),smoothstep(.41,1.,h));
   vec2 uv=d.xz/(h+.04)*vec2(1.5,3.);
   float n=noiseAt(uv)*.51+noiseAt(uv*2.25)*.26+noiseAt(uv*5.)*.14+noiseAt(uv*11.)*.07+noiseAt(uv*24.)*.02;
   float clouds=smoothstep(.49,.65,n)*smoothstep(.025,.2,h);
   c=mix(c,mix(vec3(.83,.85,.91),vec3(1.,.98,.86),smoothstep(.5,.69,n)),clouds*.93);
   c=mix(c,vec3(1.,.84,.56),exp(-delta*2.6)*.67);
   c+=vec3(1.,.92,.65)*(.23*exp(-delta*5.)+.46*exp(-delta*23.)+.65*(1.-smoothstep(.042,.047,delta)));
   gl_FragColor=vec4(c,1.);
  }`
 }))
 sky.renderOrder=5
 scene.add(sky)
 for(let band=0;band<3;band++){
  const p:number[]=[],cols:number[]=[],ind:number[]=[]
  const count=230,depth=590-band*112
  const base=new T.Color(['#a1b5c2','#839fa8','#668882'][band])
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
  let peak=0
  for(let i=0;i<=count;i++){
   const a=i/count*Math.PI*2
   peak=peak*.64+random()-.5
   const height=depth*(.162-.038*band+.06*Math.cos(7*a+band)+.027*Math.sin(19*a)+peak*.052)+20
   for(let j=0;j<4;j++){
    const radius=depth-j*18+(random()-.5)*12
    p.push(Math.sin(a)*radius,j===3?-48:height*(1-j*.26),-125-Math.cos(a)*radius)
    const c=base.clone().multiplyScalar(.82+random()*.26)
    if(j===0&&height>depth*.214)c.lerp(new T.Color('#ffebc9'),.64)
    else c.lerp(new T.Color('#ffdec1'),j===3?.48:.1)
    cols.push(c.r,c.g,c.b)
    const k=i*4+j
    if(i&&j)ind.push(k-5,k-1,k,k-5,k,k-4)
   }
  }
  scene.add(meshData(p,cols,ind,m))
 }
 return sky
}
