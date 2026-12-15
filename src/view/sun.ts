import * as T from 'three'

// Move the orthographic shadow volume by whole texels in its own basis.
// Keep the sun direction fixed so that stationary scenery stays on the same samples.
export function shadowFollow(sun:T.DirectionalLight,offset:T.Vector3){
 const back=offset.clone().normalize()
 const right=new T.Vector3().crossVectors(sun.up,back).normalize()
 const up=new T.Vector3().crossVectors(back,right)
 const {camera,mapSize}=sun.shadow
 return (x:number,y:number,z:number)=>{
  const p=sun.target.position.set(x,y,z)
  const u=p.dot(right),v=p.dot(up)
  const dx=(camera.right-camera.left)/mapSize.x,dy=(camera.top-camera.bottom)/mapSize.y
  p.addScaledVector(right,Math.round(u/dx)*dx-u)
  p.addScaledVector(up,Math.round(v/dy)*dy-v)
  sun.position.copy(p).add(offset)
 }
}
