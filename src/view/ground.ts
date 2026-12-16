import {valleyClay} from './soil.ts'
import * as T from 'three'
import {B,F,roadDistance,halfDeck,trailX,trailWidth,ease,terrain,terrainRow} from '../world/surface.ts'
import {cellIds,columns,bypass,chunk,survey} from '../world/land.ts'
import {meshData,randomSource} from './geometry.ts'
import type {Maps} from './valley/assets.ts'
const {west,south,width,length}=survey.mask
export const shadeUV=`vec2 shadowUv(vec3 p){return vec2((p.x+`+(-west).toFixed(1)+`)/`+width.toFixed(1)+`,1.-(-p.z+`+(-south).toFixed(1)+`)/`+length.toFixed(1)+`);}\n`
import {yieldToBrowser} from '../app/yield.ts'
export async function ground(scene:T.Scene,maps:Maps){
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
 const rand=randomSource(19)
 const moss=new T.Color(0x5c803c),hay=new T.Color(0xbac350),blue=new T.Color(0x437762)
 for(const id of cellIds){
  const p:number[]=[],c:number[]=[],idx:number[]=[],uv:number[]=[]
  const color=new T.Color()
  const stops=Array.from({length:chunk+1},(_,j)=>id*chunk+j)
  if(id===-1)stops.unshift(-360,-260,-170,-122,-95,-75)
  if(id===5)stops.push(404,424,465,530,620,698)
  for(const edge of [B-halfDeck,B+halfDeck])if(edge>stops[0]&&edge<stops.at(-1)!)stops.push(edge)
  stops.sort((a,b)=>a-b)
  for(const s of stops){
   const line=columns(s),center=trailX(s),width=trailWidth(s),offset=bypass(s),near=ease((33-Math.abs(s-F))/11)
   for(const [j,[x,y,z]] of line.entries()){
    const side=x-center,d=Math.abs(side),k=p.length/3,n=line.length
    const mound=ease((d-32)/93)
    const ridge=mound*(3*Math.sin(x*.064+z*.051)+3*Math.sin(z*.053-x*.027)+3*Math.cos(x*.09))
    p.push(x,y+ridge*ease((d-70)/67)*ease((Math.abs(s-B)-halfDeck)/30),z)
    const v=.41+.17*Math.sin(.23*x+.041*s)+.21*Math.sin(x*.12-s*.34)+.25*rand()
    color.copy(moss).lerp(hay,v).lerp(blue,.73*mound).multiplyScalar(1-.3*mound)
    c.push(color.r,color.g,color.b)
    uv.push(s>=0&&s<248?d:roadDistance(x,s),width,offset,near)
    if(j&&k>=n)idx.push(k-n-1,k-n,k,k-n-1,k,k-1)
   }
  }
  const mesh=meshData(p,c,idx,material)
  mesh.geometry.setAttribute('track',new T.Float32BufferAttribute(uv,4))
  // Share normals across chunk boundaries as well as positions.
  const normals=mesh.geometry.attributes.normal
  const v=new T.Vector3(),rowLength=p.length/stops.length
  for(let j=0;j<stops.length;j++){
   const s=stops[j],cx=trailX(s),same=terrainRow(s),north=terrainRow(s+.3),south=terrainRow(s-.3)
   for(let i=j*rowLength;i<(j+1)*rowLength;i+=3){
    const x=p[i]
    if(Math.abs(x-cx)>70)continue
    v.set(same(x-.3)-same(x+.3),.6,north(x)-south(x)).normalize()
    normals.setXYZ(i/3,v.x,v.y,v.z)
   }
  }
  mesh.name='Resident trail '+id
  mesh.receiveShadow=true;scene.add(mesh)
  await yieldToBrowser()
 }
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
