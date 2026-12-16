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
const cube=new T.BoxGeometry().toNonIndexed()
const post=new T.CylinderGeometry(1,1,1,7).toNonIndexed()
const axis=new T.Vector3(0,1,0)
function solid(shape:T.BufferGeometry,rotation:T.Matrix4,x:number,y:number,z:number,w:number,h:number,d:number,col:T.ColorRepresentation){
 const g=new T.BufferGeometry(),m=rotation.elements
 const p=shape.attributes.position.array,n=shape.attributes.normal.array
 const pos=new Float32Array(p.length),nor=new Float32Array(p.length)
 const beam=shape===post,slope=beam&&h?(w-d)/h:0,inv=1/Math.hypot(1,slope)
 for(let i=0;i<p.length;i+=3){
  const width=beam&&p[i+1]>0?d:w
  const a=p[i]*width,b=p[i+1]*h,c=p[i+2]*(beam?width:d)
  pos[i]=x+m[0]*a+m[4]*b+m[8]*c
  pos[i+1]=y+m[1]*a+m[5]*b+m[9]*c
  pos[i+2]=z+m[2]*a+m[6]*b+m[10]*c
  const side=beam&&!n[i+1],k=side?inv:1
  const u=n[i]*k,v=side?slope*k:n[i+1],t=n[i+2]*k
  nor[i]=m[0]*u+m[4]*v+m[8]*t
  nor[i+1]=m[1]*u+m[5]*v+m[9]*t
  nor[i+2]=m[2]*u+m[6]*v+m[10]*t
 }
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('normal',new T.BufferAttribute(nor,3))
 return paint(g,col)
}
export class Batch{
 private items:T.BufferGeometry[]=[]
 add(g:T.BufferGeometry,col:T.ColorRepresentation,x:number,y:number,z:number,rx=0,ry=0,rz=0){
  const geom=g.index?g.toNonIndexed():g
  geom.deleteAttribute('uv')
  if(!geom.hasAttribute('color'))paint(geom,col)
  geom.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')))
  this.items.push(geom.translate(x,y,z))
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,col:T.ColorRepresentation,rx=0,ry=0,rz=0){
  const rotation=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
  this.items.push(solid(cube,rotation,x,y,z,w,h,d,col))
 }
 beam(a:number[],b:number[],r:number,col:T.ColorRepresentation,end=r){
  const u=new T.Vector3(...a),v=new T.Vector3(...b),mid=u.clone().lerp(v,.5)
  const length=u.distanceTo(v)
  const rotation=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(axis,v.sub(u).normalize()))
  this.items.push(solid(post,rotation,mid.x,mid.y,mid.z,r,length,end,col))
 }
 append(parts:Batch,turn:number){
  for(const g of parts.items)this.items.push(g.rotateZ(turn))
  parts.items=[]
 }
 finish(parent:T.Object3D,shadows=true,material:T.Material=new T.MeshLambertMaterial({vertexColors:true})){
  const mesh=new T.Mesh(mergeGeometries(this.items),material)
  mesh.castShadow=mesh.receiveShadow=shadows
  parent.add(mesh)
  this.items=[]
  return mesh
 }
}
export function meshData(pos:number[],colors:number[],indices:number[],mat:T.Material){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return new T.Mesh(g,mat)
}
