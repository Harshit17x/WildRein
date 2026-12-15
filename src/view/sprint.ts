import * as T from 'three'
import {point,lap as finish,route,local,station,gates,obstacles,anchors} from '../race/course.ts'
import {Batch,randomSource,meshData} from './geometry.ts'
import {horizon} from './sky.ts'
import {mill} from './valley/landmarks.ts'
import {wind,type Maps} from './valley/assets.ts'
import {regionArt} from './regionArt.ts'
import {ease} from '../world/surface.ts'

const ivory=0xffedbf,gold=0xf4ae35,timber=0x643b24,slate=0x46414a
function surface(s:number,d=0){
 const p=point(s,d),u=Math.abs(d)
 const chalk=ease((s-470)/70)*ease((735-s)/50)
 p.y+=ease((u-8)/21)*(3.6+3*Math.sin(.039*s+d*.136)+2.8*Math.sin(.073*d+.018*s)+chalk*6)+
  ease((u-24)/62)*(13+9*Math.sin(s*.026)+9*Math.cos(s*.01+.032*d))
 return p
}
function landscape(scene:T.Scene,maps:Maps){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.grit={value:maps.grit}
  const vary='varying vec3 road; varying vec3 local;\n'
  shader.vertexShader=vary+'attribute vec3 stripe;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroad=stripe;local=position;')
  shader.fragmentShader=vary+'uniform sampler2D grit;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   vec3 soil=texture2D(grit,local.xz*.155).rgb;
   float grain=texture2D(grit,local.xz*.028).g-.65;
   float d=abs(road.x+.153*sin(.34*road.y)+.11*grain);
   float margin=1.-smoothstep(-.52,.66,d-road.z+grain*1.72+soil.r-.68);
   float lane=1.-smoothstep(.18,.59,abs(mod(d+.15,3.)-1.5));
   vec3 clay=mix(vec3(.45,.22,.117),vec3(.81,.52,.292),.4+.47*lane+grain*.63);
   float wheel=pow(max(0.,cos(road.x*15.+sin(road.y*.81))),13.);
   clay*=.47+soil*.82-.034*wheel;
   float soilPatch=texture2D(grit,local.xz*.064).g;
   float shade=1.-.28*smoothstep(.52,.85,soilPatch)*smoothstep(2.,6.,d);
   shade*=1.-.24*smoothstep(5.4,8.,d)*(1.-smoothstep(8.,13.,d));
   shade*=1.-.16*smoothstep(.3,.9,sin(road.y*.56+road.x*.43))*smoothstep(3.,6.,d);
   vec3 grass=vColor.rgb*(.92+.18*soil.r+.71*grain);
   float line=min(abs(road.y),abs(road.y-`+finish.toFixed(2)+`));
   vec3 dye=mix(clay,vec3(.92,.78,.54),1.-smoothstep(.06,.18,line));
   diffuseColor.rgb*=mix(grass,dye,margin)*shade;
  `)
 }
 const pos:number[]=[],c:number[]=[],uv:number[]=[],idx:number[]=[]
 const steps=[-122,-87,-61,-43,-32,-24,-18,-14,-10,-8,-6,-3,0,3,6,8,10,14,18,24,32,43,61,87,122],n=steps.length
 const count=Math.ceil(finish/1.5)
 for(let row=route?0:-64;row<=count+(route?0:68);row++){
  const s=row*finish/count
  const line=station(s)
  for(let j=0;j<n;j++){
   let d=steps[j]
   // Tighten the inside skirts where the downs turn sharply.
   if(!route&&d< -24)d=-24+(d+24)*(1-.95*ease(1-Math.abs(s-1095)/107))
   const p=surface(s,d),i=pos.length/3
   // Roll the skirts down into the base at all four edges, including the back
   // of the grid. Don't extend the orchard hill over the first straight.
   const rise=route?0:ease(Math.max((-s-23)/40,(s-finish-34)/39))
   p.y+=rise*(11+Math.sin(d*.077)*3)
   const edge=Math.max(ease((Math.abs(steps[j])-82)/38),route?0:ease((-s-68)/28),route?0:ease((s-finish-80)/21))
   p.y+=( -3-p.y)*edge
   pos.push(p.x,p.y,p.z);uv.push(d,s,line.w-10*rise)
   const wheat=route===1?s<480:!route&&s<292&&d>8
   const hue=new T.Color(wheat?0xbc9141:route===2?0x235946:0x56863f).lerp(new T.Color(wheat?0xffdc67:route===2?0x77ac75:0xc8c553),.4+.26*Math.cos(.25*d+.13*s)+.19*Math.sin(p.z*.07))
   hue.lerp(new T.Color(0x537567),ease((Math.abs(d)-35)/57)*.71)
   c.push(hue.r,hue.g,hue.b)
   if(i>=n&&j)idx.push(i-n-1,i-1,i,i-n-1,i,i-n)
  }
 }
 const road=meshData(pos,c,idx,mat)
 road.geometry.setAttribute('stripe',new T.Float32BufferAttribute(uv,3))
 road.receiveShadow=true;scene.add(road)
 const floor=new T.Mesh(new T.PlaneGeometry(1300,1300),new T.MeshLambertMaterial({color:0x779351}))
 floor.rotation.x=-Math.PI/2;floor.position.set(0,-2,-180);scene.add(floor)
}
function flora(scene:T.Scene,maps:Maps,clock:{value:number}){
 const rand=randomSource(28452)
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
 const holder=new T.Object3D(),groups:{s:number;mesh:T.InstancedMesh;detail:boolean}[]=[]
 for(let start=route?0:-32;start<finish+(route?0:40);start+=96)for(const detail of [false,true]){
  const rows:number[][]=[]
  for(let j=0;j<(detail?1320:146);j++){
   const s=start+rand()*96,sign=rand()>.5?1:-1
   const offset=detail?rand()**2*10:rand()**1.29*59
   const d=sign*(station(s).w+(detail?.18:5)+offset)
   if(route&&s>finish||!route&&d< -19&&Math.abs(s-1095)<87)continue
   const p=surface(s,d)
   if(!detail&&s<67&&d<0&&Math.abs(d)<24)continue
   const h=detail?.23+rand()*.54:3.3+rand()*7
   const cell=detail?(offset<2&&Math.sin(s*.24)>.5?(s<240?9:7):rand()<.3?6:rand()<.5?4:5):
    s>1110?2:s>432&&s<707?13:s<225&&d>0?13:rand()<.41?12:rand()<.38?13:2
   if(!detail&&((s<235&&d>0&&j%5)||(Math.sin(.041*s+d*.051)<-.13&&offset<25)))continue
   const w=detail?h*1.52:cell===13?h*.34:h*1.18
   const angle=rand()*3
   for(let i=0;i<2;i++)rows.push([p.x,p.y-(detail?.065:offset>16?1.27:.63),p.z,w,h,cell,angle+i*1.57,.76+rand()*.36])
  }
  if(!rows.length)continue
  const g=new T.PlaneGeometry(1,1).translate(0,.5,0),mesh=new T.InstancedMesh(g,mat,rows.length)
  const data=new Float32Array(rows.length*3)
  rows.forEach(([x,y,z,w,h,c,a,l],i)=>{
   holder.position.set(x,y,z);holder.rotation.y=a;holder.scale.set(w,h,1)
   holder.updateMatrix();mesh.setMatrixAt(i,holder.matrix)
   data.set([c,l,detail?86:0],i*3)
  })
  g.setAttribute('variant',new T.InstancedBufferAttribute(data,3))
  mesh.computeBoundingSphere();scene.add(mesh);groups.push({s:start+48,mesh,detail})
 }
 return (s:number,safe:boolean)=>{
  for(const g of groups)g.mesh.visible=Math.min(Math.abs(local(s)-g.s),route?finish-Math.abs(local(s)-g.s):Infinity)<(g.detail?(safe?96:145):365)
 }
}

function furnishings(scene:T.Scene,clock:{value:number}){
 const scarlet=[0xb4251a,0x87421b,0x146473][route]
 const rand=randomSource(9742),wood=new Batch(),flags=new Batch(),stone=new Batch()
 const post=(s:number,d:number,h:number,wide=.135)=>{
  const p=surface(s,d)
  wood.box(p.x,p.y+h*.46,p.z,wide,h*1.1,wide,timber,0,-p.yaw)
  wood.box(p.x,p.y+h,p.z,wide*1.25,.081,wide*1.25,gold,0,-p.yaw)
  return p
 }
 const bar=(s:number,d:number,y:number,w:number,h:number,z:number,c:number,b=wood)=>{
  const p=surface(s,d);b.box(p.x,p.y+y,p.z,w,h,z,c,0,-p.yaw)
 }
 for(const g of gates){
  if(route&&g.s>=finish-.01)continue
  const end=g.s===0||g.s===finish
  for(const k of [-1,1]){
   const d=(g.w+1.96)*k,h=end?6.4:g.major?5:3.25
   post(g.s,d,h,end?.32:.16)
   const start=surface(g.s,d)
   for(let j=0;j<4;j++){
    const strip=new T.BufferGeometry()
    const pts=[]
    for(const [a,b] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){
     const edge=(j+b)*.25,u=a*(1.93-.58*Math.sin(Math.PI*edge))
     pts.push(-k*u,-edge*.922,.13*Math.sin(u*1.9))
    }
    strip.setAttribute('position',new T.Float32BufferAttribute(pts,3));strip.computeVertexNormals()
    flags.add(strip,j===1?gold:scarlet,start.x,start.y+h-.103,start.z,0,-start.yaw)
   }
   if(g.major){
    bar(g.s,d,1.53,.36,1.35,.32,scarlet)
    for(const y of [1.14,1.91])bar(g.s,d,y,.39,.12,.34,ivory)
   }
  }
  if(end){
   bar(g.s,0,5.18,2*g.w+4,.18,.24,timber)
   for(let j=0;j<52;j++)for(let r=0;r<2;r++)bar(g.s,(j-25.5)*.337,4.92-r*.34,.34,.344,.087,(j+r)%2?ivory:scarlet)
  }
 }
 for(const o of obstacles){
  if(o.s>finish)continue
  const w=station(o.s).w-1.15,wet=route===2&&o.s===577
  for(const k of [-1,1]){
   post(o.s,wet&&k<0?-3.4:k*w,o.duck?3.66:1.26)
   if(!o.duck)bar(o.s,wet&&k<0?-3.4:k*w,1.04,.58,.32,.14,scarlet)
  }
  if(o.duck){
   bar(o.s,0,3.26,2*w+.26,.11,.14,timber)
   for(let i=-8;i<=8;i++){
    const c=[0xf4d59a,0xe5a76b,0xba432a,0xfff2d5][(i+8)%4]
    const d=w*i/8.6
    bar(o.s,d,2.692,w/8.46,1.136,.043,c,flags)
    bar(o.s,d,2.26,w/8.45,.079,.047,scarlet,flags)
   }
  }else{
   const span=wet?w+3.4:2*w
   for(let j=0;j<15;j++)bar(o.s,w-(j+.5)*span/15,.51,span/15+.012,.22,.21,j%2?ivory:scarlet)
   bar(o.s,w-span*.5,.208,span,.137,.16,timber)
   if(o.s===493)for(let j=-12;j<=12;j++)bar(o.s+.17,j*w/13,.23,.46,.42,.37,0x65783a)
  }
 }
 for(let s=route?0:-18;s<finish+(route?-4:40);s+=4.6){
  for(const k of [-1,1]){
   if((s>60&&s<1120&&Math.cos(s*.054+k)<-.29))continue
   const d=(station(s).w+2.65)*k
   const p=post(s,d,1.25,.126)
   const q=surface(s+4.6,(station(s+4.6).w+2.65)*k)
   for(const h of [.54,1.04])wood.beam([p.x,p.y+h,p.z],[q.x,q.y+h,q.z],.053,timber)
  }
 }
 if(route!==2)for(let i=0;i<76;i++){
  const s=rand()*216,d=11+rand()*23,p=surface(s,d)
  const straw=[0xeabd63,0xdb9d46,0xf3c772][i%3]
  wood.add(new T.CylinderGeometry(.87,.9,1.49,10),straw,p.x,p.y+.71,p.z,1.57,-p.yaw)
  for(const t of [-1,1])wood.add(new T.CylinderGeometry(.901,.905,.065,12),0xaa6a2c,p.x+t*.48*Math.sin(p.yaw),p.y+.71,p.z-t*.48*Math.cos(p.yaw),1.57,-p.yaw)
 }
 if(route!==2)for(let i=0;i<168;i++){
  const s=492+rand()*198,k=i%2?1:-1,d=k*(10.5+rand()*9),p=surface(s,d)
  const h=(2+rand()*9)*ease(1-Math.abs(s-591)/112)
  stone.add(new T.DodecahedronGeometry(1).scale(2.1,h+1.7,2.3),[0xc3b493,0xe2d2ad,0xaa9b7a][i%3],p.x,p.y+.37,p.z,.16,rand()*3,.14*k)
 }
 // Old abbey nave, a pair of ruined lancets and a square bell tower.
 if(!route){
 const abbey=anchors[4].s
 for(let j=0;j<7;j++){
  const s=abbey-27+j*6,d=-12
  bar(s,d,4,1.91,10.5,1.6,0xaa936c,stone)
  bar(s,d,8.47,2.35,.7,2.08,0xe2c891,stone)
  for(let k=0;k<7;k++){
   const a=(k+.5)*Math.PI/7
   bar(s+3+2.42*Math.cos(a),d,7.7+2.41*Math.sin(a),1.93,1.42,1.37,k%2?0xc6ac82:0xe3cdad,stone)
  }
 }
 for(const k of [-1,1]){
  const s=abbey+24*k
  bar(s,-17,9,7,21,7,0xc3ac85,stone)
  for(const h of [4,14,19.2])bar(s,-17,h,7.5,.52,7.54,0xe6d4a9,stone)
  for(let j=-1;j<=1;j++){
   bar(s+j*2,-13.46,16.6,.13,3.4,.8,slate,stone)
   bar(s-3.53,-17+j*1.64,16.6,.82,3.6,.2,slate,stone)
  }
  const p=surface(s,-17);stone.add(new T.ConeGeometry(5.5,9.7,4),slate,p.x,p.y+24,p.z,0,-p.yaw+.79)
 }
 }
 // Triangular swallowtails, stitched in contrasting bands.
 const waving=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 waving.onBeforeCompile=s=>{
  s.uniforms.time=clock
  s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=.075*sin(position.x*2.+position.z*1.4-time*4.);transformed.y+=.03*sin(position.z*3.+time*4.);')
 }
 wood.finish(scene,false)
 const limestone=new T.MeshLambertMaterial({vertexColors:true})
 limestone.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 rock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrock=position;')
  s.fragmentShader='varying vec3 rock;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float band=sin(rock.y*2.65+rock.z*.311+.27*sin(.29*rock.x));
   diffuseColor.rgb*=.9+.1*band-.16*pow(max(band,0.),15.);
  `)
 }
 if(route!==2)stone.finish(scene,false,limestone)
 flags.finish(scene,false,waving)
}
export function track(maps:Maps){
 const scene=new T.Scene(),clock={value:0}
 scene.fog=new T.FogExp2(0xadc9cf,.0063)
 const sky=horizon(scene,maps)
 landscape(scene,maps)
 const plants=flora(scene,maps,clock)
 furnishings(scene,clock)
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
 function update(p:T.Vector3,s:number,time:number,safe:boolean){
  clock.value=time;wheel.rotation.z=.69+.29*time
  sky.position.copy(p);plants(s,safe)
  const a=point(s+7)
  sun.target.position.set(Math.round(a.x*4)*.25,Math.round(a.y),Math.round(a.z*4)*.25)
  sun.position.copy(sun.target.position);sun.position.x-=39;sun.position.y+=51;sun.position.z+=32
 }
 return {scene,update}
}
