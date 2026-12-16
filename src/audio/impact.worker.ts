import {makeAir} from './air.ts'
import {impactSamples} from './synth.ts'
self.onmessage=({data:rate}:MessageEvent<number>)=>{
 const air=makeAir(rate)
 self.postMessage(air,{transfer:air.map(loop=>loop.buffer)})
 for(const impact of impactSamples(rate)){
  self.postMessage(impact,{transfer:[impact.pcm.buffer]})
 }
 self.postMessage(null)
}
