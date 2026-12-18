import {$,setWaypointArrow} from '../ui/ride.ts'
import {subVistas} from '../ui/worlds.ts'
import {keyName,usesTouch} from '../ui/options.ts'
import type {RideState} from '../ride/horse.ts'
import {titles,clockText,lightTime,echoes,type Ride} from './watch.ts'
import {routes,type Voyage} from './voyage.ts'
import './chart.css'

const title='Corsair’s Paradise'
const ink=(id:string,text:string)=>{if($(id).textContent!==text)$(id).textContent=text}
const plot=(x:number,s:number)=>[44+s*.84,237+x*.78]
const line=(road:number[][])=>road.map(([x,s])=>plot(x,s).join(',')).join(' ')
const letters=[
 '“I saw the keeper wheel his lantern away. By morning my Daybreak lay open on the reef.” A rubbing of the nameplate is pinned to the captain’s accusation.',
 'Inside the hull, the letters match. DAYBREAK. Below them someone scratched a little sun with one short ray. A child’s tally runs along the keel. Twelve horses. Thirteen sets of prints. The last set is no bigger than a sea biscuit.',
 'The captain’s last line is in pencil. “I put her on the sand myself. Dropped the stern gate. He turned the light inland so the horses could find the hill above the flood. In that beam I saw a foal swimming after them. I owe that man an apology.”',
 'Nell’s reply came tied to a green ribbon. “I took the oars, Kit. Found the keeper at the fourth lamp, up in the old signal house. He’s been walking the headland every night, counting the horses. Tonight I made him come inside.”'
]
function skiffNote(v:Voyage){
 const id=v.book.skiff!
 const familiar=v.save.p.saddle?.post===3&&v.save.p.saddle.partner===id
 return v.save.p.names[id]+(familiar?' knew that green ribbon before you did.':' found a green ribbon under the stern seat.')+' Inside the knot, in tiny stitches, “If I forget the way in fog, tap twice. She’ll call me home.”'
}
function note(v:Voyage){
 const p=v.save.p,book=v.book
 const pages=[letters[0]]
 if(book.marks&1)pages.push(letters[1])
 if(book.marks&2)pages.push(letters[2])
 if(p.saddle?.post===3&&p.delivery)pages.push('Under the joined sketch, the keeper’s hand reads “Foals first.”'+(v.complete?' Nia has folded the corner twice. Inside, a single word. “Sorrel.”':''))
 else if(p.saddle?.post===3)pages.push('Nell’s half of the drawing fits the coastline. Wren’s green ribbon still holds the fold.')
 else if(p.delivery)pages.push('Nia folded this corner twice. Her half of the drawing shows a light on the headland.')
 if(p.delivery?.lens)pages.push('Through the glass from Reedwatch you can see a pair of oars.')
 if(p.homeRail?.lantern!==undefined)pages.push('One short ray. The brass sun from Oak Bridge bears the same mark.')
 if(book.skiff!==undefined)pages.push(skiffNote(v))
 if(v.done){
  pages.unshift(letters[3], '“Leave the yard gate on the latch. I want Wren to hear my boots on the stones before she sees me.”')
  if(p.delivery)pages.splice(2,0,'“And Nia, I got your letter. You kept the lamp burning. That’s how he found his way to you.”')
  pages.splice(2,0,p.names[book.lit!]+' brought the light home. The glass hangs at Stable Rise. Watch for two flashes west of Oak Bridge.')
 }
 return pages
}

export function seaChart(game:HTMLElement,enter:()=>void,leave:()=>void,close:()=>void,place:(post:number)=>void,act:()=>void,select:(mode?:Ride,resume?:boolean)=>void){
 if(!$('coastTravel'))$('worldCards').insertAdjacentHTML('beforeend','<button id="coastTravel" class="forestBtn">Corsair’s Paradise · The lighthouse under the sea →</button>')
 $('atlas').insertAdjacentHTML('beforeend',`
 <section id="seaChart">
  <article><div id="waterline" class="caps"></div><h1>Corsair’s Paradise</h1>
  <svg viewBox="0 0 606 338" role="img" aria-label="Brinewick to the west ridge, Daybreak and lantern yard. North is right.">
   <defs><linearGradient id="wash" x2=".3" y2="1"><stop stop-color="#153740"/><stop offset="1" stop-color="#287777"/></linearGradient></defs>
   <rect width="606" height="338" fill="url(#wash)"/>
   <path d="M8 35 Q230 -7 465 22 L555 19 Q599 75 588 221 T492 278 Q440 270 383 216 Q300 170 177 205 Q143 209 127 263 Q101 312 32 284 Z" fill="#918758" stroke="#cbab6b" stroke-width="7"/>
   <g fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M44 237H99" stroke="#ffe1a3"/>
    <polyline points="${line(routes.upper)}" stroke="#fcd48b"/>
    <polyline points="${line(routes.sand)}" stroke="#ffe1a3" id="sandLine"/>
    <polyline points="${line(routes.cliff)}" stroke="#ff9375" id="cliffLine"/>
   </g>
   <g fill="#ffce73" stroke="#432a22" stroke-width="3"><circle cx="44" cy="237" r="6"/><circle cx="99" cy="237" r="6"/><circle cx="528" cy="237" r="7"/><path d="M264 256q32 25 67 0zM295 252v-31l24 31z"/></g>
   <g font-family="Georgia" font-size="19" font-weight="bold" stroke="#172e32" stroke-width="4" fill="#fff1ca" paint-order="stroke">
    <text x="14" y="266">Port</text><text x="60" y="217">Lookout</text><text x="221" y="109">Lantern Ridge</text>
    <text x="250" y="298">Daybreak</text><text x="428" y="212">Beacon</text><text x="519" y="317">N →</text>
   </g><polyline id="raceLine" fill="none" stroke="#7affef" stroke-width="5" stroke-dasharray="6 4"/>
   <circle id="riderPin" r="7" fill="#bd3525" stroke="white" stroke-width="3"/>
  </svg>
  <p id="tideGuide"></p>
  <div id="coastTrips">
   <div class="subTripCard">
    <img src="${subVistas.beacon}" alt="">
    <div class="subTripBody"><div class="caps">Beacon Run · Beat the moving light</div><div class="racePair"><button id="beachRun" class="forestBtn">Sand</button><button id="ridgeRun" class="forestBtn">Ridge</button></div></div>
   </div>
   <div class="subTripCard">
    <img src="${subVistas.bells}" alt="">
    <div class="subTripBody"><div class="caps">Underwater bells · Tidewalker</div><button id="bellTrail" class="forestBtn"></button></div>
   </div>
  </div>
  <div id="tripControls" hidden>
   <button class="forestBtn" id="retryWatch"></button>
   <button class="forestBtn" id="endWatch">End ride · Return to the coast</button>
  </div>
  <button id="fortTrip" class="forestBtn" hidden>Visit Brinewick Fort · Saddle vault</button>
  <button id="returnFork" class="forestBtn">Ride from the lookout</button>
  <button id="coastGuide" class="forestBtn"></button>
  </article>
  <article><div class="regionBanner"><img src="${subVistas.coast}" alt=""><div><b>Tidal Mystery · Two Routes</b><small>Inspect Bell Lookout to switch low sand &amp; high floating pier.</small></div></div>
  <div class="caps" id="paperTitle">The lighthouse under the sea</div><h2 id="bayChapter"></h2>
  <div id="shipsPapers"></div>
  <button id="foldSea" class="forestBtn">Continue riding</button>
  <button id="backValley" class="forestBtn">Return to Emerald Valley</button></article>
 </section>`)
 game.insertAdjacentHTML('beforeend','<div id="watchHud" hidden><strong></strong><span></span></div><button class="forestBtn" id="bayAction" hidden></button>')
 $('coastTravel').onclick=enter;$('backValley').onclick=leave;$('foldSea').onclick=close
 $('bayAction').onclick=act
 $('beachRun').onclick=()=>select('beach')
 $('ridgeRun').onclick=()=>select('ridge')
 $('bellTrail').onclick=()=>select('bells')
 $('endWatch').onclick=()=>select()
 $('returnFork').onclick=()=>{close();place(1)}
 function mode(on:boolean){
  game.classList.toggle('coasting',on)
  $('bayAction').hidden=$('watchHud').hidden=true
  if(!on)return
  $('atlas').setAttribute('aria-label','Corsair’s Paradise sea chart')
  game.querySelector('header .caps')!.textContent=title
  $('valleyMap').querySelector('span')!.textContent='Sea chart'
  $('settings').querySelector('.caps')!.textContent='Wildrein / '+title
  $('ridePage').querySelector('p')!.textContent='Stop at the brass bell to change tide. Ride through the wreck at low water or take the red flags to the floating pier at high water. Open the sea chart to return.'
 }
 function open(v:Voyage,h:RideState,inspect=false){
  const [x,y]=plot(h.x,-h.z),high=v.ground.high,w=v.watch
  $('fortTrip').hidden=!!w||v.save.p.sun?.step!==5
  $('fortTrip').onclick=()=>{close();place(-1)}
  $('coastTrips').hidden=!!w||inspect
  $('tripControls').hidden=!w
  $('raceLine').setAttribute('points',w?line(w.road.path.map(p=>[p.x,-p.z])):'')
  for(const key of ['beach','ridge'] as const){
   const best=v.book[key]
   ink(key+'Run',(key==='beach'?'Sand · Low':'Ridge · High')+'\n'+(best?'Best '+clockText(best):'Light '+clockText(lightTime[key])))
  }
  const name=v.save.p.names[3],n=v.book.bells??0
  ink('bellTrail',(n===5?'Revisit the cove':n?'Resume · '+n+'/4 bells':'Underwater bells')+' · '+(v.save.p.owned.includes(3)?name:'Borrow '+name))
  ink('paperTitle',w?'Keeper’s log':'The lighthouse under the sea')
  ink('foldSea',w?'Resume ride':'Continue riding')
  $('riderPin').setAttribute('cx',String(x));$('riderPin').setAttribute('cy',String(y))
  $('sandLine').style.opacity=high?'.17':'1';$('cliffLine').style.opacity=high?'1':'.17'
  ink('waterline',high?'High water   /   Floating pier open':'Low water   /   Sand crossing open')
  ink('tideGuide',v.save.warning||(v.done?'The ridge stays dry at either tide. Ride free.':v.complete?'Follow the amber lamps along the western ridge. Ride through the three golden shutters in order.':v.taken?'Return to the lookout. Stop beside the bell and change the tide.':high?'Take the left fork. Follow red pennants to the pier and stop at the ship’s wheel.':'Take the right fork onto the sand. Keep left of the spar. Stop halfway through the hull.'))
  $('returnFork').hidden=v.book.post===0&&!v.book.marks&&v.book.skiff===undefined
  ink('coastGuide',v.free?'Follow the trail':'Ride freely')
  $('coastGuide').hidden=v.done||!v.save.p.settings.assist
  $('coastGuide').onclick=()=>{v.free=!v.free;close()}
  ink('bayChapter',v.done?'A letter for Kit':v.complete?'A light for home':high?'The cabin above':'The name below')
  const paper=$('shipsPapers')
  paper.replaceChildren()
  function add(s:string){
   const p=document.createElement('p');p.textContent=s;paper.append(p)
  }
  if(w){
   $('returnFork').hidden=$('coastGuide').hidden=true
   ink('waterline',(high?'High tide':'Low tide')+' · Locked for this ride')
   ink('bayChapter',titles[w.mode])
   ink('retryWatch',w.trail?'Start from the first bell':'Race again')
   $('retryWatch').onclick=()=>select(w.mode,false)
   ink('tideGuide',v.save.warning||(w.trail?'Follow the blue stones. Stand still beside each bell to hear its name.':'Cross the flags in order. Sprint on the straights. Gold marks the light, green marks your next gate.'))
   if(w.trail){
    add('“When a foal went missing, we rang a bell under the water. The sound travelled farther than a shout.” — The keeper')
    for(let i=0;i<w.next;i++)add(echoes[i])
    if(w.result&&v.book.heard&&v.save.p.wood?.partner!==undefined)add('The name on the bell is Morrow. Nell says the little girl on the roof still hears her coming up the steps.')
    else if(w.result)add(v.book.heard?'The mare answered '+name+' twice. Kit has put a second halter beside Wren’s. Who left the old one here?':'Call from the overlook. Someone is still listening.')
    if(!v.save.p.owned.includes(3))add(name+' is on loan. '+v.save.p.names[v.save.p.mount]+' will be waiting when you return.')
   }else{
    add('“We used to race the lamp home. The slowest one had to oil the chain. I can still smell it on my gloves.” — Nell')
    add('Light '+clockText(w.limit)+' · '+Math.round(w.road.length)+' m · '+w.road.gates.length+' gates')
    if(w.result)add(v.save.p.names[v.mount]+' · '+w.result)
    if(v.book[w.mode])add('Personal best · '+clockText(v.book[w.mode]!))
   }
   paper.scrollTop=0
   return
  }
  if(inspect&&v.atFort(h)){
   ink('bayChapter','The saddle vault')
   const dress=()=>{
    paper.replaceChildren()
    add('Under the lapis saddle cloth is a snow flower pressed flat in a letter. “Find me on the winter post. — A.”')
    add('Nell · “Mum always signed her name in full. Who is A?”')
    const button=document.createElement('button')
    button.className='forestBtn';button.id='sunWear'
    button.textContent=v.save.p.sun!.wear?'Put the sun cloth away':'Wear the sun cloth'
    button.onclick=()=>{v.save.change(p=>{p.sun!.wear=!p.sun!.wear});close()}
    paper.append(button)
   }
   if(v.save.p.sun!.vault)dress()
   else{
    add('Nell’s key fits. Which mark held the last shadow in the Singing Cut?')
    const clue=document.createElement('p')
    for(const mark of ['Feather','Sun','Wing']){
     const button=document.createElement('button')
     button.className='forestBtn';button.id='dial'+mark;button.textContent=mark
     button.onclick=()=>{
      if(mark!=='Wing'){clue.textContent='The lock clicks back. The last shadow leaned right, like a wing.';return}
      v.save.change(p=>{p.sun!.vault=true;p.sun!.wear=true});dress()
     }
     paper.append(button)
    }
    paper.append(clue)
   }
  }else if(inspect&&v.atBoat(h)&&v.book.skiff!==undefined){
   ink('bayChapter','Two taps in fog')
   add(skiffNote(v))
   add('The brass ring knocks twice against the gunwale. For a moment you can almost hear a mare answering from Saltwind.')
   if(v.book.skiff!==v.save.p.mount)add(v.save.p.names[v.save.p.mount]+' listens beside you. The knot is still holding.')
  }else if(inspect&&!v.taken&&v.atClue(h)){
   if(!v.book.marks)add(letters[0])
   add(high?'A sun is cut into the wheel. Turn its short ray toward the signal house on the western ridge.':'The captain’s rubbing reads KAERBYAD. Turn the paper to match the name on the brass.')
   paper.insertAdjacentHTML('beforeend','<div id="crest"></div><button id="adjust" class="forestBtn"></button><button id="acceptMark" class="forestBtn"></button>')
   let turn=0
   function paint(){
    ink('crest',high?'☀ ➤':'DAYBREAK')
    $('crest').style.transform=high?'rotate('+turn*90+'deg)':'scaleX('+(turn?1:-1)+')'
    ink('adjust',high?'Turn wheel · '+['East','South','West','North'][turn]:'Turn the rubbing over')
    ink('acceptMark',high?'Align with tower':'Check the name')
   }
   paint()
   $('adjust').onclick=()=>{turn=(turn+1)%(high?4:2);paint()}
   $('acceptMark').onclick=()=>{
    if(turn!==(high?2:1)){ink('acceptMark',high?'Try pointing west ←':'The letters still run backwards');return}
    if(v.discover(h))open(v,h)
   }
  }else{
   for(const s of note(v))add(s)
   paper.scrollTop=0
  }
 }
 function action(v:Voyage,h:RideState){
  if(v.watch){
   if(v.watch.result)return v.watch.trail&&!v.book.heard?'Call across the cove':'Open keeper’s log'
   return ''
  }
  if(!h.grounded||Math.abs(h.speed)>2)return ''
  if(v.atFort(h))return v.save.p.sun!.vault?'Change sun cloth':'Read the sundial'
  if(v.atBoat(h))return v.book.skiff===undefined?'Inspect the skiff':'Read the ribbon'
  if(!v.done&&h.z> -16&&!v.book.marks)return 'Read the accusation'
  if(v.atFork(h))return v.book.high?'Wait for low tide':'Wait for high tide'
  if(v.atClue(h)&&!v.taken)return v.book.high?'Inspect the log':'Read the brass'
  if(v.done&&h.z< -562)return 'Read Nell’s reply'
  if(v.taken&&!v.done&&v.atClue(h))return 'Return to lookout'
  return ''
 }
 function draw(v:Voyage,h:RideState){
  const q=v.target(h),a=action(v,h),s=-h.z
  $('bayAction').hidden=!a
  if(a)ink('bayAction',a+(usesTouch()?'':' · '+keyName('KeyE')))
  const w=v.watch
  $('watchHud').hidden=!w
  if(w){
   const goal=w.aim,trail=w.trail
   setWaypointArrow(goal?Math.atan2(goal.x-h.x,h.z-goal.z)-h.yaw:null)
   const dist=w.gate?Math.round(Math.hypot(h.x-w.gate.x,h.z-w.gate.z)):0
   ink('distance',w.result?'Home':dist+' m')
   ink('destination',trail?w.next>=4?'The Listening Pool':'The Sounding Road':w.mode==='beach'?'Beacon Run · Sand':'Beacon Run · Ridge')
   const main=trail?v.save.p.names[3]:clockText(w.ticks)
   const detail=trail?Math.min(w.next,4)+' / 4 bells':w.next+' / '+w.road.gates.length+' gates · '+(w.lead>=0?'Ahead ':'Behind ')+Math.abs(Math.round(w.lead))+' m'
   const panel=$('watchHud')
   if(panel.firstElementChild!.textContent!==main)panel.firstElementChild!.textContent=main
   if(panel.lastElementChild!.textContent!==detail)panel.lastElementChild!.textContent=detail
   let hint=''
   if(trail){
    if(w.result)hint=v.book.heard&&v.save.p.wood?.partner!==undefined?'Morrow answers twice. The bell has a name again.':v.book.heard?'Two calls from the far shore. Kit will need another halter.':'A green halter on the stones. Call to the mare.'
    else if(w.wait)hint='Listening · '+Math.round(w.wait/78*100)+'%'
    else if(w.next&&w.ticks-w.split<264)hint=echoes[w.next-1]
    else if(w.next===4)hint='Follow the wet prints up to the pool'
    else hint=dist<12?'Be still by the bell':'Follow the blue stones · Rest at each submerged bell'
   }else{
    hint=w.result||(w.count===180?'Hold forward to start · Beat '+clockText(w.limit):w.count?String(Math.ceil(w.count/60)):w.missed?'Missed flag · Turn back and cross from the other side':w.ticks<100?'Go!':w.split&&w.ticks-w.split<105?'Gate '+w.next+' · '+Math.abs(w.passed).toFixed(1)+' s '+(w.passed>=0?'ahead':'behind'):w.mode==='beach'&&s>154&&s<198?'Spar · Jump or stay left':'')
   }
   ink('toast',hint)
   return
  }
  ink('destination',v.atFort(h)?'Brinewick Fort':s<47?'Brinewick':s<84?'Bell Lookout':s>487?'Lantern Yard':h.x< -78?'Lantern Ridge':h.x< -35?'Red Pennant Bluff':s>263&&s<336?'Daybreak':'The Drowned Road')
  setWaypointArrow(q?Math.atan2(q[0]-h.x,h.z+q[1])-h.yaw:null)
  ink('distance',v.atFort(h)?'':v.book.high?'High tide':'Low tide')
  let hint=''
  if(v.atFort(h))hint=v.save.p.sun!.vault?'The lid lifts · A snow flower in the lining':'Nell’s key turns · Read the fort sundial'
  else if(v.atBoat(h,22))hint=v.book.skiff===undefined?'Something green under the seat · Stop beside the skiff':'Two taps in fog · The ribbon is still here'
  else if(v.until>h.tick)hint=v.hint
  else if(!v.book.marks&&s<13&&h.tick<360)hint='“The keeper turned his light away. My ship went onto the reef.”'
  else if(v.done&&s>555)hint='A letter for Kit · Stop to read Nell’s reply'
  else if(v.atFork(h))hint=v.complete?'Amber lamps · Take the ridge west':v.taken?'Stop at the bell to change tide':'Stop to change tide or ride on to Daybreak'
  else if(v.atClue(h)&&!v.taken)hint=v.book.high?'Stop by the wheel · The captain left a log':'Stop here · A brass plate catches the light'
  else if(v.taken&&!v.done&&v.free)hint='Open the sea chart to ride from the lookout'
  else if(!v.done&&s<47)hint=v.save.p.settings.assist?'Hold forward to follow the trail · Stop at the bell to change tide':'Ride north to the harbour bell'
  else if(!v.done&&v.complete&&s>483)hint='Ride through the gold light · '+v.step+' / 3'
  else if(!v.done&&!v.complete&&!v.taken){
   if(v.book.high&&s>195&&s<280)hint='Red pennants · Turn right at the floating pier'
   if(!v.book.high&&s>151&&s<198)hint='Broken spar · Keep left or jump'
   if(s>260&&s<331&&h.x>0)hint='Stop in the middle of the wreck'
  }
  ink('toast',hint)
 }
 return {mode,open,draw,action}
}
