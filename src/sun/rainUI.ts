import {$,setWaypointArrow} from '../ui/ride.ts'
import {subVistas} from '../ui/worlds.ts'
import {usesTouch} from '../ui/options.ts'
import type {RideState} from '../ride/horse.ts'
import {currentTicks,seconds,sluices} from './rain.ts'
import type {SunRoad} from './story.ts'

function text(id:string,s:string){if($(id).textContent!==s)$(id).textContent=s}

export function rainUI(game:HTMLElement,place:(i:number)=>void,close:()=>void,active:()=>boolean){
 $('sunReturn').insertAdjacentHTML('beforebegin','<button class="forestBtn" id="rainTable" hidden>Return to Nell · Paper lanterns</button><button class="forestBtn" id="rainRoad" hidden></button><button class="forestBtn" id="rainExit" hidden>Back to the dry well</button>')
 $('sunMap').firstElementChild!.insertAdjacentHTML('beforeend',`<div id="rainSketch" hidden>
  <svg viewBox="0 0 226 368" aria-label="Sluice, five crossings and the last fountain">
   <path d="M51 341V255C51 207 120 174 60 138S46 69 51 27" fill="none" stroke-width="8" stroke="#40bcb6"/>
   <g fill="#fff2bb" font-size="14">
   <text x="69" y="340">Dry well</text><text x="69" y="275">The sluices</text>
   <text x="89" y="227">Jump</text><text x="112" y="181">Duck</text>
   <text x="86" y="139">Jump</text><text x="70" y="99">Duck</text>
   <text x="66" y="65">Jump</text><text x="66" y="27">Fountain</text></g>
   <circle cx="51" cy="271" r="9" fill="#ffbe52"/><circle cx="51" cy="24" r="10" fill="#ffe199"/>
  </svg></div>`)
 game.insertAdjacentHTML('beforeend','<div id="rainActions" hidden></div>')
 const group=$('rainActions')
 const buttons=Array.from({length:4},(_,k)=>{
  const button=document.createElement('button')
  button.className='forestBtn';button.id='rainPick'+k
  button.onclick=()=>pick(k);group.append(button)
  return button
 })
 let current:SunRoad|undefined,horse:RideState|undefined
 function pick(k:number){
  const w=current
  if(!w||!horse||!active()||group.hidden||buttons[k]?.hidden!==false)return false
  if(w.below){
   if(w.below.arrived&&w.below.memory.gift)place(k?-3:-5)
   else w.below.choose(k,horse)
  }else if(w.atWell&&w.detour<0)place(-3)
  else if(w.branch>=0)w.takeBranch()
  return true
 }
 function reset(){
  current=horse=undefined;group.hidden=true
  $('rainTable').onclick=$('rainRoad').onclick=$('rainExit').onclick=null
 }
 function show(labels:string[]){
  group.hidden=!labels.length
  buttons.forEach((button,k)=>{
   button.hidden=k>=labels.length
   if(!button.hidden)text(button.id,(usesTouch()?'':(k+1)+' · ')+labels[k])
  })
 }
 function draw(w:SunRoad,h:RideState){
  current=w;horse=h
  const r=w.below
  if(!r){
   show(w.atWell&&w.detour<0?['Follow the herd']:w.branch>=0?['Letter trail']:[])
   return false
  }
  $('sunAct').hidden=true
  const s=-h.z
  text('destination',s<55?'The Rain Below':s<128?'The Sluices':s<470?'Mill Race':'Last Fountain')
  text('distance',r.result?seconds(r.result):r.ticks?Math.round(Math.abs(s-r.flow))+' m '+(s>=r.flow?'ahead':'behind'):r.solving?r.note+' / 3':Math.round(Math.abs(r.target-s))+' m')
  setWaypointArrow(r.hold||r.ticks?null:Math.atan2(-h.x,h.z+r.target)-h.yaw)
  text('toast',r.hint(h))
  show(r.solving?[...sluices,'Repeat']:r.arrived?r.memory.gift?['Surface','Race again']:['Wild spring','Garden']:[])
  return true
 }
 function open(w:SunRoad){
  const m=w.book.rain,r=w.below
  const left=$('sunMap').firstElementChild!
  const heading=left.querySelector('h1')!
  left.querySelector('svg')!.style.display=r?'none':''
  $('rainSketch').hidden=!r
  left.querySelector('.caps')!.textContent=r?'The water road':'The caravan road'
  heading.textContent=r?'The Rain Below':'Kingdom of the Lost Sun'
  const bannerImg=document.getElementById('sunVistaImg') as HTMLImageElement|null
  if(bannerImg)bannerImg.src=r?subVistas.rain:subVistas.sun
  text('sunVistaTitle',r?'Aqueduct Race · The Rain Below':'Desert Story · Sundial Shelters')
  text('sunVistaText',r?'Solve the glowing water chimes and race the stream through the canyon sluices.':'Match moving sundial shadows, brave the canyon storm & reach supper.')
  $('rainTable').hidden=!w.done||!m?.gift
  $('rainTable').onclick=()=>{close();place(5)}
  $('rainExit').hidden=!r
  $('rainExit').onclick=()=>{close();place(-5)}
  $('rainRoad').hidden=!m&&!w.done
  text('rainRoad',r?'Restart at the sluices':!m?'Find the white horns':m.opened?'Race the water'+(m.best?' · Best '+seconds(m.best):''):'Enter the hidden well')
  $('rainRoad').onclick=()=>{close();place(r?-4:m?-3:-6)}
  const memory=m?.gift?'\n\n'+w.save.p.names[m.partner!]+' brought the water back. '+(m.gift==='spring'?'“A calf drank first. We had mint by morning.”':'“The garden drank first. The calf came at dawn.”'):''
  if(!r){
   if(memory)$('sunLetter').textContent+=memory
   if(m?.lamp!==undefined){
    $('sunLetter').textContent+='\n\n“'+w.save.p.names[m.lamp]+' heard me say it out loud for the first time.” — Nell'
    if(w.book.letters===7)$('sunLetter').textContent+=' Thirteen lights. One for each foal. A star over Frostpeak answered.'
   }else if(memory)$('sunLetter').textContent+=' Neigh at supper to send up the first paper lantern.'
   return
  }
  $('sunReturn').hidden=false
  text('sunReturn','Recover on the water road')
  $('sunReturn').onclick=()=>{close();place(-3)}
  for(const id of ['sunDuet','sunGuide','sunStops'])$(id).hidden=true
  text('sunTitle',r.memory.gift?'Ada’s fourth hour':r.ground.locked?'The water clock':'Run with the river')
  text('sunCount','Current · '+seconds(currentTicks)+'   /   Best · '+(m?.best?seconds(m.best):'—'))
  text('sunLetter',w.save.warning||'Nell · “I used to ask Mum who watered the animals if the last caravan came late. She gave me a nail and told me to draw another hour.”\n\n'+
   (r.ground.locked?'Halt at the brass ring. Watch the three lights and repeat their order. Take all the time you need.':
   'Follow the blue channel. Jump the reeds and duck the sails. The race begins at the blue line. Even if the water arrives first, you can open the fountain.')+memory)
 }
 return {draw,open,pick,reset}
}
