import * as T from 'three'

// Send vertex data and culling bounds only. Scene nodes, GPU handles and
// shader closures stay on the rendering thread.
export function pack(g:T.BufferGeometry){
 g.computeBoundingSphere()
 const attributes=Object.entries(g.attributes).map(([name,a])=>({name,size:a.itemSize,array:a.array}))
 const {center,radius}=g.boundingSphere!
 return {attributes,index:g.index?.array,center:center.toArray(),radius}
}
export type Geometry=ReturnType<typeof pack>
export function unpack(raw:Geometry){
 const g=new T.BufferGeometry()
 for(const a of raw.attributes)g.setAttribute(a.name,new T.BufferAttribute(a.array,a.size))
 if(raw.index)g.setIndex(new T.BufferAttribute(raw.index,1))
 g.boundingSphere=new T.Sphere(new T.Vector3().fromArray(raw.center),raw.radius)
 return g
}

// Same base plane and sphere union as InstancedMesh.computeBoundingSphere.
export function cards(matrices:Float32Array,variation:Float32Array,padding=0){
 const bounds=new T.Sphere(),one=new T.Sphere(),m=new T.Matrix4()
 const plane=new T.Sphere(new T.Vector3(0,.5,0),Math.sqrt(.5))
 for(let i=0;i<matrices.length;i+=16){
  m.fromArray(matrices,i)
  bounds.union(one.copy(plane).applyMatrix4(m))
 }
 return {matrices,variation,center:bounds.center.toArray(),radius:bounds.radius+padding}
}
export type Cards=ReturnType<typeof cards>
export function plant(data:Cards,material:T.Material){
 const g=new T.PlaneGeometry(1,1).translate(0,.5,0)
 g.setAttribute('variant',new T.InstancedBufferAttribute(data.variation,3))
 const mesh=new T.InstancedMesh(g,material,0)
 mesh.instanceMatrix=new T.InstancedBufferAttribute(data.matrices,16)
 mesh.count=mesh.instanceMatrix.count
 mesh.boundingSphere=new T.Sphere(new T.Vector3().fromArray(data.center),data.radius)
 return mesh
}

export function transfers(value:unknown,found=new Set<ArrayBuffer>()){
 if(ArrayBuffer.isView(value)){
  if(value.buffer instanceof ArrayBuffer)found.add(value.buffer)
 }else if(value&&typeof value==='object'){
  for(const child of Object.values(value))transfers(child,found)
 }
 return found
}
