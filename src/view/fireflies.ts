import * as T from 'three'

// Sparse ambient golden-teal spark wisps hinting at nearby undiscovered secrets.
export function fireflyDrift(parent:T.Scene,count=28){
 const geo=new T.BufferGeometry()
 const pos=new Float32Array(count*3)
 const seed=new Float32Array(count)
 for(let i=0;i<count;i++){
  seed[i]=i*.731
  pos[i*3]=0;pos[i*3+1]=-50;pos[i*3+2]=0
 }
 geo.setAttribute('position',new T.BufferAttribute(pos,3))
 const mat=new T.PointsMaterial({color:0xffe49c,size:.28,transparent:true,opacity:.72,depthWrite:false,blending:T.AdditiveBlending})
 const points=new T.Points(geo,mat)
 points.frustumCulled=false
 points.visible=false
 parent.add(points)
 const attr=geo.getAttribute('position') as T.BufferAttribute
 return {
  update(time:number,target?:{x:number,y:number,z:number},bright=false){
   if(!target){points.visible=false;return}
   points.visible=true
   mat.opacity=bright?.92:.58
   mat.size=bright?.36:.26
   for(let i=0;i<count;i++){
    const a=time*.45+seed[i]*6.28
    const r=1.4+2.6*((i%7)/6)
    const rise=((time*.55+seed[i])%1)*2.4
    attr.setXYZ(i,target.x+Math.cos(a)*r,target.y+.35+rise+Math.sin(a*1.7)*.22,target.z+Math.sin(a)*r)
   }
   attr.needsUpdate=true
  },
  dispose(){parent.remove(points);geo.dispose();mat.dispose()}
 }
}
