import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export function randomSource(seed:number){
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
export function paint(g:T.BufferGeometry,color:T.ColorRepresentation){
 const c=new T.Color(color),data=new Float32Array(g.attributes.position.count*3)
 for(let i=0;i<data.length;i+=3)c.toArray(data,i)
 g.setAttribute('color',new T.BufferAttribute(data,3))
 return g
}
// Reuse the flat topology for the thousands of fence rails, timber joints and limbs.
// Bake only position, normal and colour. Cloth still takes the general attribute path.
const cube=new T.BoxGeometry()
const post=new T.CylinderGeometry(1,1,1,7)
const axis=new T.Vector3(0,1,0)
type Solid={
 shape:T.BufferGeometry,rotation:T.Matrix4,x:number,y:number,z:number,
 w:number,h:number,d:number,col:T.ColorRepresentation
}
// Only immutable topology is shared. Bake the transforms directly into the
// final buffers, avoiding a geometry, attributes and merge copies per post.
const stone=new T.BufferGeometry().copy(new T.DodecahedronGeometry(1))
const tint=new T.Color()
function solid({shape,rotation,x,y,z,w,h,d,col}:Solid,pos:Float32Array,nor:Float32Array,rgb:Float32Array,start:number){
 const m=rotation.elements,p=shape.attributes.position.array,n=shape.attributes.normal.array
 const beam=shape===post,slope=beam&&h?(w-d)/h:0,inv=1/Math.hypot(1,slope)
 tint.set(col)
 for(let i=0,j=start;i<p.length;i+=3,j+=3){
  const width=beam&&p[i+1]>0?d:w
  const a=p[i]*width,b=p[i+1]*h,c=p[i+2]*(beam?width:d)
  pos[j]=x+m[0]*a+m[4]*b+m[8]*c
  pos[j+1]=y+m[1]*a+m[5]*b+m[9]*c
  pos[j+2]=z+m[2]*a+m[6]*b+m[10]*c
  const side=beam&&!n[i+1],k=side?inv:1
  const u=n[i]*k,v=side?slope*k:n[i+1],t=n[i+2]*k
  nor[j]=m[0]*u+m[4]*v+m[8]*t
  nor[j+1]=m[1]*u+m[5]*v+m[9]*t
  nor[j+2]=m[2]*u+m[6]*v+m[10]*t
  rgb[j]=tint.r;rgb[j+1]=tint.g;rgb[j+2]=tint.b
 }
}
export class Batch{
 private items:(T.BufferGeometry|Solid)[]=[]
 add(g:T.BufferGeometry,col:T.ColorRepresentation,x:number,y:number,z:number,rx=0,ry=0,rz=0){
  const geom=g.index?g.toNonIndexed():g
  geom.deleteAttribute('uv')
  if(!geom.hasAttribute('color'))paint(geom,col)
  geom.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')))
  this.items.push(geom.translate(x,y,z))
 }
 rock(w:number,h:number,d:number,col:T.ColorRepresentation,x:number,y:number,z:number,rx=0,ry=0,rz=0){
  // Match the old Float32 scale, rotation and translation passes while
  // writing each vertex only once. One flat face normal per triangle.
  const rotation=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
  const scaleN=new T.Matrix3().getNormalMatrix(new T.Matrix4().makeScale(w,h,d))
  const rotateN=new T.Matrix3().getNormalMatrix(rotation)
  const a=stone.attributes,m=rotation.elements,v=new T.Vector3()
  const pos=new Float32Array(a.position.count*3),nor=new Float32Array(pos.length)
  const round=Math.fround
  for(let i=0;i<a.position.count;i++){
   const j=i*3,u=round(a.position.getX(i)*w),b=round(a.position.getY(i)*h),c=round(a.position.getZ(i)*d)
   pos[j]=x+round(m[0]*u+m[4]*b+m[8]*c)
   pos[j+1]=y+round(m[1]*u+m[5]*b+m[9]*c)
   pos[j+2]=z+round(m[2]*u+m[6]*b+m[10]*c)
   if(i%3===0){
    v.fromBufferAttribute(a.normal,i).applyNormalMatrix(scaleN)
    v.set(round(v.x),round(v.y),round(v.z)).applyNormalMatrix(rotateN)
    v.set(round(v.x),round(v.y),round(v.z)).normalize()
   }
   v.toArray(nor,j)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('normal',new T.BufferAttribute(nor,3))
  this.items.push(paint(g,col))
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,col:T.ColorRepresentation,rx=0,ry=0,rz=0){
  const rotation=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
  this.items.push({shape:cube,rotation,x,y,z,w,h,d,col})
 }
 beam(a:number[],b:number[],r:number,col:T.ColorRepresentation,end=r){
  const u=new T.Vector3(...a),v=new T.Vector3(...b),mid=u.clone().lerp(v,.5)
  const length=u.distanceTo(v)
  const rotation=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(axis,v.sub(u).normalize()))
  this.items.push({shape:post,rotation,x:mid.x,y:mid.y,z:mid.z,w:r,h:length,d:end,col})
 }
 append(parts:Batch,turn:number){
  this.items.push(parts.bake().rotateZ(turn))
 }
 bake(){
  const items=this.items
  this.items=[]
  // Cloth has extra shader attributes, including pinned vertices.
  if(items.every((p):p is T.BufferGeometry=>p instanceof T.BufferGeometry))return mergeGeometries(items)
  let length=0,count=0
  for(const p of items){
   const g=p instanceof T.BufferGeometry?p:p.shape
   length+=g.attributes.position.count*3
   count+=g.index?.count??g.attributes.position.count
  }
  const ix=length/3>=65535?new Uint32Array(count):new Uint16Array(count)
  const pos=new Float32Array(length),nor=new Float32Array(length),rgb=new Float32Array(length)
  let j=0,next=0
  for(const p of items){
   const g=p instanceof T.BufferGeometry?p:p.shape
   const indices=g.index?.array,base=j/3
   if(indices)for(let k=0;k<indices.length;k++)ix[next++]=base+indices[k]
   else for(let k=0;k<g.attributes.position.count;k++)ix[next++]=base+k
   if(p instanceof T.BufferGeometry){
    const a=p.attributes
    pos.set(a.position.array,j);nor.set(a.normal.array,j);rgb.set(a.color.array,j)
    j+=a.position.count*3
   }else{
    solid(p,pos,nor,rgb,j)
    j+=p.shape.attributes.position.count*3
   }
  }
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(ix,1))
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('normal',new T.BufferAttribute(nor,3))
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  return g
 }
 finish(parent:T.Object3D,shadows=true,material:T.Material=new T.MeshLambertMaterial({vertexColors:true})){
  const mesh=new T.Mesh(this.bake(),material)
  mesh.castShadow=mesh.receiveShadow=shadows
  parent.add(mesh)
  return mesh
 }
}
export function meshData(pos:number[],colors:number[],indices:number[],mat:T.Material){
 return new T.Mesh(meshGeometry(pos,colors,indices),mat)
}
export function meshGeometry(pos:number[],colors:number[],indices:number[]){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}
