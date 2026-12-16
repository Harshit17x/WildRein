import type {RideState} from '../ride/horse.ts'
import {clamp,ease} from '../world/surface.ts'

// Both rider rigs read the same cues. Distances are in the horse's frame, in
// metres. Only the transition into/out of the racing seat needs a clock.
export function reinMotion(){
 let last=-1,sprint=0
 const pose={
  pitch:0,yaw:0,roll:0,spread:0,lift:0,reach:0,drift:0,
  fingers:0,pinch:0,little:0,slack:0,sway:0,flex:0
 }
 function update(h:RideState,time:number){
  const dt=time-last
  const target=h.sprinting?1:0
  const blend=last<0||dt<0||dt>.25?1:1-Math.exp(-dt*(target?12:8))
  sprint+=(target-sprint)*blend
  last=time
  return sprint
 }
 // The caller consumes this temporary pose before sampling the other hand.
 function sample(h:RideState,time:number,side:number,bitY:number,motion=1,low=0){
  const speed=Math.abs(h.speed),pace=ease(speed/15),moving=ease(speed/1.5)
  const turn=clamp(h.turn*side,-1,1),inside=Math.max(0,turn),outside=Math.max(0,-turn)
  const phase=h.cycle*2*Math.PI
  const walk=h.gait==='walk',trot=h.gait==='trot'
  const beat=walk||trot?2*phase:phase
  const lead=side*h.lead
  const tuck=ease(h.duck)
  const gather=Math.sin(Math.PI*h.gather/5)
  const air=h.grounded?0:clamp((4.5-h.vy)/9,0,1)
  // Give from takeoff, keep the hands forward into the descent. Re-establish
  // contact after the forefeet touch down, even on a sloping landing.
  const landing=.36-h.landing
  const release=h.grounded?.38*(1-ease(landing/.23)):ease(air/.32)*(1-.62*ease((air-.61)/.39))
  const absorb=Math.sin(Math.PI*ease(landing/.27))*motion
  const recover=Math.sin(Math.PI*ease((landing-.13)/.23))*motion
  const voice=ease(h.rear/.22)*(1-ease((h.rear-.66)/.31))
  const settle=Math.sin(Math.PI*ease((h.rear-.79)/.21))*motion
  const bump=Math.max(Math.sin(Math.PI*ease((.7-h.refusal)/.35)),
   .65*Math.sin(Math.PI*ease((.48-h.brushed)/.28)))*motion
  const race=sprint*(1-.76*release)*(1-.72*tuck)
  const drive=Math.sin(Math.PI*ease((83-h.pushTicks)/24))*motion
  const reverse=h.backing?ease(speed/1.2):0
  const halfHalt=Math.sin(Math.PI*ease((39-h.balance)/16))
  const brake=h.backing?0:h.braking*(1-.85*release)
  // Flex the fingers on the asking beat, soften on release. Keep the reins
  // trapped under the thumbs even when the lower fingers open over a fence.
  const check=brake*(1-.65*halfHalt)+reverse*(.38+.19*Math.cos(beat))
  // The stride clock rephases to the leading hoof on landing. Fade the
  // stride out through takeoff and back in after that first contact.
  const grounded=h.grounded?ease(landing/.17):1-ease(air/.2)
  const ground=moving*grounded*(1-voice)
  const nod=clamp(bitY-(1.32-.083*pace-.174*tuck-.15*low),-.098,.098)
  const follow=nod*ground*motion
  const stride=ground*motion
  const breathe=.005*motion*Math.sin(2.04*time+side*.37)*(1-pace)
  const rock=Math.sin(beat-.6+.14*lead)*stride
  const pulse=Math.cos(beat+.35*lead)*stride
  const pressure=.26+.19*pace+.14*race+.43*inside+.15*outside+.57*check-.15*halfHalt
    +.24*gather-.4*release+.21*recover-.29*voice+.22*settle+.32*bump-.93*follow
  pose.fingers=clamp(pressure+.065*rock,0,1)
  pose.pinch=clamp(.61+.21*race+.16*check+.13*inside-.14*release-.13*voice+.035*pulse,0,1)
  pose.little=clamp(pressure+.09*pulse+.14*check-.15*release-.07*outside,0,1)
  pose.spread=.045*inside-.042*race-.044*release-.033*tuck-.023*voice+.012*bump
  pose.drift=.019*h.turn+.009*stride*Math.sin(phase)*(walk?1:.55)+.008*voice*Math.sin(h.rear*7)
  pose.lift=.027*inside+.039*check-.048*race-.025*release-.022*absorb+.012*recover
    +.015*gather+.026*bump+.36*follow+breathe+.006*rock
  pose.reach=.094*race+.19*release+.038*absorb+.022*halfHalt+.027*drive+.13*voice+.028*settle
    -.057*turn-.067*check-.024*gather+.042*bump-.46*follow+.012*race*pulse
  pose.pitch=.11*check-.135*release+.092*absorb-.084*tuck+.057*race+.055*bump+.71*follow
  pose.yaw=-.13*turn+.09*check-.12*race-.105*release+.035*rock
  pose.roll=.15*pose.fingers+.12*turn-.17*tuck-.12*release+.09*check+.042*pulse
  pose.flex=.4*check+.45*inside+.6*absorb+.52*tuck-.6*release-.29*race
  pose.slack=clamp(.035+.071*(1-pace)+.078*release+.14*voice+.037*halfHalt+.042*bump
    -.055*pose.fingers+.026*outside+.012*pulse,0,.26)
  pose.sway=.018*rock+.021*turn+.015*lead*absorb
  return pose
 }
 return {update,sample}
}
