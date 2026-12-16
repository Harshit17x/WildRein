import * as T from 'three'
import {beats} from '../ride/stride.ts'
import {feet,sampleFoot,type Foot} from '../ride/footfall.ts'
import type {RideState} from '../ride/horse.ts'
import {clamp,world} from '../world/surface.ts'

import {ground} from '../discovery/ford.ts'
import {circuit} from '../race/course.ts'
const tau=Math.PI*2
const smooth=(x:number)=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const axis=new T.Vector3(1,0,0)
const mix=T.MathUtils.lerp
export function joints(model:T.Object3D){
 const map:Record<string,T.Bone>={}
 model.traverse(o=>{if((o as T.Bone).isBone)map[o.name]=o as T.Bone})
 return map
}
function trajectory(){
 return {f:0,y:0,fold:0,load:0,lock:false,wx:0,wz:0}
}
export function animator(model:T.Object3D){
 const b=joints(model)
 const prev=feet.map(trajectory),start=feet.map(trajectory)
 const inv=new T.Quaternion()
 const spine=b.Spine,base=spine.position.clone()
 let lift=0,brace=0
 let previous='',blend=1
 const anchor=new T.Vector3(),ang=new T.Quaternion()
 const legs=feet.map((id:Foot)=>{
  const fore=id[1]==='F',s=id[0]==='L'?-1:1
  const chain=['Upper','Lower','Cannon','Pastern','Hoof'].map(key=>b[id+key])
  const rest=chain.map(bone=>new T.Vector3().fromArray(bone.userData.bindPoint))
  const a=rest.map(pt=>pt.clone())
  const restAngles=rest.slice(0,4).map((v,i)=>Math.atan2(rest[i+1].y-v.y,v.z-rest[i+1].z))
  return {id,fore,s,chain,rest,a,restAngles}
 })
 function leg(i:number,h:RideState,dt:number,terrain:boolean,flight:number,land:number){
  const {id,fore,s,chain,rest,a,restAngles}=legs[i]
  const state=prev[i],from=start[i]
  const target=sampleFoot(id,h.gait,h.speed,h.lead,h.cycle)
  const weight=smooth(Math.abs(h.speed)/.85)
  let f=weight*target.f,y=weight*target.y,fold=weight*target.fold
  const x=rest[4].x,home=-rest[4].z
  if(!h.grounded){
   const lead=h.lead===s?.035:-.035
   const t=clamp(flight+lead,0,1)
   const foldAt=fore?smooth(t*5.8)*(1-smooth((t-.55)/.37)):smooth((t-.16)*3.1)*(1-smooth((t-.67)/.33))
   f=fore?-.28*foldAt+smooth((t-.44)*2.5)*.43:-.36+.62*smooth((t-.19)*2)
   y=foldAt*(fore?.51:.39)
   fold=foldAt*(fore?1.23:1)
   // Start reaching for the actual first supporting foreleg on descent.
   if(h.gait==='gallop'||h.gait==='canter'){
    const u=smooth((flight-.68)/.32)
    const plant=sampleFoot(id,h.gait,h.speed,h.lead,beats[h.gait].at(-1)![0]+.001)
    f=mix(f,plant.f,u);y=mix(y,plant.y,u);fold=mix(fold,plant.fold,u)
   }
  }else if(land>0&&h.gait!=='gallop'&&h.gait!=='canter'){
   const u=smooth(land/.23)
   f=mix(f,fore?.43:.26,u)
   fold*=1-u;y*=1-u
  }
  // Ease the four targets through a gait change, never advance an independent animation clock.
  // Finish touchdown in 42 ms on a running gait change. Swinging legs
  // keep the longer blend so the knee and hock still travel smoothly.
  const touchdown=h.grounded&&target.planted&&(h.gait==='gallop'||h.gait==='canter')
  const v=smooth(touchdown?blend*2:blend)
  f=mix(from.f,f,v);y=mix(from.y,y,v);fold=mix(from.fold,fold,v)
  const sn=Math.sin(h.yaw),cs=Math.cos(h.yaw)
  let side=x
  const stance=terrain&&target.planted&&h.grounded&&(land<=0||h.gait==='canter'||h.gait==='gallop')&&v===1&&weight>.98
  if(stance){
   if(!state.lock){
    state.wx=h.x+cs*x+sn*(home+f)
    state.wz=h.z+sn*x-cs*(home+f)
   }
   const dx=state.wx-h.x,dz=state.wz-h.z
   const locked=dx*sn-dz*cs-home
   if(Math.abs(locked-f)<.34){
    side=clamp(dx*cs+dz*sn,x-.18,x+.18)
    f=locked
   }
  }
  state.lock=stance
  state.f=f;state.y=y;state.fold=fold
  if(terrain&&(h.grounded||flight>.72||flight<.21)){
   const px=h.x+cs*side+sn*(home+f),pz=h.z+sn*side-cs*(home+f)
   const sample=h.river?{height:ground(px,pz),valid:true}:(h.racing?circuit:world).sampleSupport(px,pz)
   // Release from the actual slope on departure, and match it again before landing.
   const groundWeight=h.grounded?1:1-smooth(flight/.21)+smooth((flight-.72)/.28)
   if(sample.valid){
    const airborne=h.grounded?0:Math.max(0,(4.5**2-h.vy**2)/22)
    y+=groundWeight*clamp(sample.height-h.y+airborne,-.195,.195)
   }
  }
  const bob=spine.position.y-base.y,load=target.load*weight*(h.grounded?1:0)
  const delta=Math.abs(f)
  a[4].set(side,.078+y,-home-f)
  a[3].set(mix(x,side,.91),.21+y-.025*load-.024*fold,-home-f+.084+.027*load-.134*fold)
  const shoulder=fore?.651:-.583
  a[0].set(x,rest[0].y+bob, -shoulder-f*(fore?.185:.065))
  if(fore){
   // Elbow travels with the shoulder blade. Carpus flexes forwards during swing.
   a[1].set(x, .864+bob+.038*fold-.118*delta,-.451-(f>0?.426:.542)*f-.127*fold)
  }else{
   // Femur reaches forward at the stifle, hock points backwards.
   a[1].set(x,.859+bob+.049*fold-.103*delta,.413-.49*f-.108*fold)
  }
  if(h.rear){
   // Rotate the roots with the parent socket (Withers/Pelvis), keeping hind soles planted.
   const parent=fore?b.Withers:b.Pelvis
   inv.multiplyQuaternions(spine.quaternion,parent.quaternion)
   anchor.copy(parent.position).applyQuaternion(spine.quaternion).add(spine.position)
   a[0].copy(rest[0]).sub(base).sub(parent.position).applyQuaternion(inv).add(anchor)
   if(fore){
    const t=h.rear
    const curl=smooth((t-.13-s*.016)/.23)*(1-smooth((t-.56-s*.014)/.22))
    const raised=smooth((t-.135-s*.013)/.30)*(1-smooth((t-.57-s*.02)/.27))
    const paw=Math.sin(t*13+s*.96)*curl
    a[1].set(x,-.25+.065*curl,.20-.26*curl-.045*paw)
     .applyQuaternion(spine.quaternion).add(a[0])
    // Fold the cannon back beneath the knee. Stagger unfolding and contact.
    const reach=.18*lift-.049*curl+.092*paw
    const up=raised*.875+.093*paw
    a[4].y+=up;a[4].z+=reach
    a[3].y+=up-.04*curl;a[3].z+=reach-.21*curl
    fold=1.37*curl+.3*lift
   }else{
    a[1].set(x,.859-.01*lift-.045*brace,.413-.04*lift-.03*brace)
    a[3].y-=.022*brace
   }
  }
  // Solve radius/tibia and cannon as a two-link chain in the sagittal plane.
  // Opposite poles for carpus and hock. Permit extension on the outermost steps.
  const dy=a[3].y-a[1].y,dz=a[3].z-a[1].z
  const d=Math.max(.001,Math.hypot(dy,dz))
  const upper=fore?.3405:.491,lower=.325
  const along=clamp((d*d+upper*upper-lower*lower)/(2*d),0,d)
  const reach=smooth((delta-.08)*2.9)*(1-smooth(y*5.6))
  const bend=Math.sqrt(Math.max(.00008,upper*upper-along*along))*(fore?1-.84*reach:-1)
  a[2].set(mix(x,side,.46),a[1].y+(dy*along-dz*bend)/d,a[1].z+(dz*along+dy*bend)/d)
  const parent=fore?b.Withers:b.Pelvis
  anchor.copy(parent.position).applyQuaternion(spine.quaternion).add(spine.position)
  inv.multiplyQuaternions(spine.quaternion,parent.quaternion).invert()
  for(let j=0;j<5;j++){
   const angle=j===4?-.8*fold:Math.atan2(a[j+1].y-a[j].y,a[j].z-a[j+1].z)-restAngles[j]
   const bone=chain[j]
   bone.position.copy(a[j]).sub(j===0?anchor:a[j-1]).applyQuaternion(inv)
   ang.setFromAxisAngle(axis,angle)
   bone.quaternion.multiplyQuaternions(inv,ang)
   inv.copy(ang).invert()
  }
 }
 function pose(h:RideState,time:number,dt=0,terrain=false,motion=1,low=0){
  const key=h.grounded?h.gait+h.lead:'flight'
  if(key!==previous||!dt){
   blend=previous&&dt&&!(previous==='flight'&&(h.gait==='gallop'||h.gait==='canter'))?0:1
   for(let i=0;i<4;i++){Object.assign(start[i],prev[i]);prev[i].lock=false}
   previous=key
  }
  blend=Math.min(1,blend+dt/(h.grounded?.084:.076))
  const phase=h.cycle*tau,effort=clamp(Math.abs(h.speed)/15,0,1)
  const walk=h.gait==='walk',trot=h.gait==='trot'
  const run=h.gait==='canter'||h.gait==='gallop'
  const stride=clamp(Math.abs(h.speed)/1.3,0,1)*motion
  const air=h.grounded?0:clamp((4.5-h.vy)/9,0,1)
  const arc=Math.sin(air*Math.PI),gather=h.gather/5
  const land=h.landing*Math.sin((.36-h.landing)*13)
  const breath=Math.sin(time*2.1+.42*Math.sin(time*.62))*(1-effort)+Math.sin(phase-.5)*effort
  const brake=h.backing?0:clamp((h.braking||0),0,1)
  const wave=(walk||trot?Math.cos(2*phase+1.15):Math.cos(phase+.41))*(h.grounded?1:.17)
  const nod=stride*(walk?.048*Math.sin(phase*2-.61):trot?.018*Math.sin(phase*2+.4):.054*Math.sin(phase-.57))
  const tuck=smooth(h.duck)
  spine.position.copy(base)
  spine.position.y+=.005*breath+stride*wave*(walk?.014:trot?.038:.041)-.10*land-.046*gather-.028*brake
  spine.position.x=stride*.012*Math.sin(phase)
  spine.rotation.set(stride*(run?.035:.011)*Math.sin(phase-.4)+arc*(.16-.32*air)-.031*brake,0,-h.turn*.035)
  const t=h.rear
  lift=t?smooth((t-.118)/.326)*(1-smooth((t-.525)/.312)):0
  brace=t?Math.sin(Math.PI*smooth(t/.28))+.8*Math.sin(Math.PI*smooth((t-.78)/.22)):0
  if(t){
   spine.rotation.x=.68*lift-.029*brace
   spine.position.y+=.21*lift-.066*brace
   spine.position.z+=.30*lift+.05*brace
  }
  b.Pelvis.rotation.set(-nod*.42-.44*lift,.023*stride*Math.sin(phase+.35),stride*.035*Math.cos(phase))
  b.Withers.rotation.x=.012*stride*Math.cos(phase*2)
  b.Ribs.scale.set(1+.018*breath,1+.008*breath,1)
  b.Neck.rotation.set(nod-.088*effort-.177*tuck-.123*low+.013*breath+.077*gather-.042*arc+.052*brake,
    -h.turn*.061+.012*Math.sin(time*1.1)*(1-effort),-.023*h.turn)
  b.Crest.rotation.set(nod*.39-.064*tuck-.075*low-.049*effort,-.045*h.turn,.005*Math.sin(phase))
  b.Skull.rotation.set(.019*Math.sin(time*1.67)-nod*.42+.034*effort+.096*arc-.087*brake,
   -.032*h.turn+.032*Math.sin(.73*time)*(1-effort),.008*Math.sin(time*1.3))
  b.Jaw.rotation.x=-.017*(1+breath)*(.21+effort)
  if(t){
   const voice=smooth(t/.24)*(1-smooth((t-.67)/.32))
   const pulse=Math.sin(time*38)*.018
   b.Neck.rotation.x+=.12*voice-.30*lift
   b.Crest.rotation.x-=.14*lift
   b.Skull.rotation.x+=.18*voice-.24*lift
   b.Skull.rotation.y+=.085*Math.sin(t*7)*voice
   b.Jaw.rotation.x-=voice*(.26+pulse)
  }
  const blink=Math.max(0,Math.cos(1.28+time*1.498+Math.sin(.832*time)*.53))**204
  const idle=(1-effort)*(1-lift)*(1-tuck)
  const survey=idle*Math.sin(time*.89)*Math.max(0,Math.sin(time*.54))**3
  b.Neck.rotation.y+=.049*survey
  b.Skull.rotation.y+=.082*survey
  b.Skull.rotation.x+=idle*.019*Math.sin(time*2.1-.45)
  for(const k of ['L','R']){
   const s=k==='R'?1:-1
   const listen=Math.max(k==='L'?h.listen:-h.listen,Math.max(0,Math.sin(time*1.52+2*s+Math.sin(time*.78)*.68))**11)
   b['Ear'+k].rotation.set(.36*listen+.66*tuck-.13*effort+.039*Math.sin(time*3.1+s),
      s*(.06-1.03*listen-.23*Math.max(0,s*h.turn)),-s*(.049+.22*listen))
   b['Eye'+k].scale.y=1-.966*blink
   const flick=idle*Math.max(0,Math.sin(time*1.83+s*.87+Math.sin(time*.56)))**28
   b['Ear'+k].rotation.y-=s*flick*.32
   b['Nostril'+k].scale.set(1+effort*.12+.04*breath,1+.14*breath+.24*effort,1)
  }
  if(t)for(const k of ['L','R']){
   b['Nostril'+k].scale.y+=.36*lift
   b['Ear'+k].rotation.x+=.44*lift+.12*brace
  }
  for(const [i,name] of ['Forelock','ManeA','ManeB','ManeC'].entries()){
   const stream=phase-i*.49+time*.92
   b[name].rotation.set(-.046*effort+.026*Math.cos(stream)*stride,.024*Math.sin(stream)*motion,.025*Math.sin(time*3-i)+.075*effort*Math.sin(stream))
  }
  const swish=Math.max(0,Math.sin(time*.925))**6*(1-.62*effort)
  b.Tail.rotation.set(-.06-.62*effort+.11*Math.sin(phase)*stride-.16*arc,0,.085*Math.sin(time*2.1)+.53*swish*Math.sin(time*5))
  b.Switch.rotation.set(.067+.22*effort+.14*stride*Math.cos(phase-.67),.14*Math.sin(time*2),.16*Math.cos(time*2.12)+.53*swish*Math.sin(time*5-.89))
  b.Tail.rotation.y=-.073*h.turn
  b.Switch.rotation.y+=.12*stride*Math.sin(phase-.96)-.15*h.turn
  if(t){
   b.Tail.rotation.x-=.72*lift
   b.Switch.rotation.x+=.31*lift
   for(const name of ['Forelock','ManeA','ManeB','ManeC'])b[name].rotation.x-=.34*lift
  }
  for(let i=0;i<4;i++)leg(i,h,dt,terrain,air,h.landing)
  return b
 }
 return {pose,b,prev}
}
