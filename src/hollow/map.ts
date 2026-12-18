import './map.css'
import {subVistas} from '../ui/worlds.ts'
import {time} from './pursuit.ts'
import {$,setWaypointArrow} from '../ui/ride.ts'
import {keyName,usesTouch} from '../ui/options.ts'
import {abbey,lane,loopAt,pools} from './road.ts'
import {answers,scraps,type GhostRoad} from './story.ts'
import type {RideState} from '../ride/horse.ts'

const pos=(x:number,s:number)=>[149+x*.77,456-s*.423]
const path=(side:number)=>Array.from({length:206},(_,i)=>pos(side*lane(i*5),i*5).join(',')).join(' ')
const pins=[...pools,{name:'Saint Orra’s',s:abbey}]
function write(id:string,text:string){
 const el=$(id)
 if(el.textContent!==text)el.textContent=text
}
export function woodMap(game:HTMLElement,enter:()=>void,leave:()=>void,close:()=>void,travel:(i:number)=>void,choose:(side:number)=>void,call:()=>void){
 if(!$('woodTravel'))$('worldCards').insertAdjacentHTML('beforeend','<button class="forestBtn" id="woodTravel">Hollowwood · Nell’s ghost roads →</button>')
 $('atlas').insertAdjacentHTML('beforeend',`<section id="woodMap">
 <div><div class="caps">Hollowwood &nbsp; / &nbsp; The old post road</div><h1>Nell’s map</h1>
 <svg viewBox="0 0 298 478" role="img" aria-label="Three pairs of branching roads from the south gate to Saint Orra’s">
 <defs><pattern id="fir" width="24" height="27" patternUnits="userSpaceOnUse"><path d="M3 18L10 4L17 18H12L19 24H1L8 18" fill="#948db7" opacity=".14"/></pattern></defs>
 <rect width="100%" height="100%" fill="url(#fir)"/>
 <path d="M2 229Q77 247 153 209T296 212" stroke="#4a7991" stroke-width="10" opacity=".6" fill="none"/>
 ${[-1,1].map(k=>'<polyline points="'+path(k)+'" fill="none" stroke="#c9aa79" stroke-width="2" stroke-dasharray="5 3"/>').join('')}
 ${pins.map(({name,s},i)=>'<circle id="ink'+i+'" cx="149" cy="'+pos(0,s)[1]+'" r="6" stroke="#ffd780" stroke-width="2"/><text fill="#ffecbb" x="162" y="'+(pos(0,s)[1]+4)+'">'+name+'</text>').join('')}
 <text x="160" y="461" fill="#f7d396">South gate</text>
 <path id="woodPin" d="M0 -10L7 6L0 3L-7 6Z" fill="#ffffff" stroke="#45dcdf" stroke-width="2"/>
 </svg></div>
 <article><div class="regionBanner"><img src="${subVistas.hollow}" alt=""><div><b>Night Mystery · Mirror Pools</b><small>Pause before each pool, watch the reflection, and choose the honest arch.</small></div></div>
 <div class="caps" id="woodCount"></div>
 <h2 id="woodTitle"></h2><p id="woodPage"></p>
 <div id="woodStops"></div><p id="woodFinds"></p>
 <button id="woodRace" class="forestBtn"></button>
 <button id="woodCoat" class="forestBtn"></button>
 <button id="woodGuide" class="forestBtn"></button>
 <button id="woodFold" class="forestBtn">Continue riding</button>
 <button id="woodBack" class="forestBtn">Return to Emerald Valley</button></article></section>`)
 game.insertAdjacentHTML('beforeend',`<div id="woodChoice" hidden><button class="forestBtn" id="westPath">↖ Left</button>
 <button class="forestBtn" id="eastPath">Right ↗</button></div><button class="forestBtn" id="woodCall" hidden></button>`)
 $('woodRace').onclick=()=>{close();travel(-2)}
 $('woodTravel').onclick=enter;$('woodBack').onclick=leave;$('woodFold').onclick=close
 $('westPath').onclick=()=>choose(-1);$('eastPath').onclick=()=>choose(1)
 $('woodCall').onclick=call
 function mode(on:boolean){
  game.classList.toggle('hollow',on)
  $('woodChoice').hidden=$('woodCall').hidden=true
  if(!on){$('woodCoat').onclick=$('woodGuide').onclick=null;$('woodStops').replaceChildren();return}
  $('atlas').setAttribute('aria-label','Hollowwood · Nell’s map')
  game.querySelector('header .caps')!.textContent='Hollowwood'
  $('valleyMap').querySelector('span')!.textContent='Nell’s map'
  $('settings').querySelector('.caps')!.textContent='Wildrein / Hollowwood'
  $('ridePage').querySelector('p')!.textContent='Ride north. Halt before each pool, watch the rider, then steer or choose a road. Sprint overrides the guide. Revisit a pool from Nell’s map.'
  write('recover','Return to current pool')
 }
 function open(w:GhostRoad,h:RideState){
  const b=w.book,p=w.save.p
  $('woodPin').setAttribute('transform','translate('+pos(h.x,-h.z).join(' ')+') rotate('+h.yaw*180/Math.PI+')')
  write('woodCount',b.step+' / 3 bells   ·   '+pools.filter((_,i)=>b.keeps&1<<i).length+' / 3 keepsakes')
  write('woodTitle',w.done?'The blank bell':pins[b.step].name)
  write('woodPage',w.done?'“The keeper wrote Mare unknown. I can put that right now. Morrow stood in the water while Mum lifted me off the roof. I rode home inside her coat. We left Morrow’s halter at the cove, in case she came back.” — Nell\n\n'+p.names[b.partner!]+' woke the bell. Watch the first rope bridge north of the Jungle gate.':
   b.step===3?'“I thought the rider was calling me to come back. What if she was calling her horse?” Halt beneath the abbey window and neigh.':
   '“When the roads fork, trust the puddles.” Halt between two lamps and follow the reflection through its arch. The other road holds a keepsake.\n\n'+(w.missed?'Revisit the last pool to take the other road.':p.settings.assist&&!w.free?'Hold forward to follow the trail. Choose a side at the pool.':'Steer freely. Rest on the near bank.'))
  if(w.done&&p.coast?.heard)$('woodPage').textContent+='\n\n“Those two answers '+p.names[3]+' heard across the cove? That was her.”'
  if(w.done&&b.keeps===7) $('woodPage').textContent+='\n\n“Both spoons, too! She always let me have the bigger one.”'
  if(w.done)$('woodPage').textContent+='\n\n'+(p.sun?.step===5?
   p.sun.guest==='nell'?'“Kit’s here. The big spoon is mine again.”':'“We still set out a bowl for whoever rides in last.”':
   '“There’s sand in the hinge of my lunch tin. Meet me at the Caravan Gate in the Kingdom of the Lost Sun.”')
  const stops=$('woodStops');stops.replaceChildren()
  pins.forEach(({name},i)=>{
   $('ink'+i).setAttribute('fill',i<b.step||i===3&&w.done?'#ffd580':'#283453')
   if(i>b.step||!i&&!b.seen)return
   const btn=document.createElement('button')
   btn.className='forestBtn';btn.textContent='Ride from '+name+' →'
   if(i<3&&b.seen&1<<i){
    const n=document.createElement('small')
    n.textContent=scraps[i]+(i<b.step?' '+answers[i]:'')
    btn.append(n)
   }
   btn.onclick=()=>{close();travel(i)};stops.append(btn)
  })
  write('woodFinds',w.save.warning||pools.filter((_,i)=>b.keeps&1<<i).map(p=>p.lost).join(' '))
  $('woodRace').hidden=!w.done
  write('woodRace',(w.run?'Retry':'Ride')+' · Midnight Pursuit'+(b.best?' · Best '+time(b.best):''))
  if(w.run)write('woodPage','Race the silent rider from the south gate. Stay on the marked road. Jump at the silver rails. Each missed jump costs three seconds. Pick a stop below to leave the pursuit.')
  $('woodCoat').hidden=!w.done
  write('woodCoat',b.coat?'Restore '+p.names[p.mount]+'’s coat':'Wear Bonewalker in Hollowwood')
  $('woodCoat').onclick=()=>{w.save.change(d=>{d.wood!.coat=!b.coat});close()}
  $('woodGuide').hidden=!p.settings.assist||!!w.run
  write('woodGuide',w.free?'Follow the trail':'Ride freely')
  $('woodGuide').onclick=()=>{w.free=!w.free;close()}
 }
 function draw(w:GhostRoad,h:RideState){
  const s=-h.z,q=w.goal,i=loopAt(s)
  write('destination',s<39?'South Gate':s>942?'Saint Orra’s':Math.abs(s-pools[i].s-139)<28?pools[i].gate:pools.find(p=>Math.abs(s-p.s)<43)?.name??['Yew Walk','The Flood Road','Foxfire Close'][i])
  const angle=Math.atan2(q.x-h.x,h.z-q.z)-h.yaw
  setWaypointArrow(w.done||w.ready?null:angle)
  write('distance',w.run?'Pursuit':w.done?'Daybreak':w.ready?'Still water':Math.round(Math.hypot(q.x-h.x,q.z-h.z))+' m')
  write('toast',w.hint(h))
  $('woodChoice').hidden=!w.ready||!!w.choice
  $('woodCall').hidden=!w.canCall
  if(w.canCall)write('woodCall',usesTouch()?'Neigh':'Neigh · '+keyName('KeyH'))
 }
 return {open,draw,mode}
}
