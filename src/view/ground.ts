import {valleyClay} from './soil.ts'
import * as T from 'three'
import {B,halfDeck} from '../world/surface.ts'
import {cellIds,survey} from '../world/land.ts'
import {unpack,type Geometry} from './generation/buffers.ts'
import type {Maps} from './valley/assets.ts'
const {west,south,width,length}=survey.mask
export const shadeUV=`vec2 shadowUv(vec3 p){return vec2((p.x+`+(-west).toFixed(1)+`)/`+width.toFixed(1)+`,1.-(-p.z+`+(-south).toFixed(1)+`)/`+length.toFixed(1)+`);}\n`
export function ground(scene:T.Scene,maps:Maps,strips:Geometry[]){
 const material=new T.MeshLambertMaterial({vertexColors:true})
 material.onBeforeCompile=shader=>{
  shader.uniforms.grit={value:maps.grit};shader.uniforms.shadeTex={value:maps.ao}
  const vary='varying vec3 p; varying vec4 road;\n'
  shader.vertexShader=vary+'attribute vec4 track;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\np=position;road=track;')
  shader.fragmentShader=vary+'uniform sampler2D grit,shadeTex;\n'+shadeUV+shader.fragmentShader.replace('#include <color_fragment>',`
   ${valleyClay}
   vec3 field=vColor.rgb*(.89+soil.g*.19+broad*.86);
   float bank=1.-smoothstep(10.,13.45,abs(p.z+`+B.toFixed(4)+`));
   vec3 base=mix(field,clay,weight);
   base=mix(base,vec3(.26,.183,.11)*soil,bank);
   diffuseColor.rgb*=base*mix(vec3(.15,.24,.42),vec3(1.),shade);
  `)
 }
 strips.forEach((raw,i)=>{
  const mesh=new T.Mesh(unpack(raw),material)
  mesh.name='Resident trail '+cellIds[i]
  mesh.receiveShadow=true;scene.add(mesh)
 })
}

export function river(scene:T.Scene,maps:Maps,time:{value:number}){
 const water=new T.Mesh(new T.PlaneGeometry(590,halfDeck*2,120,15),new T.ShaderMaterial({
  uniforms:{clock:time,textureGrain:{value:maps.grit},sky:{value:maps.alpine}},
  vertexShader:`uniform float clock; varying vec3 pos;
   void main(){
    pos=(modelMatrix*vec4(position,1.)).xyz;
    pos.y+=.047*sin(pos.x*.8+pos.z*2.-clock*2.4)+.029*cos(pos.x*1.9+pos.z*.79-clock*3.);
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
   }`,
  fragmentShader:`uniform float clock;uniform sampler2D textureGrain,sky;varying vec3 pos;
   void main(){
    vec2 uv=pos.xz;float t=clock;
    vec2 grain=texture2D(textureGrain,uv*vec2(.036,.137)-vec2(.031*t,.005*t)).rg-.66;
    float a=sin(uv.x*3.44+uv.y*4.18-2.3*t+grain.x*9.);
    float b=cos(uv.y*7.+uv.x*1.3-2.*t+grain.y*12.);
    vec3 n=normalize(vec3(a*.054+grain.x*.46,1.,b*.084+grain.y*.56));
    vec3 eye=normalize(cameraPosition-pos),dir=reflect(-eye,n);
    vec3 clouds=texture2D(sky,vec2(atan(dir.x,-dir.z)*.31831+.698,.28+abs(dir.y)*.97)).rgb;
    float bank=smoothstep(6.,11.7,abs(pos.z+`+B.toFixed(3)+`));
    vec3 bed=mix(vec3(.07,.379,.409),vec3(.33,.64,.55),bank+grain.x*.55);
    vec3 color=mix(bed,clouds,.11+.65*pow(1.-clamp(dot(n,eye),0.,1.),3.));
    float spark=dot(dir,normalize(vec3(-.74,.42,-.95)));
    color+=vec3(1.,.92,.65)*smoothstep(.992,.9999,spark);
    color+=vec3(.27,.38,.39)*smoothstep(.94,1.44,grain.x*2.+a*.4+b*.39+bank*.32);
    color*=.66+.34*smoothstep(3.9,6.4,abs(pos.x));
    gl_FragColor=vec4(mix(color,vec3(.72,.80,.85),smoothstep(60.,245.,distance(cameraPosition,pos))),1.);
   }`
 }))
 water.rotation.x=-Math.PI/2;water.position.set(0,-1.13,-B)
 scene.add(water)
}
