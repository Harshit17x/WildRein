import * as T from 'three'
import type {Batch} from './geometry.ts'

// Width and depth are half spans. Build the gables, slates and fascia from
// the same roof pitch so even scaled or rotated houses meet at the ridge.
export function pitchedRoof(b:Batch,x:number,y:number,z:number,w:number,d:number,slope:number,
 yaw:number,wall:number,tiles:number,trim:number){
 const ridge=w*slope,run=w+.48,a=Math.atan(slope),cs=Math.cos(yaw),sn=Math.sin(yaw)
 const p=(u:number,v:number,q:number)=>[x+u*cs+q*sn,y+v,z-u*sn+q*cs] as const
 const box=(u:number,v:number,q:number,l:number,h:number,t:number,c:number,angle=0)=>
  b.box(...p(u,v,q),l,h,t,c,0,yaw,angle)
 const profile=new T.Shape()
 profile.moveTo(-w,-.14);profile.lineTo(w,-.14);profile.lineTo(0,ridge);profile.closePath()
 b.add(new T.ExtrudeGeometry(profile,{depth:2*d,bevelEnabled:false}),wall,...p(0,0,-d),0,yaw)
 box(0,ridge+.12,0,.34,.25,2*d+1.04,trim)
 for(const side of [-1,1]){
  const ang=-side*a,length=run/Math.cos(a)
  box(side*run/2,ridge-run*slope/2,0,length,.24,d*2+.84,tiles,ang)
  box(side*run,-.48*slope-.012,0,.14,.29,d*2+.95,trim)
  box(side*(w-.06),-.14,0,.23,.27,d*2+.28,trim)
  for(let i=1;i<=9;i++){
   const u=run*i/9
   box(side*u,ridge-u*slope+.15,0,.112,.071,2*d+.85,i%3?tiles:trim,ang)
  }
  const g=side*(d+.06)
  box(0,-.082,g,2*w+.25,.23,.19,trim)
  box(0,ridge*.46,g,.17,ridge,.16,trim)
  for(const k of [-1,1]){
   box(k*run/2,ridge-run*slope/2,side*(d+.44),length,.31,.096,trim,-k*a)
   box(k*w*.51,ridge*.237,g,.135,ridge*.55,.14,trim)
   box(k*w*.255,ridge*.225,g,.135,Math.hypot(w*.51,ridge*.43),.145,trim,k*Math.atan(.51/(slope*.43)))
  }
 }
}

// Closed wedge stones. A recessed continuous band fills the mortar joints.
export function voussoirs(b:Batch,x:number,y:number,z:number,r:number,thickness:number,
 depth:number,count:number,palette:number[],yaw=0){
 const half=thickness/2
 function segment(a:number,end:number,lo:number,hi:number,t:number,color:number){
  const path=new T.Shape()
  path.moveTo(lo*Math.cos(a),lo*Math.sin(a))
  path.lineTo(hi*Math.cos(a),hi*Math.sin(a))
  path.lineTo(hi*Math.cos(end),hi*Math.sin(end))
  path.lineTo(lo*Math.cos(end),lo*Math.sin(end));path.closePath()
  const g=new T.ExtrudeGeometry(path,{depth:t,bevelEnabled:false}).translate(0,0,-t/2)
  b.add(g,color,x,y,z,0,yaw)
 }
 for(let i=0;i<count;i++){
  const a=Math.PI*i/count,end=Math.PI*(i+1)/count,key=i===(count-1)/2
  segment(a,end,r-half+.04,r+half-.04,depth-.09,0x5e5042)
  segment(a+.003,end-.003,r-half-(key?.09:0),r+half+(key?.14:0),depth+(key?.12:0),palette[i%palette.length])
 }
}
