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
import {bondStitch,FRAMES,isCalm,playOnce} from '../motion.ts'
import {glovePreview} from '../../view/glovePreview.ts'
import type {WebGLRenderer} from 'three'

const emblem=`<svg width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" fill="none"><path d="M1 10 12 2l11 8M4 8v13h16V8M8 21V11h8v10M8 11l8 10m-8 0 8-10"/></svg>`
const paths=['M30 98Q45 82 70 79T124 85','M124 85L174 59L121 34L70 79','M124 85L121 34','M174 59L210 90L124 85','M121 34L121 9']
const route=[[70,79],[124,85],[121,34],[174,59],[121,9]]
export function stable(game:HTMLElement,save:Save,create:()=>ReturnType<typeof barn>,audio:RideSound,toggle:(active:boolean)=>void,openJournal:()=>void){
 game.insertAdjacentHTML('beforeend',`<button id="visit">`+emblem+`<span>Stable</span><kbd>B</kbd></button>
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
 let room:ReturnType<typeof barn>|undefined,active=false,tab=0,id=0,spin=false,dye=0,outfit=0,lastHorseName=''
 let preview:ReturnType<typeof glovePreview>|undefined
 const seenBonds=save.p.bonds.map(b=>b.length)
 const body=$('sBody'),bay=$('bay'),notice=$('sNotice')
 let bounds:DOMRect,drag=-1,lastX=0
 function size(){bounds=bay.getBoundingClientRect()}
 window.addEventListener('resize',size)
 const money=()=>{const p=save.p;$('purse').innerHTML='<b>◈ &nbsp;'+p.gold+' gold</b><span>'+p.xp+' XP</span><span>'+p.seals.length+' seals</span>'}
 function update(){
  const p=save.p
  money()
  $('sBreed').textContent=horses[id].breed
  if($('sName').textContent!==p.names[id]){
   $('sName').textContent=p.names[id]
   if(lastHorseName)playOnce($('sName'),FRAMES.horseName,210)
  }
  lastHorseName=p.names[id]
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
   body.innerHTML='<div class="choices">'+horses.map((m,i)=>`<button data-horse="`+i+`" aria-pressed="`+(i===id)+`"><i style="background:`+m.coat+`"></i><span>`+m.breed+`</span><small data-wr-state="`+(p.mount===i?'riding':p.owned.includes(i)?'owned':'locked')+`">`+(p.mount===i?'Riding':p.owned.includes(i)?'Owned':'Locked')+'</small></button>').join('')+'</div>'+
    (own?`<form id="rename"><input aria-label="Horse name" id="horseName" autocomplete="off" maxlength="36"><button>Rename</button></form>
     <div class="split"><strong>`+ranks[tier]+' · '+n+` marks</strong><span>Bond</span></div>
     <div class="trust"><i style="width:`+Math.min(100,n/14*100)+`%"></i></div>
     <p>`+(tier===4?'Embroidered tack and a new greeting.':'Next at '+levels[tier+1]+' · '+ranks[tier+1])+`</p>`+
     (id!==p.mount?'<button class="apply" id="equip">Saddle up</button>':''):
     '<p>'+horses[id].gate+'. Follow The third bell from Stable Rise to collect seals.</p>')
   if(own){
    const prevMarks=seenBonds[id]
    if(id===p.mount&&rank(n)>rank(prevMarks)){
     const tackColor='#'+pigments[p.dye].toString(16).padStart(6,'0')
     bondStitch(body.querySelector<HTMLElement>('.trust'),prevMarks,n,tackColor)
    }
    seenBonds[id]=n
    const input=$<HTMLInputElement>('horseName');input.value=p.names[id]
    $('rename').onsubmit=e=>{
     e.preventDefault()
     save.change(d=>{d.names[id]=cleanName(input.value,id)})
     audio.unlock(true);audio.cue('quill')
     input.value=save.p.names[id];notice.textContent='Name stitched into the ledger.';update()
    }
    if(id!==p.mount)$('equip').onclick=()=>{room?.cancelFit();audio.unlock(true);audio.cue('saddle');save.change(d=>{d.mount=id});render('Ready to ride.')}
   }
  }else if(tab===1){
   body.innerHTML='<h3>Riding clothes</h3><canvas id="cuffs" width="520" height="210" role="img" aria-label="Glove and rein preview"></canvas>'+
    outfits.map((s,i)=>'<button data-suit="'+i+'" aria-pressed="'+(i===outfit)+'">'+s+'<small>'+(p.xp<i*80?i*80+' XP':p.outfit===i?'Wearing':'Owned')+'</small></button>').join('')+
    '<h3>Saddle blanket & rein trim</h3><div class="swatches">'+dyes.map((s,i)=>'<button data-dye="'+i+'" aria-label="'+s+'" title="'+s+'" aria-pressed="'+(dye===i)+'" style="background:#'+pigments[i].toString(16)+'"></button>').join('')+'</div>'+
    '<p>'+dyes[dye]+' · '+(p.dyes.includes(dye)?'Owned':'60 gold')+'</p><button id="tailor" class="apply">Apply outfit</button>'
   preview??=glovePreview()
   preview.show(outfit,dye,id)
   const buy=!p.dyes.includes(dye),low=outfit*80>p.xp
   const apply=$<HTMLButtonElement>('tailor')
   apply.disabled=low||buy&&p.gold<60
   apply.textContent=low?'Earn '+(outfit*80-p.xp)+' more XP':buy?p.gold<60?'Need '+(60-p.gold)+' more gold':'Buy dye & wear · 60 gold':'Wear this set'
   apply.onclick=()=>{
    const wasOwned=save.p.dyes.includes(dye)
    const changed=save.change(d=>{if(d.xp<outfit*80||!shop(d,dye))return false;d.outfit=outfit})
    audio.unlock(true)
    if(changed)audio.cue(wasOwned?'saddle':'coin')
    else audio.cue('uiSoft')
    render(changed?'Tack and cuffs fitted.':'Already wearing this set.')
    if(changed)room?.fit(outfit,dye,save.p.settings.quality==='safe')
   }
  }else{
   body.innerHTML='<button class="apply" id="stableJournal">Ribbons &amp; daily duel →</button><p>'+p.book.home+' trails home · Best '+p.book.trail+'/8 clean · '+p.book.duels+' duels won</p>'+ `<svg viewBox="0 0 240 108" id="stitch" aria-label="Stitched route"><path d="M0 18Q50 52 100 34T240 22" stroke="#6ac7ba" stroke-width="10" opacity=".25" fill="none"/>`+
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
  id=save.p.mount;outfit=save.p.outfit;dye=save.p.dye;lastHorseName=''
  render();size();$('rideNow').focus({preventScroll:true})
 }
 function close(){
  room?.cancelFit()
  if(tab===1)body.querySelector('#cuffs')?.remove()
  active=false;game.classList.remove('stabled');$('barn').hidden=true;toggle(false)
  $('visit').blur()
 }
 $('barn').onclick=e=>{
  const b=(e.target as HTMLElement).closest('button')
  if(!b)return
  const d=b.dataset
  audio.unlock(true)
  if(b.id==='stableJournal'){close();openJournal();return}
  if(d.tab!==undefined){
   room?.cancelFit()
   tab=+d.tab;id=save.p.mount;dye=save.p.dye;outfit=save.p.outfit;body.scrollTop=0
   audio.cue('mapOpen')
  }else if(d.horse!==undefined){room?.cancelFit();id=+d.horse;audio.cue('horse')}
  else if(d.suit!==undefined){room?.cancelFit();outfit=+d.suit;audio.cue('cloth')}
  else if(d.dye!==undefined){room?.cancelFit();dye=+d.dye;audio.cue('cloth')}
  else return
  render()
  if(!b.isConnected){
   const key=Object.keys(d)[0]
   body.querySelector<HTMLButtonElement>('[data-'+key+'="'+d[key]+'"]')?.focus({preventScroll:true})
  }
 }
 $('rideNow').onclick=$('exitBarn').onclick=close
 $('turnLeft').onclick=()=>{audio.unlock(true);audio.cue('turn');room?.rotate(-.47)}
 $('turnRight').onclick=()=>{audio.unlock(true);audio.cue('turn');room?.rotate(.47)}
 $('autoSpin').onclick=()=>{audio.unlock(true);audio.cue('uiSoft');spin=!spin;$('autoSpin').textContent=spin?'Stop':'Rotate'}
 let nextCall=0
 $('callHorse').onclick=()=>{
  if(performance.now()<nextCall)return
  nextCall=performance.now()+1450
  audio.unlock(true);audio.cue('pet');audio.chime(0,save.p.seals.includes(10),save.p.bonds[id].length>=9?1+id*.15+.06:1)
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
  if(msg)playOnce($('reward'),FRAMES.reward,270)
  timer=window.setTimeout(()=>$('reward').textContent='',3550)
 }
 function warning(){
  $('saveState').hidden=!save.warning
  $('saveState').textContent=save.warning+(save.canRetry?' Retry':'')
 }
 warning()
 return {open,close,tell,warning,get active(){return active},frame:(renderer:WebGLRenderer,t:number,safe=false)=>{
  const quiet=save.p.settings.comfort
  if(tab===1)preview?.draw(renderer,$<HTMLCanvasElement>('cuffs'),t,quiet||isCalm(),safe)
  room?.frame(renderer,t,bounds,spin,quiet,safe)
 }}
}
