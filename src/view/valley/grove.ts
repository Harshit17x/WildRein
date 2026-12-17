import * as T from 'three'
import {chunk,cellIds} from '../../world/land.ts'
import {cluster,type ValleyData} from '../generation/valley.ts'
import {plant,unpack,type Cards} from '../generation/buffers.ts'
import {Regions} from '../../world/regions.ts'
import {shadeUV} from '../ground.ts'
import {wind,loadCell,type Maps} from './assets.ts'

export function grove(scene:T.Scene,maps:Maps,time:{value:number},data:ValleyData){
 const mat=new T.MeshBasicMaterial({map:maps.flora,side:T.DoubleSide,alphaTest:.42})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.clock=time;shader.uniforms.shadeTex={value:maps.ao}
  shader.vertexShader='attribute vec3 variant;uniform float clock; uniform sampler2D shadeTex; varying vec3 tint;\n'+wind+shadeUV+
    shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float cell=variant.x;
    vMapUv=(clamp(uv,.014,.986)+vec2(mod(cell,4.),3.-floor(cell/4.)))*.25;
    vec3 root=instanceMatrix[3].xyz;
    float ambient=texture2D(shadeTex,shadowUv(root)).r;
    float height=length(instanceMatrix[1].xyz);
    float bend=gust(root,clock)*uv.y*uv.y;
    float dist=length(root-cameraPosition);
    float h=height*min(1.,variant.z>0.?smoothstep(0.,16.,variant.z-dist):1.);
    transformed.y*=h/height;
    transformed.x+=bend*(cell<2.? .035:height>3.? .013:.089);
    transformed.z+=bend*.021;
    vec3 shade=mix(vec3(.45,.57,.69),vec3(1.),ambient);
    float leaf=step(cell,1.5);
    float tip=uv.y*uv.y;
    tint=variant.y*mix(shade,vec3(1.),clamp(leaf+height*.085,0.,1.));
    tint*=mix(vec3(.77,.86,.72),vec3(1.37,1.23,1.02),uv.y);
    tint*=mix(1.,.73+tip*.9-uv.x*.17,leaf);
   `)
  shader.fragmentShader='varying vec3 tint;\n'+shader.fragmentShader.replace('#include <map_fragment>',
    '#include <map_fragment>\ndiffuseColor.rgb*=tint;')
 }
 const add=(raw:Cards)=>{
  const mesh=plant(raw,mat)
  scene.add(mesh)
  return mesh
 }
 data.forestGroups.forEach(add)
 const verges=data.verges.map(add),detail=data.detail.map(add)
 data.canopies.forEach(add)
 const budget=new Regions(loadCell,(id,rows)=>{
  const mesh=add(cluster(rows,54))
  mesh.name='Meadow '+id
  return ()=>{scene.remove(mesh);mesh.dispose();mesh.geometry.dispose()}
 })
 const wood=new T.Mesh(unpack(data.trunk),new T.MeshLambertMaterial({vertexColors:true}))
 scene.add(wood)
 const barkMat=wood.material as T.MeshLambertMaterial
 barkMat.onBeforeCompile=shader=>{
  shader.uniforms.fibre={value:maps.grit}
  shader.vertexShader='varying vec3 trunk;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrunk=position;')
  shader.fragmentShader='varying vec3 trunk;uniform sampler2D fibre;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float b=texture2D(fibre,vec2((trunk.x+trunk.z)*.78+cos(trunk.y*2.5)*.01,trunk.y*.048)).r;
    float splits=texture2D(fibre,vec2(trunk.x*.23-trunk.z*.14,trunk.y*.012)).r;
    diffuseColor.rgb*=max(.18,1.57*b+splits-.79);`)
 }
 return {budget,update(s:number,safe:boolean,high:boolean){
  for(let i=0;i<detail.length;i++){
   const d=Math.abs((cellIds[i]+.5)*chunk-s)
   detail[i].visible=d<(safe?84:122)
   verges[i].visible=d<136+chunk/2
  }
  budget.seek(s,safe?0:high?88:62)
 }}
}
