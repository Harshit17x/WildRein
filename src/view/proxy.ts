import * as T from 'three'
import {Batch,randomSource,meshData} from './geometry.ts'
import {type RideState} from '../ride/horse.ts'

// Station rings describe a closed cross-section of hide. All dimensions in metres.
type Station=[number,number,number,number,number,number]
function hide(rows:Station[],ear=false){
 const p:number[]=[],c:number[]=[],idx:number[]=[]
 const n=32
 rows.forEach(([x,y,z,w,h,color],j)=>{
  for(let i=0;i<n;i++){
   const a=i/n*2*Math.PI,u=Math.cos(a),v=Math.sin(a)
   if(ear)p.push(x+u*w,y,z+v*h)
   else p.push(x+u*w,y+v*h,z)
   const shade=new T.Color(color).multiplyScalar(.8+.18*v+.04*Math.sin(a*11))
   if(ear && v<-.42)shade.lerp(new T.Color(0xd3895b),.34)
   c.push(shade.r,shade.g,shade.b)
   const k=j*n+i,f=j*n+(i+1)%n
   if(j)idx.push(k-n,k,f,f,f-n,k-n)
  }
 })
 const mesh=meshData(p,c,idx,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:16,specular:0x21150f}))
 mesh.receiveShadow=true
 return mesh
}
type XYZ=[number,number,number]
function cord(b:Batch,points:XYZ[],r:number,color:number,taper=0){
 const tube=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),12,r,5,false)
 if(taper){
  const a=tube.attributes.position
  for(let i=0;i<a.count;i++){
   const n=Math.floor(i/6)/12
   const v=tube.parameters.path.getPointAt(n)
   const k=n*n*taper
   a.setXYZ(i,a.getX(i)*(1-k)+k*v.x,a.getY(i)*(1-k)+k*v.y,a.getZ(i)*(1-k)+k*v.z)
  }
 }
 b.add(tube,color,0,0,0)
}
const brass=0xd79b42, leather=0x49271b,thread=0xdbb477
function hand(side:number){
 const b=new Batch(),grip=new T.Group()
 const dye=0x343f3d,glove=0x603825
 b.beam([side*.22,-.2,.38],[side*.04,-.043,.045],.087,dye,.059)
 b.beam([side*.062,-.065,.085],[side*.028,-.035,.032],.069,glove,.064)
 b.beam([side*.054,-.059,.075],[side*.047,-.053,.062],.071,brass)
 b.add(new T.SphereGeometry(.062,12,8).scale(.85,1.03,1.35),glove,0,0,0)
 for(let i=0;i<4;i++)b.add(new T.SphereGeometry(.021,9,6).scale(1.3,1,1.55),0x713f22,-side*.024,.033-i*.021,-.046)
 b.add(new T.SphereGeometry(.021,9,7).scale(1.1,1,2.1),0x89512f,-side*.035,.043,-.004,.16)
 b.finish(grip,false)
 return grip
}
function rein(root:T.Group,neck:T.Group,grip:T.Group,side:number){
 const line=new T.Mesh(new T.PlaneGeometry(1,1,1,12),new T.MeshStandardMaterial({color:leather,side:T.DoubleSide}))
 line.frustumCulled=false
 root.add(line)
 const attr=line.geometry.attributes.position,v=new T.Vector3()
 return (slack:number)=>{
  v.set(side*.174,1.55,-1.59).applyMatrix4(neck.matrix)
  for(let i=0;i<=12;i++){
   const t=i/12,bend=4*t*(1-t)
   const x=grip.position.x*(1-t)+v.x*t+side*.02*bend
   const y=grip.position.y*(1-t)+v.y*t-bend*slack
   const z=grip.position.z*(1-t)+v.z*t
   attr.setXYZ(2*i,x-.006,y-.012,z)
   attr.setXYZ(2*i+1,x+.006,y+.012,z)
  }
  attr.needsUpdate=true
  line.geometry.computeVertexNormals()
 }
}
export function mount(scene:T.Scene){
 const root=new T.Group(),neck=new T.Group(),mane=new T.Group(),b=new Batch()
 const rand=randomSource(73)
 scene.add(root);root.add(neck);neck.add(mane)
 neck.add(hide([
  [0,1.19,.28,.03,.02,0x562918],[0,1.2,.06,.34,.32,0x7b371a],
  [0,1.27,-.29,.318,.32,0x904421],[0,1.36,-.59,.275,.301,0xa95529],
  [0,1.44,-.83,.236,.268,0x99411d],[0,1.51,-1.06,.19,.24,0x8b3718],
  [0,1.56,-1.2,.152,.225,0x7c3117],[0,1.59,-1.29,.153,.207,0x833518],
  [0,1.577,-1.4,.171,.222,0x9d4521],[0,1.535,-1.54,.154,.211,0x99411d],
  [0,1.464,-1.68,.124,.163,0x71361e],[0,1.395,-1.8,.117,.121,0x402823],
  [0,1.37,-1.85,.008,.008,0x302221]
 ]))
 const sides=[-1,1].map(side=>{
  const ear=new T.Group()
  ear.position.set(side*.093,1.699,-1.367)
  ear.add(hide([
   [0,0,0,.05,.046,0x753115],[0,.065,0,.052,.044,0xa25125],
   [0,.144,-.006,.047,.037,0x743218],[0,.19,-.016,.036,.026,0x492619],
   [0,.22,-.035,.017,.016,0x2e1914],[0,.24,-.043,.001,.001,0x291711]
  ],true))
  neck.add(ear)
  const grip=hand(side)
  root.add(grip)
  cord(b,[[0,1.785,-1.208],[side*.108,1.75,-1.212],[side*.162,1.66,-1.23],[side*.176,1.528,-1.36],[side*.164,1.523,-1.59]],.019,leather)
  cord(b,[[0,1.802,-1.2],[side*.11,1.77,-1.204],[side*.17,1.68,-1.22],[side*.19,1.551,-1.36]],.0023,thread)
  b.add(new T.TorusGeometry(.031,.005,6,14),brass,side*.168,1.684,-1.216,0,side*.77)
  b.add(new T.SphereGeometry(.012,8,6),brass,side*.128,1.744,-1.2)
  return {side,grip,ear,adjust:rein(root,neck,grip,side)}
 })
 b.finish(neck,false)
 // Overlapping locks taper along the crest. The dark base stays solid at all distances.
 const hair=new Batch()
 for(let i=0;i<106;i++){
  const t=rand(),z=-1.34+t*.82,y=1.81-t*.14-.02*t*t
  const side=rand()>.17?1:-1,dx=(.046+rand()*.123)*side
  cord(hair,[[0,y-.04,z],[dx*.11,y+.018+rand()*.065,z+.04],[dx*.71,y+.015,z+.157],
    [dx*1.17,y-.069,z+.27],[dx*(1.15+rand()*.65),y-.17,z+.41+rand()*.125]],
    .005+rand()*.014,[0x201414,0x291916,0x201617,0x39211a,0x47281d][i%5],.99)
 }
 for(let i=0;i<22;i++){
  const k=i/22
  hair.add(new T.SphereGeometry(.019,7,5).scale(.85,.8,1.55),i>16?0x9d271b:0x40261c,
  -.048+Math.sin(i*2.2)*.008,1.873-.076*k,-1.26+k*.365,.24,Math.sin(i*2.2)*.53)
 }
 hair.add(new T.TorusGeometry(.02,.005,6,12),brass,-.048,1.814,-.965,.24)
 hair.finish(mane,false,new T.MeshPhongMaterial({vertexColors:true,shininess:17,specular:0x211716})).receiveShadow=true
 return (h:RideState,time:number,motion:number,low:number)=>{
  root.position.set(h.x,h.y,h.z);root.rotation.y=-h.yaw
  const phase=h.cycle*2*Math.PI, speed=Math.min(1,Math.abs(h.speed)/11)
  const moving=Math.min(1,Math.abs(h.speed)/1.5)
  const pulse=Math.sin(phase+.52*Math.sin(phase))*.74+Math.sin(2*phase+.6)*.26
  const nod=motion*(moving*(h.gait==='trot'?.012*Math.sin(phase*2):(.019+.025*speed)*pulse)+.004*Math.sin(time*2.27))
  const tuck=h.duck*h.duck*(3-2*h.duck)
  const gather=h.gather*.006,landing=h.landing*Math.sin((.36-h.landing)*12)*.14
  neck.rotation.set(nod+motion*(gather-landing-h.vy*.012)-speed*.018-low*.053-.097*tuck,-h.turn*.055,-.015*h.turn)
  neck.position.set(.011*moving*Math.sin(phase)*motion,-.028*speed-low*.09-.13*tuck,-.021*speed-.04*Math.sin(phase)*motion*moving)
  neck.updateMatrix()
  mane.rotation.y=(.013+.01*speed)*Math.sin(time*5+phase)*motion
  for(const {ear,grip,side,adjust} of sides){
   const tug=Math.max(0,h.turn*side)
   const flick=Math.max(0,Math.sin(time*1.28+side*1.6))**19
   ear.rotation.set(-.146-.24*speed+.79*tuck+motion*(flick*.42+.036*Math.sin(phase+side)),
    side*(.35+motion*flick*.87+tug*.27),-side*(.14+motion*flick*.22))
   grip.position.set(side*(.294+tug*.027),1.763+motion*(nod*.57+.008*Math.sin(phase+side))-low*.155-.29*tuck,-.74+tug*.053-.13*tuck)
   adjust(.05-.029*tug+.019*(1-speed))
  }
 }
}
