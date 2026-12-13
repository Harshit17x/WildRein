// Test driver only. Reads position and emits ordinary digital inputs.
export function pilot(){
 let returning=false,turning=false,done=new Set()
 const angle=v=>Math.atan2(Math.sin(v),Math.cos(v))
 const center=s=>{
  if(s<82.735)return 0
  if(s<181.12)return 4.47214*((s-82.735)/98.386)**3
  const u=Math.min(1,(s-181.12)/120.748)
  return 4.47214+16.466*u*(1-u)**2+49.1935*u*u*(3-2*u)
 }
 return h=>{
  const s=-h.z,v=h.speed
  if(s>302)turning=true
  if(turning && !returning&&angle(h.yaw)<-2.88){returning=true;done.clear()}
  const direction=returning?-1:1
  const look=11+v*.44
  const targetX=center(s+direction*look)
  const targetYaw=Math.atan2(targetX-h.x,look*direction)
  const delta=angle(targetYaw-h.yaw-h.turn*.118)
  const steer=turning&&!returning?-1:Math.abs(delta)<.016?0:Math.sign(delta)
  const target=returning?12.5:s>285?5.1:12.5
  const drive=v>target+.15?-1:v<target-.16?1:0
  let jump=false,duck=false
  for(const at of [50,125,181.12,251]){
   const d=(at-s)*direction/Math.max(.1,Math.abs(Math.cos(h.yaw)))
   if(d>0&&d<v*.54&&!done.has(at)){
    done.add(at)
    if(at===125||at===251)duck=true
    else jump=true
   }
  }
  return {drive,steer,jump,duck,home:returning&&s<-1.6}
 }
}
