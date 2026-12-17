import {raceClay} from './soil.ts'
import * as T from 'three'
import {shadowFollow} from './sun.ts'
import {point,lap as finish,route,local} from '../race/course.ts'
import {plant,unpack} from './generation/buffers.ts'
import {surface,type CourseData} from './generation/course.ts'
import {horizon} from './sky.ts'
import {mill} from './valley/landmarks.ts'
import {wind,type Maps} from './valley/assets.ts'
import {regionArt} from './regionArt.ts'
export {surface}

function landscape(scene:T.Scene,maps:Maps,data:CourseData){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.grit={value:maps.grit}
  const vary='varying vec3 road; varying vec3 local;\n'
  shader.vertexShader=vary+'attribute vec3 stripe;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroad=stripe;local=position;')
  shader.fragmentShader=vary+'uniform sampler2D grit;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   ${raceClay}
   vec3 grass=vColor.rgb*(.92+.18*soil.r+.71*grain);
   float line=min(abs(road.y),abs(road.y-`+finish.toFixed(2)+`));
   vec3 dye=mix(clay,vec3(.92,.78,.54),1.-smoothstep(.06,.18,line));
   diffuseColor.rgb*=mix(grass,dye,margin)*shade;
  `)
 }
 const road=new T.Mesh(unpack(data.road),mat)
 road.name='Race terrain'
 road.receiveShadow=true;scene.add(road)
 const floor=new T.Mesh(new T.PlaneGeometry(1300,1300),new T.MeshLambertMaterial({color:0x779351}))
 floor.rotation.x=-Math.PI/2;floor.position.set(0,-2,-180);scene.add(floor)
}
function flora(scene:T.Scene,maps:Maps,clock:{value:number},data:CourseData){
 const mat=new T.MeshBasicMaterial({map:maps.flora,side:T.DoubleSide,alphaTest:.46})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.clock=clock
  shader.vertexShader='attribute vec3 variant; uniform float clock;varying vec3 tint;\n'+wind+'\n'+
    shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float cell=variant.x;
    vMapUv=(clamp(uv,.014,.986)+vec2(mod(cell,4.),3.-floor(cell/4.)))*.25;
    vec3 root=instanceMatrix[3].xyz;
    float height=length(instanceMatrix[1].xyz);
    float bend=gust(root,clock)*uv.y*uv.y;
    transformed.y*=variant.z>0.?smoothstep(0.,15.,variant.z-length(root-cameraPosition)):1.;
    transformed.x+=bend*(height>3.? .017:.077);
    transformed.z+=bend*.021;
    tint=variant.y*mix(vec3(.62,.68,.7),vec3(1.42,1.27,1.06),uv.y);
   `)
  shader.fragmentShader='varying vec3 tint;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=tint;')
 }
 const groups=data.plants.map(({s,raw,detail})=>{
  const mesh=plant(raw,mat)
  scene.add(mesh)
  return {s,mesh,detail}
 })
 return (s:number,safe:boolean)=>{
  for(const g of groups)g.mesh.visible=Math.min(Math.abs(local(s)-g.s),route?finish-Math.abs(local(s)-g.s):Infinity)<(g.detail?(safe?96:145):365)
 }
}

function furnishings(scene:T.Scene,clock:{value:number},data:CourseData){
 // Triangular swallowtails, stitched in contrasting bands.
 const waving=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 waving.onBeforeCompile=s=>{
  s.uniforms.time=clock
  s.vertexShader='uniform float time;attribute float flutter;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float phase=position.x*1.4+position.z*1.9-time*4.;
    transformed.x+=flutter*.085*sin(phase);
    transformed.z+=flutter*.098*cos(phase*.86);
    transformed.y+=flutter*.029*sin(phase*1.32);
   `)
 }
 scene.add(new T.Mesh(unpack(data.wood),new T.MeshLambertMaterial({vertexColors:true})))
 const limestone=new T.MeshLambertMaterial({vertexColors:true})
 limestone.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 rock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrock=position;')
  s.fragmentShader='varying vec3 rock;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float band=sin(rock.y*2.65+rock.z*.311+.27*sin(.29*rock.x));
   diffuseColor.rgb*=.9+.1*band-.16*pow(max(band,0.),15.);
  `)
 }
 if(data.stone)scene.add(new T.Mesh(unpack(data.stone),limestone))
 const flags=new T.Mesh(unpack(data.flags),waving)
 flags.name='Race cloth';scene.add(flags)
}
import {yieldToBrowser} from '../app/yield.ts'
export async function track(maps:Maps,prepared:Promise<CourseData>){
 const scene=new T.Scene(),clock={value:0}
 scene.fog=new T.FogExp2(0xadc9cf,.0063)
 const sky=horizon(scene,maps)
 const data=await prepared
 landscape(scene,maps,data)
 const plants=flora(scene,maps,clock,data)
 furnishings(scene,clock,data)
 await yieldToBrowser()
 regionArt(scene,surface,clock)
 const at=surface(route===2?1290:42,-18)
 const wheel=mill(scene,maps,at.x,at.z,at.y)
 const sun=new T.DirectionalLight(route===1?0xffbf76:route===2?0xffeed1:0xffdfae,2.59)
 sun.castShadow=true
 sun.shadow.mapSize.setScalar(1024)
 Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:1,far:118})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.027;sun.shadow.bias=-.00026
 scene.add(sun,sun.target,new T.HemisphereLight(route===2?0xbfe8ff:0xfff7f5,0xc4afa0,1.72))
 const follow=shadowFollow(sun,new T.Vector3(-39,51,32))
 function update(p:T.Vector3,s:number,time:number,safe:boolean){
  clock.value=time;wheel.rotation.z=.69+.29*time
  sky.position.copy(p);plants(s,safe)
  const a=point(s+7)
  follow(a.x,a.y,a.z)
 }
 return {scene,update}
}
