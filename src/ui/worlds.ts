import vistaCup from './assets/vista-cup.webp'
import vistaJungle from './assets/vista-jungle.webp'
import vistaNia from './assets/vista-nia.webp'
import vistaCoast from './assets/vista-coast.webp'
import vistaBeacon from './assets/vista-beacon.webp'
import vistaBells from './assets/vista-bells.webp'
import vistaHollow from './assets/vista-hollow.webp'
import vistaSun from './assets/vista-sun.webp'
import vistaRain from './assets/vista-rain.webp'
import type {Save} from '../progress/save.ts'
import type {Profile} from '../progress/profile.ts'
import {riders} from '../race/opponent.ts'
import {contracts} from '../race/course.ts'
import {count} from '../jungle/expedition.ts'
import {homecoming} from '../progress/cup.ts'
import {stopwatch} from './sprint.ts'
import {$} from './ride.ts'

export const subVistas={
 cup:vistaCup,
 jungle:vistaJungle,
 nia:vistaNia,
 coast:vistaCoast,
 beacon:vistaBeacon,
 bells:vistaBells,
 hollow:vistaHollow,
 sun:vistaSun,
 rain:vistaRain
}

export type WorldId='cup'|'jungle'|'coast'|'hollow'|'sun'

export interface SubPreview{
 title:string
 kind:string
 summary:string
 vista:string
}

export interface WorldSpec{
 id:WorldId
 buttonId:string
 category:'race'|'story'
 typeTag:string
 title:string
 kind:string
 cardSummary:string
 summary:string
 vista:string
 accent:string
 svg:string
 progress:(p:Profile)=>string
 chips:(p:Profile)=>string[]
 actionLabel:(p:Profile)=>string
 subs:SubPreview[]
}

const clockText=(ticks:number)=>{
 const s=Math.round(ticks/60*10)/10
 const m=Math.floor(s/60)
 return (m?m+':':'')+(m?String(Math.floor(s%60)).padStart(2,'0'):Math.floor(s%60))+'.'+Math.round(s*10)%10+(m?'':' s')
}

export const WORLDS:WorldSpec[]=[
 {
  id:'cup',
  buttonId:'cupLink',
  category:'race',
  typeTag:'Championship · 3 Heats',
  title:'Three Silks Cup',
  kind:'3 Valley courses · 1 rival series',
  cardSummary:'Race one rival across all three courses for their silk',
  summary:'Choose one of five Valley rivals and compete across Red Sail Sprint, Two Banks, and Millwheel. Canter close beside your rival for 4 seconds to unlock paired gold braid, win their saddle silk, and follow the thread toward Saltwind.',
  vista:vistaCup,
  accent:'#f0a968',
  svg:`<svg viewBox="0 0 220 150" aria-hidden="true">
   <path d="M22 104Q64 26 110 74T198 44" fill="none" stroke="#f0a968" stroke-width="5.5" stroke-linecap="round"/>
   <path d="M40 120C95 96 140 124 185 88" fill="none" stroke="#ffd88b" stroke-width="3.5" stroke-dasharray="6 5" stroke-linecap="round"/>
   <circle cx="110" cy="74" r="14" fill="#182f2b" stroke="#ffd88b" stroke-width="3"/>
   <path d="M110 64L115 74L110 84L105 74Z" fill="#f0a968"/>
  </svg>`,
  progress:p=>{
   const c=p.cup
   if(!c)return '5 rivals · 3-heat cup series'
   if(c.heats.length<3)return 'Active: '+riders[c.rival].name+' · Heat '+(c.heats.length+1)+'/3'
   return c.runs+' '+(c.runs===1?'cup finished':'cups finished')+' · '+c.wins+' won'
  },
  chips:p=>{
   const c=p.cup
   return [
    '3 races in sequence',
    'Unlocks wearable silks',
    c?c.wins+' wins · '+c.ties+' shared':'First earns 6 pts'
   ]
  },
  actionLabel:p=>{
   const c=p.cup
   return c&&c.heats.length<3?'Resume Cup ('+contracts.events[c.heats.length]+') →':'Open Cup Desk →'
  },
  subs:[]
 },
 {
  id:'jungle',
  buttonId:'jungleTravel',
  category:'story',
  typeTag:'Story & Free Roam',
  title:'The Forgotten Jungle',
  kind:'9.44 km² canopy · 14 stories · Nia’s Duel',
  cardSummary:'Waterfall ruins, outer trails, Wren & Nia’s Delivery',
  summary:'Leave the race track behind to roam a misty rainforest filled with stone guardians, rope bridges, secret arches, and outer rim adventures. Track clues with your compass pin, guide Wren back to Saltwind, and challenge Nia on the eastern delivery trail.',
  vista:vistaJungle,
  accent:'#6de0bd',
  svg:`<svg viewBox="0 0 220 150" aria-hidden="true">
   <rect x="26" y="18" width="168" height="114" rx="16" fill="none" stroke="#6de0bd" stroke-width="3.5" opacity=".55"/>
   <path d="M36 92Q82 40 112 76T186 58M110 24V128M34 62Q98 78 184 96" fill="none" stroke="#ffd88b" stroke-width="4" stroke-linecap="round"/>
   <circle cx="110" cy="76" r="8" fill="#132d29" stroke="#6de0bd" stroke-width="3"/>
   <circle cx="164" cy="110" r="6" fill="#ff986e"/>
  </svg>`,
  progress:p=>{
   const stories=count(p.jungle.done),stars=count(p.jungle.stars??0)
   return stories+' / 14 stories · '+stars+' / 4 outer stars'
  },
  chips:p=>[
   'Free roam + Field map pin',
   p.delivery?'Nia’s Delivery ✓':'Nia’s Last Delivery east of Moonfen',
   p.saddle?.post===3?'Wren at Saltwind ✓':'Find Wren west of Moonfen'
  ],
  actionLabel:()=>'Enter Jungle →',
  subs:[
   {title:'Rainforest Roam',kind:'Free Roam · 14 Stories',summary:'Explore Veilwood Falls, ancient camps, rope bridges, and 4 rim outposts at your own pace.',vista:vistaJungle},
   {title:'Nia’s Delivery',kind:'Outer Post · 1.08 km',summary:'Discover Reedwatch east of Moonfen to practice bends or race Nia & Sorrel through canopy gates.',vista:vistaNia}
  ]
 },
 {
  id:'coast',
  buttonId:'coastTravel',
  category:'story',
  typeTag:'Tidal Story + 3 Trials',
  title:'Corsair’s Paradise',
  kind:'Changing tides · 2 Beacon races · Sounding Road',
  cardSummary:'Shifting harbor tides, Beacon Run & underwater bells',
  summary:'Investigate the wrecked tall ship Daybreak across a coastal bay where ringing the lookout bell shifts the water level. Cross exposed sand at low tide or high-water floating piers, race the lighthouse beam in Beacon Run, or wade Underwater Bells with Tidewalker.',
  vista:vistaCoast,
  accent:'#7be2de',
  svg:`<svg viewBox="0 0 220 150" aria-hidden="true">
   <path d="M26 112Q78 96 108 66T194 42" fill="none" stroke="#ffe1a3" stroke-width="4.5" stroke-linecap="round"/>
   <path d="M26 112Q62 42 132 34T194 42" fill="none" stroke="#ff9576" stroke-width="4" stroke-dasharray="6 4" stroke-linecap="round"/>
   <circle cx="54" cy="96" r="6" fill="#ffd88b"/><circle cx="186" cy="42" r="7" fill="#7be2de"/>
  </svg>`,
  progress:p=>{
   const c=p.coast
   if(!c)return 'Unvisited · 2 tide paths + 3 trials'
   const bells=c.bells??0
   return (c.lit!==undefined?'Beacon relit ✓':c.marks?'Halfway through clues':'Low/high tide puzzle')+' · '+bells+'/4 cove bells'
  },
  chips:p=>{
   const c=p.coast
   return [
    'Switch tides at Bell Lookout',
    c?.beach||c?.ridge?'Beacon best '+(c.beach?clockText(c.beach):clockText(c.ridge!)):'2 Beacon Run time trials',
    c?.heard?'Sounding Road answered':'Includes Underwater Bells on Tidewalker'
   ]
  },
  actionLabel:()=>'Sail to Coast →',
  subs:[
   {title:'Tidal Bay',kind:'Two Tide Paths',summary:'Switch between low tide and high tide to uncover Captain & Keeper logs at the Daybreak wreck.',vista:vistaCoast},
   {title:'Beacon Run',kind:'Sand & Ridge Trials',summary:'Race the sweeping golden lighthouse beam across low-water wreck sand or high-water ridge gates.',vista:vistaBeacon},
   {title:'Sounding Road',kind:'Underwater Bells',summary:'Wade glowing underwater stepping stones in twilight cove water to wake four submerged bells.',vista:vistaBells}
  ]
 },
 {
  id:'hollow',
  buttonId:'woodTravel',
  category:'story',
  typeTag:'Night Story + Pursuit',
  title:'Hollowwood',
  kind:'Moonlit reflections · 3 fork pools · Pursuit race',
  cardSummary:'Follow water reflections through haunted dark-wood forks',
  summary:'Follow Nell’s old post road beneath a starlit canopy where still mirror pools reveal which arched path leads to truth—and which hides a keepsake. Halt between the lamps to read the reflection, awaken Saint Orra’s bell, and unlock the Midnight Pursuit rail race.',
  vista:vistaHollow,
  accent:'#b9a8ff',
  svg:`<svg viewBox="0 0 220 150" aria-hidden="true">
   <path d="M110 132V112Q62 96 110 78Q158 96 110 112M110 78Q62 60 110 42Q158 60 110 78M110 42V20" fill="none" stroke="#b9a8ff" stroke-width="4" stroke-linecap="round"/>
   <circle cx="110" cy="112" r="5.5" fill="#ffd88b"/><circle cx="110" cy="78" r="5.5" fill="#ffd88b"/><circle cx="110" cy="42" r="5.5" fill="#ffd88b"/>
  </svg>`,
  progress:p=>{
   const w=p.wood
   if(!w)return 'Unvisited · 3 crossings + Pursuit'
   if(w.partner!==undefined)return 'Abbey answered · '+(w.best?stopwatch(w.best):'Midnight Pursuit open')
   return w.step+' / 3 bells passed'
  },
  chips:p=>{
   const w=p.wood
   return [
    'Water reflections reveal path',
    '3 optional keepsake detours',
    w?.partner!==undefined?'Unlocks Bonewalker coat':'Unlocks Midnight Pursuit'
   ]
  },
  actionLabel:()=>'Enter Hollowwood →',
  subs:[
   {title:'Nell’s Ghost Roads',kind:'3 Reflected Crossing Pools',summary:'Pause before each mist-shrouded mirror pool and watch the reflected rider to choose the true fork.',vista:vistaHollow}
  ]
 },
 {
  id:'sun',
  buttonId:'sunTravel',
  category:'story',
  typeTag:'Desert Story + Aqueduct',
  title:'Kingdom of the Lost Sun',
  kind:'1.35 km caravan · Dust storm · The Rain Below',
  cardSummary:'Sundial shelters, canyon storm & glowing aqueduct race',
  summary:'Cross warm desert canyons from awning to awning, timing calls as moving sundial shadows meet gold marks. Ride beside Pharaoh’s Stallion through blowing sand to Table of Stars, replay Evening Duet, and descend into the subterranean sluice race of The Rain Below.',
  vista:vistaSun,
  accent:'#ffbf6c',
  svg:`<svg viewBox="0 0 220 150" aria-hidden="true">
   <path d="M52 130Q96 104 72 82T134 52T106 20" fill="none" stroke="#ffbf6c" stroke-width="5" stroke-linecap="round"/>
   <path d="M72 82Q126 92 146 72M134 52Q174 58 176 34" fill="none" stroke="#63d6cf" stroke-width="3.5" stroke-dasharray="5 4" stroke-linecap="round"/>
   <circle cx="52" cy="130" r="6" fill="#fff2d4"/><circle cx="106" cy="20" r="7" fill="#ffbf6c"/>
  </svg>`,
  progress:p=>{
   const s=p.sun
   if(!s)return 'Unvisited · 3 sundials + Rain Below'
   if(s.step>=5)return 'Supper shared · '+(s.rain?.best?s.rain.best.toFixed(1)+'s Rain Below':'Evening Duet & Rain Below')
   return Math.min(3,s.step)+' / 3 sundials · '+([0,1,2].filter(i=>(s.letters&1<<i)).length)+'/3 letters'
  },
  chips:p=>{
   const s=p.sun
   return [
    'Sun-clock timing calls',
    'Includes The Rain Below water race',
    s?.step===5?'Evening Duet unlocked':'Links with Brinewick vault'
   ]
  },
  actionLabel:()=>'Ride Lost Sun →',
  subs:[
   {title:'The Caravan Road',kind:'Sundial Shelters & Stallion',summary:'Halt beneath striped awnings, match moving shadows, and travel with Pharaoh’s Stallion.',vista:vistaSun},
   {title:'The Rain Below',kind:'Underground Water Race',summary:'Open the hidden dry well beneath the canyon to solve the sluice chimes and race the flowing aqueduct.',vista:vistaRain}
  ]
 }
]

export interface WorldCardMount{
 refresh:(p:Profile)=>void
 getSpec:(id:string)=>WorldSpec|undefined
 setFilter:(filter:'all'|'race'|'story')=>void
}

export function mountWorldCards(save:Save,previewWorld:(spec:WorldSpec)=>void):WorldCardMount{
 const cupMount=$('cupMount'),cards=$('worldCards'),storiesGroup=$('storiesGroup'),filters=$('worldFilters')
 storiesGroup.hidden=false
 filters.hidden=false

 function cardHtml(spec:WorldSpec,btnText:string){
  const badgeColor=spec.category==='race'?'badgeRace':'badgeStory'
  return `<article class="worldCard" data-world="${spec.id}" data-category="${spec.category}" style="--accent:${spec.accent}">
   <div class="courseHead">
    <img class="courseThumb" src="${spec.vista}" alt="" loading="eager">
    <div class="courseInfo">
     <div class="cardTop"><span class="typePill ${badgeColor}">${spec.typeTag}</span></div>
     <strong>${spec.title}</strong>
     <small class="courseScene">${spec.cardSummary}</small>
     <small class="worldProg" id="prog-${spec.id}"></small>
    </div>
    <div class="courseTrack">${spec.svg}</div>
   </div>
   <div class="worldActions">
    <button id="${spec.buttonId}" class="forestBtn">${btnText}</button>
   </div>
  </article>`
 }

 const cupSpec=WORLDS[0]
 const c0=save.p.cup
 const cupLabel='Three Silks Cup · '+(c0&&c0.heats.length<3?'Resume against '+riders[c0.rival].name+' · '+contracts.events[c0.heats.length]:homecoming(save.p)&&c0?.returnHorse===undefined?'A letter from Saltwind':'Valley championship')+' →'
 cupMount.innerHTML=cardHtml(cupSpec,cupLabel)
 cards.innerHTML=WORLDS.slice(1).map(s=>cardHtml(s,s.actionLabel(save.p))).join('')

 function wire(container:HTMLElement){
  container.addEventListener('pointerover',e=>{
   if(e.pointerType==='touch')return
   const card=(e.target as HTMLElement).closest<HTMLElement>('article[data-world]')
   const spec=card&&WORLDS.find(w=>w.id===card.dataset.world)
   if(spec)previewWorld(spec)
  })
  container.addEventListener('focusin',e=>{
   const card=(e.target as HTMLElement).closest<HTMLElement>('article[data-world]')
   const spec=card&&WORLDS.find(w=>w.id===card.dataset.world)
   if(spec)previewWorld(spec)
  })
  container.addEventListener('click',e=>{
   if((e.target as HTMLElement).closest('button'))return
   const card=(e.target as HTMLElement).closest<HTMLElement>('article[data-world]')
   const spec=card&&WORLDS.find(w=>w.id===card.dataset.world)
   if(spec)previewWorld(spec)
  })
 }
 wire(cupMount)
 wire(cards)

 function refresh(p:Profile){
  for(const spec of WORLDS){
   const prog=document.getElementById('prog-'+spec.id)
   if(prog)prog.textContent=spec.progress(p)
   if(spec.id!=='cup'){
    const btn=document.getElementById(spec.buttonId)
    if(btn)btn.textContent=spec.actionLabel(p)
   }
  }
 }

 function setFilter(filter:'all'|'race'|'story'){
  for(const btn of filters.querySelectorAll<HTMLButtonElement>('[data-filter]')){
   btn.setAttribute('aria-pressed',String(btn.dataset.filter===filter))
  }
  const raceGroup=$('racesGroup'),storyGroup=$('storiesGroup')
  raceGroup.hidden=filter==='story'
  storyGroup.hidden=filter==='race'
 }

 filters.onclick=e=>{
  const btn=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-filter]')
  if(!btn)return
  const f=btn.dataset.filter as 'all'|'race'|'story'
  setFilter(f)
  if(f==='story')previewWorld(WORLDS[1])
 }

 refresh(save.p)
 return {
  refresh,
  getSpec:(id:string)=>WORLDS.find(w=>w.id===id),
  setFilter
 }
}
