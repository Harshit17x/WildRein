// Compare recorded Web Audio source scheduling with rendered sole-to-ground crossings.
// System output buffering and display scanout are outside this measurement.
import {readFileSync,writeFileSync} from 'node:fs'
import {world} from '../../src/world/surface.ts'
import {feet} from '../../src/ride/footfall.ts'
const root=process.argv.includes('--valley')?'review/P03/':'review/P02/'
const {soles,impacts}=JSON.parse(readFileSync(root+'sync-trace.json'))
const plants=[]
for(let i=0;i<4;i++){
 let prev=0
 for(const {time,points,grounded,tick,gait} of soles){
  const [x,y,z]=points[i]
  const height=y-world.sampleSupport(x,z).height
  if(grounded&&height<.0015&&prev>=.0015)plants.push({time,tick,gait,foot:feet[i]})
  prev=height
 }
}
const errors=[]
for(const beat of impacts)for(const foot of beat.foot.split('+')){
 const strike=beat.time+(foot===beat.foot.slice(0,2)?0:13)
 const target=plants.filter(v=>v.foot===foot).sort((a,b)=>Math.abs(a.time-strike)-Math.abs(b.time-strike))[0]
 errors.push({tick:beat.tick,foot,gait:target?.gait,poseTick:target?.tick,deltaMs:target?Math.round((target.time-strike)*10)/10:Infinity})
}
const d=errors.map(e=>Math.abs(e.deltaMs)).sort((a,b)=>a-b)
const result={beats:impacts.length,contacts:d.length,median:d[Math.floor(d.length*.5)],p95:d[Math.floor(d.length*.95)],max:d.at(-1),outside50:errors.filter(e=>Math.abs(e.deltaMs)>50).length}
console.log(result,errors.filter(e=>Math.abs(e.deltaMs)>50).slice(0,5))
writeFileSync(root+'sync.json',JSON.stringify({result,errors},null,2))
if(impacts.length<160||!soles.some(s=>s.turn<-.3)||!soles.some(s=>s.turn>.1))throw Error('insufficient route coverage')

if(result.outside50||new Set(errors.map(e=>e.foot+'/'+e.poseTick)).size!==errors.length)
 throw Error('late or repeated sole contact')
