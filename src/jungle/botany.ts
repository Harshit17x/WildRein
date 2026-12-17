import * as T from 'three'
import {randomSource} from '../view/geometry.ts'

// Each half of the sheet is one curved leaf in local UV space. Painting ribs,
// tears and pinnae here lets the whole jungle use one texture and one shader.
function leafSheet(){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=1024
 const c=canvas.getContext('2d')!,r=randomSource(407)
 const line=(x:number,y:number,u:number,v:number,w:number,col:string)=>{
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 const stem=(x:number)=>line(x,1024,x,16,6,'#98a953')
 // Broad split banana leaves. The two faces catch different amounts of sky.
 for(const s of [-1,1]){
  const grad=c.createLinearGradient(256,0,256+s*230,0)
  grad.addColorStop(0,s===1?'#7eaa52':'#528348')
  grad.addColorStop(.25,s===1?'#548f49':'#336d40')
  grad.addColorStop(.86,s===1?'#337341':'#215538')
  grad.addColorStop(1,'#739949')
  c.beginPath();c.moveTo(256,950)
  c.bezierCurveTo(256+280*s,828,256+300*s,215,256,4)
  c.closePath();c.fillStyle=grad;c.fill()
  c.save();c.clip()
  for(let i=0;i<184;i++){
   const y=100+i*4.8
   line(256,y,256+s*264,y-161,1+r()*3,r()<.54?'#e1ee7638':'#12392945')
  }
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<10;i++){
   const y=300+r()*551
   c.fillStyle='black';c.beginPath();c.moveTo(256+s*270,y-133)
   c.lineTo(256+s*270,y-169);c.lineTo(256+s*(37+r()*125),y-52);c.fill()
  }
  c.restore()
 }
 stem(256);stem(768)
 for(let i=0;i<33;i++){
  const t=(i+.5)/34,y=932-t*898
  for(const s of [-1,1]){
   const reach=s*(47+181*Math.sin(Math.PI*(.14+.86*t))**.75)*(.88+.12*r())
   const v=y-38-58*t
   c.beginPath();c.moveTo(768,y)
   c.bezierCurveTo(768+reach*.29,y-42,768+reach*.76,v-17,768+reach,v)
   c.quadraticCurveTo(768+reach*.61,v+35,768,y+6)
   const g=c.createLinearGradient(768,y,768+reach,v)
   g.addColorStop(0,'#1f633e');g.addColorStop(.54,s<0?'#508934':'#659b46');g.addColorStop(1,'#b2c557')
   c.fillStyle=g;c.fill()
   line(768,y,768+reach*.78,v+5,2,'#c0e18862')
  }
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

export function rosette(fern:boolean){
 const pos:number[]=[],uv:number[]=[],ix:number[]=[],colors:number[]=[],r=randomSource(fern?123:991)
 const n=fern?9:8
 for(let j=0;j<n;j++){
  const a=j*2.4+r()*.29,dx=Math.cos(a),dz=Math.sin(a),k=(j+.5)/n
  const reach=(.42+.88*k)*(fern?1.18:1.41),lift=(1.49-.83*k)*(fern?.84:1.45)
  const width=fern?.34:.41
  const base=pos.length/3,steps=fern?4:5
  const color=new T.Color().setRGB(.76+r()*.63,.81+r()*.39,.59+r()*.54)
  for(let i=0;i<=steps;i++){
   const t=i/steps,u=reach*t*(.47+.53*t),v=t*lift+Math.sin(t*2.65)*.46-t*t*t*.32
   for(const side of [-1,1]){
    const edge=side*width
    pos.push(dx*u-dz*edge,v+side*.088*Math.sin(t*4+a),dz*u+dx*edge)
    uv.push((fern?.75:.25)+side*.249,t)
    const l=.35+1.1*t
    colors.push(l*color.r,l*color.g,l*color.b)
   }
   if(i){
    const q=base+i*2
    ix.push(q-2,q,q+1,q-2,q+1,q-1)
   }
  }
 }
 return geometry(pos,uv,ix,colors)
}
function geometry(pos:number[],uv:number[],ix:number[],colors:number[]){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(ix);g.computeVertexNormals()
 return g
}

// Hanging mats of small leaves, tendrils and moss cover the branch junctions.
export function curtains(){
 const c=document.createElement('canvas');c.width=512;c.height=768
 const ctx=c.getContext('2d')!,r=randomSource(3412)
 for(let i=0;i<38;i++){
  const x=44+r()*424,h=140+568*r(),phase=r()*6,lean=(r()-.5)*52
  const at=(y:number)=>x+Math.sin(y*.019+phase)*9+lean*y/h
  ctx.beginPath();ctx.moveTo(x,0)
  for(let y=0;y<h;y+=7)ctx.lineTo(at(y),y)
  ctx.strokeStyle=i%2?'#675831':'#405027';ctx.lineWidth=r()*3+1;ctx.stroke()
  for(let y=r()*15;y<h;y+=12+r()*19){
   const s=r()<.5?1:-1
   ctx.fillStyle='hsl('+(81+r()*47)+' 45% '+(18+27*r())+'%)'
   ctx.beginPath();ctx.ellipse(at(y)+7*s,y+10,5+5*r(),10+8*r(),-.62*s,0,Math.PI*2);ctx.fill()
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const pos:number[]=[],uv:number[]=[],ix:number[]=[],colors:number[]=[]
 for(let j=0;j<5;j++){
  const a=j*2.4,dx=Math.cos(a),dz=Math.sin(a),h=10+r()*3,reach=3+r()*1.2
  const len=4+r()*3.9
  for(let i=0;i<4;i++)for(const s of [-1,1]){
   const t=i/3,k=reach-.47*Math.sin(t*3.14)
   pos.push(dx*k-dz*s*2.1,h-len*t,dz*k+dx*s*2.1)
   uv.push((s+1)/2,1-t);colors.push(.88,1,.89)
   const q=pos.length/3-1
   if(i&&s===1)ix.push(q-3,q-1,q,q-3,q,q-2)
  }
 }
 return {map,g:geometry(pos,uv,ix,colors)}
}

// Bake a looping projection of overlapping leaf shadows. The larger value
// changes control patches of light, the second sample breaks up their edges.
function canopyMask(){
 const c=document.createElement('canvas');c.width=c.height=512
 const ctx=c.getContext('2d')!,r=randomSource(99487)
 ctx.fillStyle='white';ctx.fillRect(0,0,512,512)
 for(let i=0;i<116;i++){
  const x=r()*512,y=r()*512
  for(let j=0;j<100;j++){
   const u=(x+66*(r()+r()-1)+512)%512,v=(y+66*(r()+r()-1)+512)%512
   ctx.fillStyle='rgba(0,0,0,'+(.15+r()*.44)+')'
   const a=r()*6.28,w=3+r()*8
   for(const dx of u<13?[0,512]:u>499?[0,-512]:[0])
    for(const dy of v<13?[0,512]:v>499?[0,-512]:[0]){
     ctx.beginPath();ctx.ellipse(u+dx,v+dy,w,w*.51,a,0,6.29);ctx.fill()
    }
  }
 }
 const map=new T.CanvasTexture(c)
 map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}

export function sunlight(){
 const wave={value:0},pattern={value:canopyMask()},depth={value:1}
 function shade(material:T.MeshLambertMaterial,mode:'floor'|'fern'|'vine'|'canopy'|'bark'|'grass'){
  const soft=mode==='fern'||mode==='vine'||mode==='canopy'
  const bend=mode==='fern'?'uv.y*uv.y':mode==='vine'?'1.-uv.y':mode==='canopy'?'uv.y':mode==='grass'?'position.y':'0.'
  material.customProgramCacheKey=()=> 'veil-'+mode
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{wave,pattern,depthFactor:depth})
   shader.vertexShader='uniform float wave; varying vec3 rainforest;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    #ifdef USE_INSTANCING
     vec3 center=instanceMatrix[3].xyz;
     float phase=wave*1.61+dot(center.xz,vec2(.41,.25));
     float weight=${bend};
     float sway=.08*sin(phase)+.027*sin(wave*4.4+position.x*2.8+center.z);
     transformed.xz+=vec2(sway,sway*.47)*weight;
     rainforest=(instanceMatrix*vec4(transformed,1.)).xyz;
    #else
     rainforest=transformed;
    #endif`)
   shader.fragmentShader='uniform sampler2D pattern;uniform float wave, depthFactor; varying vec3 rainforest;\n'+shader.fragmentShader
    .replace('#include <opaque_fragment>',`
     vec2 projected=rainforest.xz-rainforest.y*vec2(.419,-.558);
     vec2 flutter=vec2(sin(.76*wave+projected.y*.48),cos(wave*.65+projected.x*.33));
     float gap=texture2D(pattern,projected*.033+flutter*.0035).r;
     float lace=texture2D(pattern,projected*.092+flutter*.006).r;
     float sun=smoothstep(.23,.89,gap*.76+lace*.44)*depthFactor;
     outgoingLight*=mix(vec3(.54,.72,.81),vec3(1.55,1.41,1.),sun);
     ${soft?'outgoingLight+=diffuseColor.rgb*(.20+.54*sun)*vec3(.98,1.,.62);':''}
     ${mode==='floor'?'outgoingLight+=vec3(.149,.102,.043)*sun*sun;':''}
     ${mode==='bark'?'outgoingLight*=.7+.63*texture2D(pattern,rainforest.xz*.32+rainforest.y*.023).r;':''}
     #include <opaque_fragment>`)
  }
  return material
 }
 const leaves=(map:T.Texture)=>new T.MeshLambertMaterial({map,alphaTest:.39,side:T.DoubleSide,vertexColors:true})
 return {shade,leaves:shade(leaves(leafSheet()),'fern'),vine:(map:T.Texture)=>shade(leaves(map),'vine'),
  tick(t:number,underRoof:boolean){wave.value=t;depth.value=underRoof?0:1},
  dispose(){pattern.value.dispose()}}
}
