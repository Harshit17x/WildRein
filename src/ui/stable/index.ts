import './stable.css'
import {barn} from '../../view/barn.ts'
import {horses,outfits,dyes,pigments,rank,ranks,levels,cleanName} from '../../progress/profile.ts'
import {shop} from '../../progress/rewards.ts'
import type {Save} from '../../progress/save.ts'
import {contracts} from '../../race/course.ts'
import {sites} from '../../discovery/sites.ts'
import {stopwatch} from '../sprint.ts'
import {$} from '../ride.ts'
import type {RideSound} from '../../audio/ride.ts'
import type {WebGLRenderer} from 'three'

const emblem=`<svg width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" fill="none"><path d="M1 10 12 2l11 8M4 8v13h16V8M8 21V11h8v10M8 11l8 10m-8 0 8-10"/></svg>`
const paths=['M30 98Q45 82 70 79T124 85','M124 85L174 59L121 34L70 79','M124 85L121 34','M174 59L210 90L124 85','M121 34L121 9']
const route=[[70,79],[124,85],[121,34],[174,59],[121,9]]
export function stable(game:HTMLElement,save:Save,create:()=>ReturnType<typeof barn>,audio:RideSound,toggle:(active:boolean)=>void){
 game.insertAdjacentHTML('beforeend',`<button id="visit">`+emblem+` Stable <kbd>B</kbd></button>
 <button id="saveState" hidden></button><div id="reward" role="status"></div>
 <section id="barn" aria-label="Stable Rise" hidden>
 <div id="bay"></div>
 <div id="books">
  <div class="kicker">`+emblem+` Emerald Valley</div>
  <h1>Stable Rise</h1>
  <div id="purse"></div>
  <div id="sTabs">`+['Horses','Tack','Journal'].map((v,i)=>'<button data-tab="'+i+'">'+v+'</button>').join('')+`</div>
  <div id="sBody"></div>
  <div id="sNotice" role="status"></div>
  <button id="rideNow">Ride now &nbsp; →</button>
 </div>
 <div id="orbitTools"><button id="turnLeft" aria-label="Rotate left">↶</button><button id="autoSpin">Rotate</button><button id="turnRight" aria-label="Rotate right">↷</button><button id="callHorse">Call</button></div>
 <button id="exitBarn" aria-label="Close stable">×</button>
 <div id="plate"><span id="sBreed"></span><b id="sName"></b><small id="sTrait"></small></div>
 </section>`)
 let room:ReturnType<typeof barn>|undefined,active=false,tab=0,id=0,spin=false,dye=0,outfit=0
 const body=$('sBody'),bay=$('bay'),notice=$('sNotice')
 let bounds:DOMRect,drag=-1,lastX=0
 function size(){bounds=bay.getBoundingClientRect()}
 window.addEventListener('resize',size)
 const money=()=>{const p=save.p;$('purse').innerHTML='<b>◈ &nbsp;'+p.gold+' gold</b><span>'+p.xp+' XP</span><span>'+p.seals.length+' seals</span>'}
 function update(){
  const p=save.p
  money()
  $('sBreed').textContent=horses[id].breed
  $('sName').textContent=p.names[id]
  $('sTrait').textContent=p.owned.includes(id)?horses[id].trait:'Locked · '+horses[id].gate
  $('rideNow').textContent='Ride '+p.names[p.mount]+'  →'
  room?.apply(p,id,dye,outfit)
  $('saveState').hidden=!save.warning
  $('saveState').textContent=save.warning+(save.canRetry?'  Retry':'')
  if(save.warning)notice.textContent=save.warning
 }
 function render(message=''){
  notice.textContent=message
  const p=save.p
  for(const el of game.querySelectorAll<HTMLButtonElement>('[data-tab]'))el.setAttribute('aria-pressed',String(+el.dataset.tab! === tab))
  const own=p.owned.includes(id),n=p.bonds[id].length,tier=rank(n)
  if(tab===0){
   body.innerHTML='<div class="choices">'+horses.map((m,i)=>`<button data-horse="`+i+`" aria-pressed="`+(i===id)+`"><i style="background:`+m.coat+`"></i>`+m.breed+'<small>'+(p.mount===i?'Riding':p.owned.includes(i)?'Owned':'Locked')+'</small></button>').join('')+'</div>'+
    (own?`<form id="rename"><input aria-label="Horse name" id="horseName" autocomplete="off" maxlength="36"><button>Rename</button></form>
     <div class="split"><strong>`+ranks[tier]+' · '+n+` marks</strong><span>Bond</span></div>
     <div class="trust"><i style="width:`+Math.min(100,n/14*100)+`%"></i></div>
     <p>`+(tier===4?'Embroidered tack and a new greeting.':'Next at '+levels[tier+1]+' · '+ranks[tier+1])+`</p>`+
     (id!==p.mount?'<button class="apply" id="equip">Saddle up</button>':''):
     '<p>'+horses[id].gate+'. Follow The third bell from Stable Rise to collect seals.</p>')
   if(own){
    const input=$<HTMLInputElement>('horseName');input.value=p.names[id]
    $('rename').onsubmit=e=>{
     e.preventDefault()
     save.change(d=>{d.names[id]=cleanName(input.value,id)})
     input.value=save.p.names[id];notice.textContent='Name stitched into the ledger.';update()
    }
    if(id!==p.mount)$('equip').onclick=()=>{save.change(d=>{d.mount=id});render('Ready to ride.')}
   }
  }else if(tab===1){
   const fabric=['#375753','#a65839','#36468a'][outfit],thread=['#9cbab2','#ffbf61','#fce2a3'][outfit]
   body.innerHTML='<h3>Riding clothes</h3><svg aria-label="Cuff and glove preview" viewBox="0 0 180 68" id="cuffs">'+
    '<path d="M10 6H85L94 56L8 65Z" fill="'+fabric+'"/><path d="M85 10L121 5Q137 4 144 17L162 18Q172 24 165 32L158 47Q155 54 143 54L90 52Z" fill="'+['#885238','#995935','#68424c'][outfit]+'"/>'+
    '<path d="M63 6L71 56M78 6L86 54" stroke="'+thread+'" stroke-width="3"/><path d="M71 6L79 56M95 15L129 12L141 24M138 32L162 35M137 41L158 44" fill="none" stroke="'+thread+'" stroke-dasharray="3 2"/>'+
    '<path d="M149 1L132 67" stroke="#382119" stroke-width="9"/><path d="M149 1L132 67" stroke="#'+pigments[dye].toString(16)+'" stroke-width="4"/>'+
    '<path d="M108 18Q127 27 148 18Q158 22 149 30Q126 44 111 33" fill="'+['#9b6449','#ab7253','#805762'][outfit]+'"/></svg>'+outfits.map((s,i)=>'<button data-suit="'+i+'" aria-pressed="'+(i===outfit)+'">'+s+'<small>'+(p.xp<i*80?i*80+' XP':p.outfit===i?'Wearing':'Owned')+'</small></button>').join('')+
    '<h3>Saddle blanket & rein trim</h3><div class="swatches">'+dyes.map((s,i)=>'<button data-dye="'+i+'" aria-label="'+s+'" title="'+s+'" aria-pressed="'+(dye===i)+'" style="background:#'+pigments[i].toString(16)+'"></button>').join('')+'</div>'+
    '<p>'+dyes[dye]+' · '+(p.dyes.includes(dye)?'Owned':'60 gold')+'</p><button id="tailor" class="apply">Apply outfit</button>'
   const buy=!p.dyes.includes(dye),low=outfit*80>p.xp
   const apply=$<HTMLButtonElement>('tailor')
   apply.disabled=low||buy&&p.gold<60
   apply.textContent=low?'Earn '+(outfit*80-p.xp)+' more XP':buy?p.gold<60?'Need '+(60-p.gold)+' more gold':'Buy dye & wear · 60 gold':'Wear this set'
   apply.onclick=()=>{
    const changed=save.change(d=>{if(d.xp<outfit*80||!shop(d,dye))return false;d.outfit=outfit})
    render(changed?'Tack and cuffs fitted.':'Already wearing this set.')
   }
  }else{
   body.innerHTML=`<svg viewBox="0 0 240 108" id="stitch" aria-label="Stitched route"><path d="M0 18Q50 52 100 34T240 22" stroke="#6ac7ba" stroke-width="10" opacity=".25" fill="none"/>`+
   sites.map(({id},i)=>'<path d="'+paths[i]+'" fill="none" stroke="'+(p.seals.includes(id)?'#ffc778':'#769084')+'" stroke-width="2" stroke-dasharray="4 3"/><circle cx="'+route[i][0]+'" cy="'+route[i][1]+'" r="5" fill="'+(p.seals.includes(id)?'#ffd38e':'#4e8277')+'"/>').join('')+'</svg>'+
   sites.map(s=>'<div class="split"><span>'+s.name+'</span><strong>'+(p.seals.includes(s.id)?s.token:'Undiscovered')+'</strong></div>').join('')+
   contracts.finds.map(s=>'<div class="split"><span>'+s.name+'</span><strong>'+(p.seals.includes(s.id)?s.token:'Undiscovered')+'</strong></div>').join('')+
   '<h3>Valley records</h3>'+contracts.events.map((n,i)=>'<div class="split"><span>'+n+'</span><strong>'+(p.best[i]?stopwatch(p.best[i])+' · #'+p.medals[i]:'Open')+'</strong></div>').join('')+
   '<p>'+(p.challenge?'Mara defeated · Violet pennant':'Beat Mara on Two Banks for a pennant')+'</p><p>Visit new places and clear obstacles both ways to earn bond marks with each horse. Each new seal pays 40 XP and 20 gold.</p>'
  }
  update()
 }
 function open(){
  if(active)return
  room??=create();active=true;toggle(true)
  game.classList.add('stabled');$('barn').hidden=false
  tab=0;spin=false;$('autoSpin').textContent='Rotate'
  id=save.p.mount;outfit=save.p.outfit;dye=save.p.dye
  render();size();$('rideNow').focus({preventScroll:true})
 }
 function close(){
  active=false;game.classList.remove('stabled');$('barn').hidden=true;toggle(false)
  $('visit').blur()
 }
 $('barn').onclick=e=>{
  const b=(e.target as HTMLElement).closest('button')
  if(!b)return
  const d=b.dataset
  if(d.tab!==undefined){
   tab=+d.tab;id=save.p.mount;dye=save.p.dye;outfit=save.p.outfit;body.scrollTop=0
  }else if(d.horse!==undefined)id=+d.horse
  else if(d.suit!==undefined)outfit=+d.suit
  else if(d.dye!==undefined)dye=+d.dye
  else return
  render()
  if(!b.isConnected){
   const key=Object.keys(d)[0]
   body.querySelector<HTMLButtonElement>('[data-'+key+'="'+d[key]+'"]')?.focus({preventScroll:true})
  }
 }
 $('rideNow').onclick=$('exitBarn').onclick=close
 $('turnLeft').onclick=()=>room?.rotate(-.47)
 $('turnRight').onclick=()=>room?.rotate(.47)
 $('autoSpin').onclick=()=>{spin=!spin;$('autoSpin').textContent=spin?'Stop':'Rotate'}
 let nextCall=0
 $('callHorse').onclick=()=>{
  if(performance.now()<nextCall)return
  nextCall=performance.now()+1450
  audio.unlock();audio.chime(0,save.p.seals.includes(10),save.p.bonds[id].length>=9?1+id*.15+.06:1)
  room?.pet()
  if(!document.documentElement.classList.contains('quiet'))notice.textContent=save.p.seals.includes(10)?'♪ Three bells answer':'♪ Two clear notes'
 }
 $('saveState').onclick=()=>{save.retry();notice.textContent=save.warning||'Progress saved.';warning()}
 bay.onpointerdown=e=>{drag=e.pointerId;lastX=e.clientX;bay.setPointerCapture(drag)}
 bay.onpointermove=e=>{if(e.pointerId===drag){room?.rotate((e.clientX-lastX)*.009);lastX=e.clientX}}
 bay.onlostpointercapture=()=>{drag=-1}
 let timer=0
 function tell(msg:string){
  $('reward').textContent=msg;clearTimeout(timer)
  timer=window.setTimeout(()=>$('reward').textContent='',3550)
 }
 function warning(){
  $('saveState').hidden=!save.warning
  $('saveState').textContent=save.warning+(save.canRetry?' Retry':'')
 }
 warning()
 return {open,close,tell,warning,get active(){return active},frame:(renderer:WebGLRenderer,t:number)=>room?.frame(renderer,t,bounds,spin,save.p.settings.comfort)}
}
