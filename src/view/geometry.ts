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
  this.add(new T.BoxGeometry(w,h,d),col,x,y,z,rx,ry,rz)
 }
 beam(a:number[],b:number[],r:number,col:T.ColorRepresentation,end=r){
  const u=new T.Vector3(...a),v=new T.Vector3(...b),mid=u.clone().lerp(v,.5)
  const g=new T.CylinderGeometry(end,r,u.distanceTo(v),7)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize()))
  this.add(g,col,mid.x,mid.y,mid.z)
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
