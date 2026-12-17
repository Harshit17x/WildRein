import type {Profile} from '../../progress/profile.ts'
import {hooks} from '../../progress/keepsakes.ts'
import {contracts} from '../../race/course.ts'
import {sites} from '../../discovery/sites.ts'

export function memory(p:Profile,id:number){
 const mark=p.bonds[id].at(-1)!
 const place=[...sites,...contracts.finds].find(s=>s.id===mark-16)
 if(place)return 'At '+place.name+', you found the '+place.token+'.'
 if(mark>=27&&mark<=29)return 'You crossed the finish together at '+contracts.events[mark-27]+'.'
 if(mark>=6&&mark<=13)return 'A clean pass at the '+['rain pool','fallen oak','split rail','low canvas'][(mark-6)%4]+(mark>=10?' on the way home.':'.')
 if(mark<=5)return 'You rode together through '+['Oak Bridge','Split Rail','Red Sail Mill','Orchard Bend','Split Rail','Stable Rise'][mark]+'.'
 return 'Another day out together on the Valley trails.'
}
const drawing=`<svg viewBox="0 0 300 85" role="img" aria-label="Oak Bridge with the last right fence post circled" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round">
 <path d="M10 44L52 19 81 35 124 9 154 26 203 10 250 31 290 22M4 59Q27 47 88 51M210 51Q235 49 296 60M3 64L65 58M277 66L237 62" opacity=".47"/>
 <path d="M72 68L123 37H177L228 68M74 55L123 30H177L223 55M90 44V56M104 38V50M198 40V53M210 46V56M78 66V24L82 18L86 24V60M214 60V24L218 18L222 24V66M122 38V26M178 38V26M84 26Q114 4 122 26M178 26Q190 7 216 26M123 30L84 40M177 30L216 40" stroke-width="1.8"/>
 <path d="M129 39L99 61M166 39L184 51M115 44H184M106 49H192M94 56H200M83 63H211" opacity=".54"/>
 <path d="M291 68L246 52V76M250 76V51L246 49M250 62L286 75" stroke-width="2"/>
 <path d="M248 55l21-8-6 7 8 3-23 2" fill="#28715b" stroke="#28715b"/>
 <path d="M256 40C219 33 219 85 254 81S275 32 244 41" stroke="#a03921" stroke-width="2"/>
</svg>`
export function displayRail(body:HTMLElement,p:Profile,index:number){
 const found=hooks(p),lit=p.homeRail?.lantern
 const labels=['Shoe','Stirrup',p.delivery?'Silk':'Rosette']
 const titles=['First shoe','Nell’s stirrup',p.delivery?'Nia’s silk':'Valley rosette']
 const subtitle=['Stable Rise','Saltwind',p.delivery?'Reedwatch':'Valley circuit']
 const best=Math.min(...p.medals.filter(Boolean))
 const texts=[
  p.book.home?'The outer rim has worn thin. You’ve ridden the long way home '+p.book.home+(p.book.home===1?' time.':' times.'):'We kept the first shoe by the door. Take the trail past Red Sail Mill and ride the orchard loop back home.',
  !found[1]?'An empty hook, a curl of green thread. On the west road out of Moonfen, listen for two taps of brass.':
   lit===undefined?'Kit wrapped the iron in Nell’s sketch. On the back, in pencil — “When the river climbed this high, we left three lights for the strays.”':
   p.coast?.lit!==undefined?'The fourth lamp led to the signal house. Nell found the keeper there. Leave the gate on the latch for Wren.':
   'Three lamps shine on Oak Bridge again. Under the flood line you found a little brass sun. Someone scratched a fourth lamp into its back. Where did the line of lights lead?',
  p.delivery?'“I ran home. Now he runs with me.” Your best ride with Nia took '+(p.delivery.splits[2]/60).toFixed(2)+' seconds. Open the Jungle field map to practise either bend.'+ (p.delivery.waited?' She remembers that you waited.':'')+(p.medals.some(Boolean)?' Valley best · #'+best+'.':''):
  found[2]?'Dust in the pleats, a bent pin. Your best finish was #'+best+' at '+contracts.events[p.medals.indexOf(best)]+'.':'The pin is ready. Finish a Valley race to hang your colours here.'
 ]
 body.innerHTML='<div class="hooks">'+labels.map((l,i)=>'<button data-hook="'+i+'" aria-pressed="'+(index===i)+'">'+l+'</button>').join('')+'</div>'+
  '<article class="keepsake"><b></b>'+(index===1&&found[1]?drawing:'')+'<div></div></article>'
 body.querySelector('.keepsake b')!.textContent=index===1&&found[1]?(lit===undefined?p.names[p.saddle!.partner]+' brought Wren home':p.names[lit]+' found the brass sun'):titles[index]
 body.querySelector('.keepsake div')!.textContent=texts[index]
 if(index===2&&p.delivery){
  body.querySelector('.keepsake b')!.textContent=p.names[p.delivery.partner]+' carried the letter'
  const splits=p.delivery.splits
  body.insertAdjacentHTML('beforeend','<p>South '+(splits[0]/60).toFixed(2)+' s · East '+(splits[1]/60).toFixed(2)+' s · Pass '+(splits[2]/60).toFixed(2)+' s</p>')
 }
 if(index===1&&found[1]&&lit===undefined)body.insertAdjacentHTML('beforeend','<p>Go wide to the right of the rain pool. Stop at the green ribbon on the last fence post before Oak Bridge.</p><button class="apply" id="traceOak">Guided ride from Stable Rise →</button>')
 return {name:found[index]?titles[index]:'Empty hook',place:subtitle[index],detail:found[index]?['Your first steps','The high water mark','Your best finish'][index]:'Waiting for a keepsake'}
}
