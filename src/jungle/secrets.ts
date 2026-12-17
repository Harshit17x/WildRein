import type {RideState} from '../ride/horse.ts'

// The second pair of coordinates marks the beginning of a physical clue,
// just inside the tree line. The atlas learns the destination on approach.
export const secrets=[
 {x:-83,z:419,fromX:-105,fromZ:442,name:'The answering arch',action:'call',tip:'Call to the stone bells',record:'Seven bronze bells returned a single whinny. One rang again after the others fell silent.'},
 {x:313,z:-363,fromX:317,fromZ:-395,name:'The glass orchard',action:'walk',tip:'Walk slowly through the hanging glass',record:'The chimes sang in hoofbeat time. One had a little glass horse inside.'},
 {x:308,z:750,fromX:277,fromZ:758,name:'Lantern nursery',action:'still',tip:'Stop in the circle and wait for the fireflies',record:'For three breaths the fireflies flashed as one, illuminating a trail of tiny hoofprints.'},
 {x:-760,z:-268,fromX:-738,fromZ:-291,name:'Starfall',action:'jump',tip:'Jump through the ring of fallen stars',record:'The crystal fragments rose into the shape of a crown, then hung in the air.'},
 {x:503,z:-814,fromX:525,fromZ:-793,name:'The sleeping king',action:'duck',tip:'Bow to the guardian · Hold Duck',record:'The stone cat opened its golden eyes. No paw prints led to its throne.'},
 {x:-317,z:271,fromX:-349,fromZ:271,name:'The hollow choir',action:'call',tip:'Call to the hollow trunks',record:'Something answered from inside the roots. A spiral of green moths followed the sound.'}
] as const
export type Secret=typeof secrets[number]
export function progress(s:Secret,h:RideState,steps:number,call:boolean){
 switch(s.action){
  case 'call':return call?1:0
  case 'jump':return !h.grounded&&h.tick-h.launchTick>7?1:0
  case 'walk':return h.grounded&&h.speed>.65&&h.speed<=3.6?Math.min(1,(steps+1)/38):0
  case 'still':return h.grounded&&Math.abs(h.speed)<.22?Math.min(1,(steps+1)/168):0
  case 'duck':return h.grounded&&h.duck>.74?Math.min(1,(steps+1)/42):0
 }
}
