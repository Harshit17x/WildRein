// Keyboard-only obstacle pilot for the opening trail with bend assistance enabled.
export function pilot(){
 const done=new Set()
 let returning=false
 return h=>{
  const s=-h.z
  if(s>330)returning=true
  const direction=returning?-1:1
  let jump=false,duck=false
  for(const at of [50,125,181.1215,251]){
   const d=(at-s)*direction/Math.max(.1,Math.abs(Math.cos(h.yaw)))
   const key=at*direction
   if(d>0&&d<h.speed*.52&&!done.has(key)){
    done.add(key)
    if(at===125||at===251)duck=true
    else jump=true
   }
  }
  return {drive:1,steer:0,jump,duck,home:returning&&s<=0}
 }
}
