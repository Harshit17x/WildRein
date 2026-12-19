import type {Save} from '../progress/save.ts'
import {dayNumber,featured,ribbons,thread} from '../progress/journal.ts'
import {contracts} from '../race/course.ts'
import {riders} from '../race/opponent.ts'
import {stopwatch} from './sprint.ts'
import {renderPostbox} from './postbox.ts'
import {spotlightFor,tierFor} from '../progress/ladder.ts'
import {$} from './ride.ts'

const course=contracts.events
const counts=[7,12,9]
const tones=['#ff926d','#ffcf67','#74e3da']
const knot=(i:number)=>'<svg viewBox="0 0 40 48" aria-hidden="true"><path fill="currentColor" d="M10 21L3 45l9-4 6 6 4-22 4 22 5-6 7 4-8-24z"/><circle cx="20" cy="17" r="16" fill="currentColor"/><circle cx="20" cy="17" r="12" fill="none" stroke="#fff0b7" stroke-dasharray="2 2"/><path fill="#fff0b7" d="M20 7l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" transform="rotate('+i*12+' 20 17)"/></svg>'

// This panel shares the atlas dialog and pause boundary. Never interpolate player names into markup.
export function journal(save:Save,vistas:string[],title:()=>string=()=>'Emerald Valley',onNotice?:(msg:string)=>void,onBonusPost?:()=>void){
 const page=$('rideBook'),toggle=$('journalTab'),dialog=$<HTMLDialogElement>('atlas')
 let refresh=0
 function cancel(){window.clearTimeout(refresh)}
 dialog.addEventListener('close',cancel)
 function open(active:boolean){
  cancel()
  dialog.classList.toggle('reading',active)
  toggle.textContent=active?'← Maps':'Rider journal'
  toggle.setAttribute('aria-expanded',String(active))
  $('atlasHead').querySelector('h1')!.textContent=active?'Rider journal':title()
  page.hidden=!active
  dialog.scrollTop=0
  if(!active)return
  const p=save.p,b=p.book,day=dayNumber(),today=featured(day),next=featured(day+1)
  // Refresh the offer while the book stays open, never a race in progress.
  refresh=window.setTimeout(()=>{
   if(dialog.open&&!page.hidden){
    const focused=document.activeElement
    const action=focused instanceof HTMLElement?focused.id:''
    open(true)
    if(action)document.getElementById(action)?.focus({preventScroll:true})
   }
  },Math.max(100,(day+1)*86400000-Date.now()+50))
  const rival=riders[today.rival],count=Math.min(7,b.days)
  const hint=save.warning?save.warning:b.last<day?'Finish a trail, finish a race or sketch a new seal.':'Today’s ride recorded. Keep every ribbon, even if you skip a day.'
  const target=b.duel===day?'Duel won · '+b.duels+' in all':'Finish ahead of '+rival.name
  page.innerHTML=`
  <div class="journalGrid">
   <section class="challengeArt" style="--view:url(${vistas[today.course]})">
    <div class="caps">Today’s duel &nbsp; / &nbsp; ${course[today.course]}</div>
    <h2>${target}</h2>
    <p><i style="background:#${rival.silk.toString(16).padStart(6,'0')}"></i>${rival.name} rides ${rival.mount} · ${rival.style}</p>
    <button data-start="${today.course}">${b.duel===day?'Ride again':'Take the challenge'} →</button>
   </section>
   <section class="collection">
    <div class="caps">Saddle ribbons &nbsp; / &nbsp; ${count} of 7</div>
    <h2>${b.days} riding day${b.days===1?'':'s'}</h2>
    <p>${hint}</p>
    <div id="ribbons">${ribbons.map((name,i)=>'<button data-thread="'+i+'" title="'+name+'" aria-label="'+name+' ribbon" style="--thread:#'+thread[i].toString(16)+'" aria-pressed="'+(i===b.ribbon)+'" '+(i<count?'':'disabled')+'>'+knot(i)+'</button>').join('')}</div>
    <p id="worn" role="status"></p>
   </section>
  </div>
  <div class="bookRow"><b>Course mastery</b><button id="useGhost" aria-pressed="${b.ghost}"></button></div>
  <div class="records">${course.map((name,id)=>{
   const victories=riders.slice(1).filter((_,i)=>b.rivals[id]&(1<<(i+1))).length
   const goals=[!!p.best[id],b.clean[id]>=counts[id],p.medals[id]===1]
   return '<button data-start="'+id+'" style="--hue:'+tones[id]+'"><strong>'+name+' →</strong><span class="stars" aria-label="'+goals.filter(Boolean).length+' of 3 stars">'+goals.map(x=>x?'★':'☆').join('')+'</span><small>'+(p.best[id]?stopwatch(p.best[id]):'Unraced')+' · '+b.clean[id]+'/'+counts[id]+' clean · '+victories+'/5 rivals beaten</small></button>'
  }).join('')}</div>
  <p class="legend">Earn a star for finishing, clearing every obstacle in one run and winning. The ghost follows your fastest recorded ride.</p>
  <div class="tomorrow">Tomorrow (UTC) &nbsp; · &nbsp; ${riders[next.rival].name} at ${course[next.course]} ${count<7?' · Next ribbon — '+ribbons[count]:''}</div>
  <div id="spotlightBar" class="tomorrow"></div>
  <div id="postboxMount"></div>`
  const spot=spotlightFor(p,day),spotBest=p.ladder?.best[spot.id]
  $('spotlightBar').textContent='Daily Spotlight · '+spot.title+' ('+spot.region+') · Gold '+spot.targetGoldSec+'s · Silk '+spot.targetSilkSec+'s'+(spotBest?' · Best '+spotBest.toFixed(1)+'s ('+tierFor(spot.id,spotBest)+')':'')
  renderPostbox($('postboxMount'),save,msg=>onNotice?.(msg),onBonusPost)
  function label(){
   const {ribbon,ghost}=save.p.book
   $('worn').textContent=ribbon<0?(count?'Choose a ribbon to wear.':'One new color per riding day.'):'Wearing '+ribbons[ribbon]+' · Tap again to remove'
   $('useGhost').textContent='Personal best ghost  '+(ghost?'✓ On':'Off')
   $('useGhost').setAttribute('aria-pressed',String(ghost))
   for(const el of page.querySelectorAll<HTMLElement>('[data-thread]'))el.setAttribute('aria-pressed',String(Number(el.dataset.thread)===ribbon))
  }
  label()
  $('useGhost').onclick=()=>{save.change(d=>{d.book.ghost=!d.book.ghost});label()}
  for(const el of page.querySelectorAll<HTMLButtonElement>('[data-thread]'))el.onclick=()=>{
   const n=Number(el.dataset.thread)
   save.change(d=>{if(n>=d.book.days)return false;d.book.ribbon=d.book.ribbon===n?-1:n})
   label()
  }
 }
 toggle.onclick=()=>open(!!page.hidden)
 return open
}
