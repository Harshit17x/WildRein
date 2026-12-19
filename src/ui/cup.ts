import './cup.css'
import {riders} from '../race/opponent.ts'
import {contracts} from '../race/course.ts'
import {bit,score,signUp,homecoming,type Cup} from '../progress/cup.ts'
import type {Save} from '../progress/save.ts'
import type {Profile} from '../progress/profile.ts'
import {vistas} from './atlas.ts'
import {portrait} from './portraits.ts'
import type {SenderId} from '../progress/postbox.ts'
import {$} from './ride.ts'
const RIVAL_PORTRAITS:SenderId[]=['kit','nia','tomas','liv','idris','mara']

const letters=[
 [],
 ['I used to hide my silks when I lost. Sorrel dug them out of the straw every time.',
  'Sorrel kept looking back at the bend. She wanted to hear you coming.',
  'There’s a trick to that ford. Look at the bank you want to reach. Sorrel does the rest.',
  'Nia folds a corner twice. “For once I’m delivering my own letter. It says I’d like to ride home with you.”'],
 ['Coal and I slept at the mill when the water came up. Listen for the wheel on the second lap.',
  'Hear that clack? I used to count the turns between lightning flashes.',
  'Tonight the wheel’s still turning. That’s the first time in years I forgot to count.',
  'Tomas has carved two sets of initials into a spare spoke. “We’ll put it in the wheel together.”'],
 ['Fable used to slip through the orchard fence. Last spring I finally worked out where she went.',
  'There was a little gap in the mill wall. She’d stand there for hours, nose to nose with a grey pony.',
  'The pony moved upriver. Fable still leaves room for someone on her left.',
  'Liv unknots her silk. “See where she’s standing? Right next to yours.”'],
 ['Juniper was the last horse out of the yard every morning. I thought she hated running.',
  'One morning I left first. She stood there till the little ones came through.',
  'She counts them. Every foal. Then she puts her ears back and flies.',
  'Idris waits by the rail until the last rider comes in. “I learned that from her.”'],
 ['My mother stitched five names into this silk. She said one day I’d know whose name went in the space.',
  'I used to think she meant the fastest rider in the Valley.',
  'She meant the one I’d want beside me when the water rose.',
  'Mara passes you the needle. “I saved a space for your horse, too.”']
]
export function headline(c:Cup){
 const {you,them}=score(c)
 return c.heats.length<3?'Silk '+c.heats.length+' of 3':you===them?'Shared cup':you>them?'Cup won':riders[c.rival].name+' wins the cup'
}
function note(p:Profile,id:number,round:number){
 const c=p.cup,r=riders[id]
 if(!round){
  if(c&&(c.silks&bit(id)))return '“'+p.names[p.mount]+'! I’d know that stride anywhere. Another three?”'
  if(id===1&&p.delivery)return '“'+p.names[p.delivery.partner]+' carried my last letter. '+(p.delivery.waited?'You waited for us at the pass. ':'')+'This time I’ve got something for you.”'
  return '“'+letters[id][0]+'”'
 }
 if(round===3)return letters[id][3]
 const last=c!.heats[round-1]
 return (last.paired?'“For a few strides we sounded like one horse. ':last.place<last.other?'“You got me that time. ':'“I’ll show you my line next time. ')+letters[id][round]+'”'
}
const colour=(id:number)=>'#'+riders[id].silk.toString(16).padStart(6,'0')
const crest=`<svg viewBox="0 0 100 108" width="76" aria-hidden="true">
 <path d="M20 53L9 104L29 94L38 106L53 63L64 106L74 92L94 103L79 49" fill="var(--silk)" stroke="#f6c36d" stroke-width="3"/>
 <circle cx="50" cy="43" r="40" fill="#152524" stroke="#dc9f51" stroke-width="4"/>
 <circle cx="50" cy="43" r="34" fill="none" stroke="#f5d58e" stroke-dasharray="2 3"/>
 <path d="M32 25H68Q67 53 54 55L54 62L64 65H36L46 62V55Q32 51 32 25Z" fill="#f6c36d"/>
 <path d="M35 30H24Q24 47 41 48M65 30H76Q76 47 59 48M29 24H71" fill="none" stroke="#ffe9ae" stroke-width="4"/>
 <path d="M50 29L56 38L50 48L44 38Z" fill="var(--silk)"/></svg>`

export function championship(save:Save,start:(route:number)=>void,visit:()=>void){
 const atlas=$('atlas')
 if(!$('cupLink'))$('racesGroup').insertAdjacentHTML('beforeend','<button class="forestBtn" id="cupLink">Three Silks Cup · Valley championship →</button>')
 atlas.insertAdjacentHTML('beforeend',`<section id="cupDesk" aria-label="Three Silks Cup">
 <div id="cupTitle">${crest}<div><div class="caps" id="cupSeason"></div><h1>Three Silks Cup</h1></div></div>
 <div id="cupRiders" aria-label="Choose your rival"></div>
 <div id="cupPaper"><strong id="cupSpeaker"></strong><span id="cupNote"></span></div>
 <div id="cupCourses"></div>
 <div id="cupRules"></div>
 <div id="cupActions"><button id="cupBack">← All maps &amp; worlds</button><button id="cupStart"></button></div>
 <div id="cupKeepsakes"></div><div id="cupLetter"><span></span><button id="cupVisit"></button></div>
 </section>`)
 let selected=1,choosing=false
 function refresh(){
  const c=save.p.cup
  $('cupLink').textContent='Three Silks Cup · '+(c&&c.heats.length<3?'Resume against '+riders[c.rival].name+' · '+contracts.events[c.heats.length]:homecoming(save.p)&&c?.returnHorse===undefined?'A letter from Saltwind':'Valley championship')+' →'
 }
 function render(){
  const p=save.p,c=p.cup,r=riders[selected],round=choosing?0:c!.heats.length
  const total=c?score(c):{you:0,them:0,paired:0}
  $('cupDesk').style.setProperty('--silk',colour(selected))
  $('cupSeason').textContent=choosing?'Emerald Valley  /  Choose your rival':headline(c!)+'   ·   You '+total.you+'  /  '+r.name+' '+total.them
  $('cupRiders').hidden=!choosing
  $('cupRiders').innerHTML=riders.slice(1).map(({name,mount},i)=>'<button data-rival="'+(i+1)+'" style="--ink:'+colour(i+1)+'" aria-pressed="'+(selected===i+1)+'">'+portrait(RIVAL_PORTRAITS[i+1],'warm',38)+'<span>'+name+'<small>'+mount+'</small></span></button>').join('')
  $('cupSpeaker').innerHTML=portrait(RIVAL_PORTRAITS[selected],'warm',42)+'<span>'+r.name+' & '+r.mount+'  ·  '+r.style+'</span>'
  $('cupNote').textContent=note(p,selected,round)
  $('cupCourses').innerHTML=contracts.events.map((title,i)=>'<div class="'+(round===i?'upNext':'')+'"><img alt="" src="'+vistas[i]+'"><strong>'+title+'</strong><small></small></div>').join('')
  $('cupCourses').querySelectorAll('small').forEach((el,i)=>{
   const h=i<round?c!.heats[i]:undefined
   el.textContent=h?(h.paired?'◆ ':'')+p.names[h.horse]+'  '+(7-h.place)+' – '+(7-h.other):(i===round?'Next · ':'')+contracts.laps[i]+(contracts.laps[i]===1?' lap':' laps')
  })
  const edged=!!(c&&(c.gold&bit(selected)))
  $('cupRules').textContent=round===3?'You earned '+r.name+'’s silk. '+(edged?'Gold braid unlocked.':total.paired+'/2 paired heats for gold braid.')+' '+c!.wins+' wins · '+c!.ties+' shared · '+c!.runs+(c!.runs===1?' cup':' cups'):
   'First earns 6 points, last earns 1. Your finish sets both scores. Ties share the cup. Finish all three for '+r.name+'’s silk. After 80 m, canter within 4 m of each other for 4 seconds. Pair in two heats for gold braid.'
  $('cupStart').textContent=round===3?'Choose another rival →':(round?'Continue':'Race')+' · '+contracts.events[round]+' →'
  const rack=$('cupKeepsakes')
  rack.hidden=!c?.runs
  rack.innerHTML='Saddle silks '+riders.slice(1).map(({name},i)=>c&&(c.silks&bit(i+1))?'<button data-silk="'+(i+1)+'" aria-pressed="'+(c.wear===i+1)+'" style="--ink:'+colour(i+1)+'">'+(c.homes&bit(i+1)?'♥ ':'')+(c.gold&bit(i+1)?'◆ ':'')+(c.wear===i+1?'Remove ':'Wear ')+name+'’s</button>':'').join('')
  if(c?.runs){
   const hint=document.createElement('span')
   hint.textContent=c.wear?riders[c.wear].name+' will meet you at Oak Bridge on the way back from the mill.':'Wear a silk to ride the last stretch home with a friend.'
   rack.append(hint)
  }
  const visitable=homecoming(p)
  $('cupLetter').hidden=!c?.runs
  $('cupLetter').querySelector('span')!.textContent=c?.returnHorse!==undefined?'Nell tucked a map into your silk. “Hollowwood. When the roads fork, trust the puddles.”':
   visitable?'Kit tied a key into the hem. “Come to Saltwind. Leave the gate on the latch.”':
   p.saddle?.post!==3?'A green thread runs through the hem. Follow the old post road south from Moonfen to find Wren.':'Kit is watching for the light. Restore the lighthouse in Corsair’s Paradise.'
  $('cupVisit').hidden=!visitable
  $('cupVisit').textContent=c?.returnHorse===undefined?'Ride to Saltwind →':'Visit Nell & Wren →'
 }
 function back(){atlas.classList.remove('cupOpen');refresh()}
 function open(){
  selected=save.p.cup?.rival??1;choosing=!save.p.cup
  atlas.classList.add('cupOpen');render();atlas.scrollTop=0
  $('cupStart').focus({preventScroll:true})
 }
 $('cupRiders').onclick=e=>{
  const id=(e.target as HTMLElement).closest('button')?.dataset.rival
  if(id){selected=+id;render();$('cupRiders').querySelector<HTMLButtonElement>('[aria-pressed=true]')!.focus()}
 }
 $('cupKeepsakes').onclick=e=>{
  const id=(e.target as HTMLElement).closest('button')?.dataset.silk
  if(!id)return
  save.change(p=>{p.cup!.wear=p.cup!.wear===+id?0:+id});render()
 }
 $('cupStart').onclick=()=>{
  if(!choosing&&save.p.cup?.heats.length===3){choosing=true;render();atlas.scrollTop=0;return}
  if(choosing&&!save.change(p=>signUp(p,selected)))return
  back();start(save.p.cup!.heats.length)
 }
 $('cupLink').onclick=open
 $('cupBack').onclick=()=>{back();$('cupLink').focus()}
 $('cupVisit').onclick=()=>{back();visit()}
 atlas.addEventListener('close',()=>{if(!atlas.hasAttribute('open'))back()})
 refresh()
 return {open,refresh}
}
