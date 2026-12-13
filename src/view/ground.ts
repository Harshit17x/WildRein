import * as T from 'three'
import {B,F,ease,halfDeck,terrain,trailX,trailWidth} from '../world/surface.ts'
import {meshData,randomSource} from './geometry.ts'

export function ground(scene:T.Scene){
 const rand=randomSource(190)
 const pos:number[]=[],col:number[]=[],idx:number[]=[]
 const field=new T.Color('#87963c'),sun=new T.Color('#babb50')
 const clay=new T.Color('#c09464'),light=new T.Color('#e2bd85')
 const sides=[-360,-200,-112,-60,-42,-34,-28,-24,-20,-17,-14,-12,-10,-9,-8,-7,-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6,7,8,9,10,12,14,17,20,24,28,34,42,60,112,200,360]
 const stops=[-480,-240,-100,-60,-40,-25,-18]
 for(let i=0;i<425;i++)stops.push(-16+i)
 stops.push(B-halfDeck,B+halfDeck)
 stops.sort((a,b)=>a-b)
 stops.push(440,530,675)
 for(let j=0;j<stops.length;j++){
  const s=stops[j],cx=trailX(s)
  for(let i=0;i<sides.length;i++){
   const side=sides[i],d=Math.abs(side)
   const x=cx+side,y=terrain(x,-s)
   const hill=ease((d-20)/85)
   pos.push(x,y,-s)
   const c=field.clone().lerp(sun,.4+.2*Math.sin(x*.32+s*.06)+rand()*.4)
   const a=side-(s-F)*.04
   const bypass=ease((28-Math.abs(s-F))/15)*ease((2.5-Math.abs(Math.abs(a)-7.7))/1.3)
   const wt=Math.max(ease((trailWidth(s)+.8-d+(rand()-.5)*1.32)/1.48),bypass)
   c.lerp(clay.clone().lerp(light,Math.abs(d-2)<.6?.75:.31+rand()*.36),wt)
   c.multiplyScalar((.85+rand()*.22)*(1-hill*.3))
   if(Math.abs(s-B)<halfDeck)c.lerp(clay,.76)
   col.push(c.r,c.g,c.b)
   const k=j*sides.length+i,n=sides.length
   if(i&&j)idx.push(k-n-1,k-n,k,k-n-1,k,k-1)
  }
 }
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='#f9f9f9';ctx.fillRect(0,0,512,512)
 for(let i=0;i<28000;i++){
  const size=rand()**6*5+.45
  ctx.fillStyle=rand()<.4?'rgba(255,255,255,.5)':'rgba(52,32,13,.15)'
  ctx.fillRect(rand()*512,rand()*512,size,size*rand()*1.7)
 }
 const map=new T.CanvasTexture(canvas)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 const mesh=meshData(pos,col,idx,new T.MeshLambertMaterial({vertexColors:true,map}))
 const uv=[]
 for(let i=0;i<pos.length;i+=3)uv.push(pos[i]/7,pos[i+2]/7)
 mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 mesh.receiveShadow=true
 scene.add(mesh)
 const water=new T.Mesh(new T.PlaneGeometry(470,halfDeck*2,180,12),new T.MeshPhongMaterial({color:0x539795,shininess:42,specular:0xffeed2}))
 water.rotation.x=-Math.PI/2;water.position.set(0,-1.13,-B)
 const w=water.geometry.attributes.position
 for(let i=0;i<w.count;i++)w.setZ(i,rand()*.14)
 water.geometry.computeVertexNormals()
 water.receiveShadow=true
 scene.add(water)
}
export function meadow(scene:T.Scene){
 const rand=randomSource(1703)
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const palette=['#748838','#9ea746','#a8b544','#c4bb55','#64813c'].map(s=>new T.Color(s))
 const white=new T.Color('#fff5c7'),gold=new T.Color('#ffb51b')
 const cells:T.Mesh[]=[]
 for(let section=-1;section<9;section++){
  const p:number[]=[],cs:number[]=[],idx:number[]=[]
  for(let i=0;i<2300;i++){
   const s=(section+rand())*40
   if(Math.abs(s-B)<halfDeck) continue
   const width=trailWidth(s)
   let d=width-.5+rand()**2*19
   if(Math.abs(s-F)<24&&d<10)d+=9
   const x=trailX(s)+(rand()<.5?-d:d),z=-s
   const y=terrain(x,z)-.04
   const scale=(.1+rand()*.32)*ease((d-width+1)/2)
   const c=palette[Math.floor(rand()*palette.length)]
   const flower=rand()<.105
   for(let j=0;j<3;j++){
    const k=p.length/3
    const off=rand()*.32-.16,sz=scale*(.6+rand()*.67)
    const w=(.018+rand()*.05),dx=(rand()-.5)*.31+.04,top=x+off+dx
    p.push(x+off-w,y,z,x+off+w,y,z+.04,top,y+sz,z+.07)
    for(const v of [.64,.66,1.15])cs.push(c.r*v,c.g*v,c.b*v)
    idx.push(k,k+1,k+2)
    if(flower&&j===1){
     const hue=rand()<.75?gold:white
     const r=.04+rand()*.059
     p.push(top-r,y+sz,z+.069,top,y+sz+r,z+.09,top+r,y+sz,z+.06,top,y+sz-r,z+.06)
     for(let a=0;a<4;a++)cs.push(hue.r,hue.g,hue.b)
     idx.push(k+3,k+4,k+5,k+5,k+6,k+3)
    }
   }
  }
  const mesh=meshData(p,cs,idx,mat)
  mesh.receiveShadow=true
  cells.push(mesh);scene.add(mesh)
 }
 return (z:number)=>{
  for(let i=0;i<cells.length;i++)cells[i].visible=Math.abs((i-.5)*40+z)<117
 }
}
