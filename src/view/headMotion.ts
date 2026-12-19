import type {Bone} from 'three'
import type {RideState} from '../ride/horse.ts'
import {clamp,ease} from '../world/surface.ts'

// Closed form underdamped spring. Pausing holds a sample, seeking starts at
// equilibrium. Each mounted horse keeps its own guide and cartilage velocities.
function spring(frequency:number,damping:number){
 const w=frequency*Math.sqrt(1-damping*damping),drag=frequency*damping
 let x=0,v=0
 return (goal:number,dt:number)=>{
  if(dt<0||dt>.18){x=goal;v=0}
  else if(dt>0){
   const decay=Math.exp(-drag*dt),c=Math.cos(w*dt),s=Math.sin(w*dt)/w
   const offset=x-goal
   x=goal+decay*(offset*c+(v+drag*offset)*s)
   v=decay*(v*c-(drag*v+frequency*frequency*offset)*s)
  }
  return x
 }
}

export function headMotion(b:Record<string,Bone>){
 const ears=['L','R'].map((k,i)=>({
  side:i?1:-1,ear:b['Ear'+k],tip:b['Ear'+k+'Tip'],eye:b['Eye'+k],nose:b['Nostril'+k],
  flex:spring(36,.58),twist:spring(33,.68)
 }))
 const locks=['Forelock','ManeA','ManeB','ManeC'].map((name,i)=>({
  root:b[name],tip:b[name+'Tip'],lift:spring(25-i*2,.64),swing:spring(22-i*2,.66)
 }))
 const drive=spring(21,.91)
 let last=-1
 return (h:RideState,time:number,motion:number,low:number,breath:number,rise:number,brace:number)=>{
  const dt=last<0?-1:time-last
  last=time
  const phase=h.cycle*Math.PI*2,speed=Math.abs(h.speed)
  const effort=clamp(speed/15,0,1),run=ease((speed-5.4)/.95),fast=ease((speed-11)/6)
  const trotBlend=ease((speed-2.68)/.7)
  const sprint=drive(h.sprinting?1:0,dt)*motion
  const tuck=ease(h.duck),brake=h.backing?0:h.braking
  const air=h.grounded?0:clamp((4.5-h.vy)/9,0,1)
  const takeoff=Math.sin(Math.PI*ease(air/.32))
  const stretch=ease(air/.36)*(1-ease((air-.62)/.38))
  const land=Math.sin(Math.PI*ease((.36-h.landing)/.25))
  const gather=Math.sin(Math.PI*h.gather/5)
  const startle=Math.sin(Math.PI*ease((.7-h.refusal)/.46))
  const beat=motion*ease(speed/1.35)*(h.grounded?ease((.36-h.landing)/.17):1-ease(air/.17))
  // The poll travels twice per walking stride. Counter the rising withers
  // at trot, then open the neck through one longer canter/gallop cycle.
  const walk=.075*Math.sin(2*phase+.13)
  const trot=-.059*Math.cos(2*phase+1.15)+.006*Math.sin(2*phase+.3)
  const canter=(.072+.012*fast)*Math.sin(phase-.57)
  const nod=beat*((1-run)*(walk+(trot-walk)*trotBlend)+run*canter)
  const rock=beat*(run*Math.cos(phase+.4)+(1-run)*Math.cos(2*phase+1.15))
  const voice=ease(h.rear/.24)*(1-ease((h.rear-.67)/.32))
  const idle=(1-effort)*(1-rise)*(1-tuck)*motion
  const survey=idle*Math.sin(time*.89)*Math.max(0,Math.sin(time*.54))**3
  const bend=.061*h.turn+.016*beat*Math.sin(phase)*(1-run)+.011*run*beat*h.lead
  const impact=motion*(.056*takeoff-.05*land+.069*startle)
  const pat=h.petTick>0?Math.sin(Math.min(1,h.petTick/48)*Math.PI):0
  b.Neck.rotation.set(nod-.063*effort-.032*sprint-.175*tuck-.123*low+.013*breath+.044*gather-.068*stretch
    +.052*brake+impact+.12*voice-.30*rise+.075*pat,-bend+.012*Math.sin(time*1.1)*idle+.049*survey-.04*pat,-.023*h.turn)
  b.Crest.rotation.set(.37*nod-.068*tuck-.075*low-.045*effort-.14*rise+.018*land,
    -.045*h.turn+.011*h.listen,.009*beat*Math.sin(phase))
  b.Skull.rotation.set(.019*Math.sin(time*1.67)*motion-nod*(.36+.32*trotBlend)+.034*effort+.091*stretch
    -.087*brake+.18*voice-.24*rise+.019*idle*Math.sin(time*2.1-.45),
    -.032*h.turn+.032*Math.sin(.73*time)*idle+.082*survey+.085*Math.sin(h.rear*7)*voice,
    .008*Math.sin(time*1.3)*motion+.014*beat*Math.sin(phase+.26))
  b.Jaw.rotation.x=-.017*(1+breath)*(.21+effort)-voice*(.26+.018*Math.sin(time*38))

  const blink=Math.max(0,Math.cos(1.28+time*1.498+Math.sin(.832*time)*.53))**204
  for(const {side,ear,tip,flex,twist,eye,nose} of ears){
   // A swivel aims the cup at a sound. Flattening the whole ear is separate.
   const scan=Math.max(0,Math.sin(time*1.52+2*side+Math.sin(time*.78)*.68))**11
   const flick=Math.max(0,Math.sin(time*2.13+side*.97+Math.sin(time*.56)))**39
   const earBias=Math.abs(h.listen)>.05?h.listen:h.instinctDir*.75
   const cue=Math.max(0,-side*earBias)
   const attention=scan*(idle+.34*effort*motion)*(1-Math.abs(earBias))
   const listen=Math.max(cue,attention)
   const inside=clamp(side*h.turn,0,1)
   const forward=(.1*effort+.081*sprint+.13*gather+.13*takeoff)*(1-tuck)
   const fold=.69*tuck+.42*rise+.14*brace+.16*brake+.15*land*motion
   const pitch=.29*listen+fold-forward+motion*(.085*flick+.027*Math.sin(time*3.1+side))+.043*rock+.16*pat
   const swivel=.27+1.95*listen+.53*inside+.41*idle*flick+.3*tuck-.13*effort
   ear.rotation.set(pitch,-side*swivel,-side*(.046+.22*listen+.118*inside+.046*rock),'ZXY')
   tip.rotation.set(motion*clamp((flex(pitch,dt)-pitch)*.39+.032*rock,-.19,.19),
    side*motion*.21*(swivel-twist(swivel,dt)),side*.046*rock)
   eye.scale.y=1-.966*blink
   nose.scale.set(1+.12*effort+.04*breath,1+.17*breath+.24*effort+.36*rise,1)
  }
  // Each lock blends two neighbouring guides. The skin weights gradually
  // transfer from fixed roots to the spring-driven tips along the curve.
  for(let i=0;i<locks.length;i++){
   const {root,tip,lift,swing}=locks[i]
   const fore=i===0,wind=effort*motion+.24*sprint
   const stream=phase-i*.62
   const flutter=wind*Math.sin(stream+time*1.9)+.32*idle*Math.sin(time*2.3-i*.8)
   const drag=motion*(.19*h.turn+.17*land-.14*brake)+.11*flutter
   const flow=wind*(.27+.12*Math.cos(stream))*(1-.72*tuck)+.21*stretch*motion+.19*rock-.33*land*motion
   const angle=(fore?1:-1)*flow
   // The rider folds over the withers. Lay the lower locks against the neck.
   const flatten=i>=2?tuck*(i===3?.19:.095):0
   root.rotation.set(.32*angle-.31*rise+flatten,.42*drag,.073*flutter)
   tip.rotation.set(clamp(lift(angle,dt),-.64,.64),swing(drag,dt),.074*flutter)
  }
 }
}
