import './stable.css'
import {displayRail,memory} from './rail.ts'
import {chooseCall,openSketch,rememberFit,saddleUp,songs} from '../../progress/keepsakes.ts'
import {barn} from '../../view/barn.ts'
import {horses,outfits,dyes,pigments,rank,ranks,levels,cleanName} from '../../progress/profile.ts'
import {shop} from '../../progress/rewards.ts'
import {brushHorse,feedApple,horseMood} from '../../progress/care.ts'
import {ATELIER_ITEMS,buyAtelier,ownsItem,unequipAtelier} from '../../progress/atelier.ts'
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
export function stable(game:HTMLElement,save:Save,create:()=>ReturnType<typeof barn>,audio:RideSound,toggle:(active:boolean)=>void,openJournal:()=>void,rideOak:()=>void){
 game.insertAdjacentHTML('beforeend',`<button id="visit">`+emblem+`<span>Stable</span><kbd>B</kbd></button>
 <button id="saveState" hidden></button><div id="reward" role="status"></div>
 <section id="barn" aria-label="Stable Rise" hidden>
 <div id="bay"></div>
 <div id="books">
  <div class="kicker">`+emblem+` Emerald Valley</div>
  <h1>Stable Rise</h1>
  <div id="purse"></div>
  <div id="sTabs">`+(import.meta.env.MODE==='basic'?['Horses','Tack','Journal']:['Horses','Tack','Journal','Rail']).map((v,i)=>'<button data-tab="'+i+'">'+v+'</button>').join('')+`</div>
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
 let hook=0
 let bounds:DOMRect,drag=-1,lastX=0
 function size(){bounds=bay.getBoundingClientRect()}
 window.addEventListener('resize',size)
 const money=()=>{const p=save.p;$('purse').innerHTML='<b>◈ &nbsp;'+p.gold+' gold</b><span>'+p.xp+' XP</span><span>'+p.seals.length+' seals</span>'}
 function update(){
  const p=save.p
  money()
  $('barn').classList.toggle('railOpen',tab===3)
  room?.rail.select(p,tab===3?hook:-1)
  game.querySelector('[data-tab="3"]')?.classList.toggle('waiting',p.saddle?.post===3&&!p.homeRail?.sketch)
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
  if(tab===3){
   if(hook===1&&p.saddle?.post===3&&!p.homeRail?.sketch)save.change(openSketch)
   const info=displayRail(body,save.p,hook)
   update()
   $('sBreed').textContent=info.place
   $('sName').textContent=info.name
   $('sTrait').textContent=info.detail
   return
  }
  if(tab===0){
   body.innerHTML='<div class="choices">'+horses.map((m,i)=>`<button data-horse="`+i+`" aria-pressed="`+(i===id)+`"><i style="background:`+m.coat+`"></i><span>`+m.breed+`</span><small data-wr-state="`+(p.mount===i?'riding':p.owned.includes(i)?'owned':'locked')+`">`+(p.mount===i?'Riding':p.owned.includes(i)?'Owned':'Locked')+'</small></button>').join('')+'</div>'+
    (own?`<form id="rename"><input aria-label="Horse name" id="horseName" autocomplete="off" maxlength="36"><button>Rename</button></form>
     <div class="split"><strong>`+ranks[tier]+' · '+n+` marks</strong><span>Bond</span></div>
     <div class="trust"><i style="width:`+Math.min(100,n/14*100)+`%"></i></div>
     <p>`+(tier===4?'Heartwood greeting and braided reins.':'Next at '+levels[tier+1]+' · '+ranks[tier+1])+`</p>`+
     (id!==p.mount?'<button class="apply" id="equip">Saddle up</button>':''):
     '<p>'+horses[id].gate+'. Follow The third bell from Stable Rise to collect seals.</p>')
   if(own){
    const care=p.care
    const apples=care?.apples??2
    body.insertAdjacentHTML('beforeend',
     '<div class="careRow"><small class="careMood">'+horseMood(p)+'</small><div class="careBtns">'+
     '<button type="button" id="brushHorse">Brush coat'+(care&&care.mud>0?' ('+care.mud+'% dusty)':'')+'</button>'+
     '<button type="button" id="feedApple" '+(apples<=0?'disabled':'')+'>Apple ('+apples+')</button></div></div>')
    if(n>=2)body.insertAdjacentHTML('beforeend','<button class="apply" id="recall">Remember our last mark</button>')
    if(n>=9)body.insertAdjacentHTML('beforeend','<h3>Private call</h3><div class="hooks">'+songs.map((s,i)=>'<button data-song="'+i+'" aria-pressed="'+(i===(p.homeRail?.songs[id]??0))+'">'+s+'</button>').join('')+'</div>')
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
     audio.unlock();audio.cue('quill')
     input.value=save.p.names[id];notice.textContent='Name stitched into the ledger.';update()
    }
    if(id!==p.mount)$('equip').onclick=()=>{room?.cancelFit();audio.unlock();audio.cue('saddle');save.change(d=>saddleUp(d,id));dye=save.p.dye;outfit=save.p.outfit;render('Ready to ride.')}
   }
  }else if(tab===1){
   body.innerHTML='<h3>Riding clothes</h3><canvas id="cuffs" width="520" height="210" role="img" aria-label="Glove and rein preview"></canvas>'+
    outfits.map((s,i)=>'<button data-suit="'+i+'" aria-pressed="'+(i===outfit)+'">'+s+'<small>'+(p.xp<i*80?i*80+' XP':p.outfit===i?'Wearing':'Owned')+'</small></button>').join('')+
    '<h3>Saddle blanket & rein trim</h3><div class="swatches">'+dyes.map((s,i)=>'<button data-dye="'+i+'" aria-label="'+s+'" title="'+s+'" aria-pressed="'+(dye===i)+'" style="background:#'+pigments[i].toString(16)+'"></button>').join('')+'</div>'+
    '<p>'+dyes[dye]+' · '+(p.dyes.includes(dye)?'Owned':'60 gold')+'</p><button id="tailor" class="apply">Apply outfit</button>'
   preview??=glovePreview()
   if(p.delivery?.won){
    body.insertAdjacentHTML('afterbegin','<button class="apply" id="scarlet" aria-pressed="'+!!p.delivery.wear+'">'+(p.delivery.wear?'Remove':'Wear')+' Nia’s scarlet cuff</button>')
    $('scarlet').onclick=()=>{save.change(d=>{d.delivery!.wear=!d.delivery!.wear});audio.cue('cloth');render()}
   }
   preview.show(outfit,dye,id,n>=14,p.delivery?.wear)
   const buy=!p.dyes.includes(dye),low=outfit*80>p.xp
   const apply=$<HTMLButtonElement>('tailor')
   apply.disabled=low||buy&&p.gold<60
   apply.textContent=low?'Earn '+(outfit*80-p.xp)+' more XP':buy?p.gold<60?'Need '+(60-p.gold)+' more gold':'Buy dye & wear · 60 gold':'Wear this set'
   apply.onclick=()=>{
    const wasOwned=save.p.dyes.includes(dye)
    const changed=save.change(d=>{if(d.xp<outfit*80||!shop(d,dye))return false;d.outfit=outfit;rememberFit(d)})
    audio.unlock()
    if(changed)audio.cue(wasOwned?'saddle':'coin')
    else audio.cue('uiSoft')
    render(changed?'Set saved for '+save.p.names[id]+'.':'Already wearing this set.')
    if(changed)room?.fit(outfit,dye,save.p.settings.quality==='safe')
   }
   const at=p.atelier
   body.insertAdjacentHTML('beforeend','<h3>Workshop &amp; Sanctuary</h3><div class="atelierList">'+
    ATELIER_ITEMS.map(it=>{
     const owned=ownsItem(p,it.id),worn=!!at&&at[it.slot]===it.index
     return '<button type="button" data-atelier="'+it.id+'" aria-pressed="'+worn+'" class="atelierBtn">'+
      '<i style="background:#'+it.color.toString(16).padStart(6,'0')+'"></i>'+
      '<span><strong>'+it.name+'</strong><small>'+it.desc+'</small></span>'+
      '<em>'+(worn?'Worn':owned?'Wear':it.cost+' g')+'</em></button>'
    }).join('')+'</div>')
  }else{
   body.innerHTML='<button class="apply" id="stableJournal">Ribbons &amp; daily duel →</button><p>'+p.book.home+' trails home · Best '+p.book.trail+'/8 clean · '+p.book.duels+' duels won</p>'+ `<svg viewBox="0 0 240 108" id="stitch" aria-label="Stitched route"><path d="M0 18Q50 52 100 34T240 22" stroke="#6ac7ba" stroke-width="10" opacity=".25" fill="none"/>`+
   sites.map(({id},i)=>'<path d="'+paths[i]+'" fill="none" stroke="'+(p.seals.includes(id)?'#ffc778':'#769084')+'" stroke-width="2" stroke-dasharray="4 3"/><circle cx="'+route[i][0]+'" cy="'+route[i][1]+'" r="5" fill="'+(p.seals.includes(id)?'#ffd38e':'#4e8277')+'"/>').join('')+'</svg>'+
   sites.map(s=>'<div class="split"><span>'+s.name+'</span><strong>'+(p.seals.includes(s.id)?s.token:'Undiscovered')+'</strong></div>').join('')+
   contracts.finds.map(s=>'<div class="split"><span>'+s.name+'</span><strong>'+(p.seals.includes(s.id)?s.token:'Undiscovered')+'</strong></div>').join('')+
   '<h3>Valley records</h3>'+contracts.events.map((n,i)=>'<div class="split"><span>'+n+'</span><strong>'+(p.best[i]?stopwatch(p.best[i])+' · #'+p.medals[i]:'Open')+'</strong></div>').join('')+
   '<p>'+(p.challenge?'Mara defeated · Violet pennant':'Beat Mara on Two Banks for a pennant')+'</p><p>Visit new places and clear obstacles both ways to earn bond marks with each horse. Each new seal pays 40 XP and 20 gold.</p>'
   if(p.wood?.partner!==undefined){
    const entry=document.createElement('p')
    entry.textContent='Saint Orra’s · '+p.names[p.wood.partner]+' answered the old post rider.'+(p.wood.waited?' We waited for the little one.':'')+' Nell has a name to engrave on the empty bell. Morrow.'
    body.prepend(entry)
   }
   if(p.cup?.runs){
    const c=p.cup,entry=document.createElement('p')
    entry.textContent='Three Silks · '+p.names[c.first!]+' carried the first silk home. '+c.wins+' won · '+c.ties+' shared · '+c.runs+' finished. '+
     (c.returnHorse===undefined?'Your letters and silks are in the Valley map.':p.names[c.returnHorse]+' heard those boots with Wren. Nell wrote “Hollowwood” on the back of the map.')
    body.prepend(entry)
   }
   if(p.coast?.bells===5){
    const entry=document.createElement('p')
    entry.textContent=p.names[3]+(p.coast.heard?' called into the cove. A mare answered twice. Kit left a second halter beside Wren’s.':' found a green halter at the listening pool. Return to the cove and call across the water.')
    body.prepend(entry)
   }
   if(p.coast?.lit!==undefined){
    const entry=document.createElement('p')
    entry.textContent='The restored lens · '+p.names[p.coast.lit]+' lit the fourth lamp. Nell’s last line is still tucked under the glass. “Leave the yard gate on the latch.”'
    body.prepend(entry)
   }
   if(p.homeRail?.sketch){
    const companion=p.homeRail.lantern
    const entry=document.createElement('p')
    entry.textContent=companion===undefined?'Nell’s sketch · Find the green ribbon before Oak Bridge.':'Oak Bridge · '+p.names[companion]+' found the brass sun. Three lamps still shine for the strays.'
    body.prepend(entry)
   }
  }
  update()
 }
 function open(){
  if(active)return
  room??=create();active=true;toggle(true)
  game.classList.add('stabled');$('barn').hidden=false
  tab=0;spin=false;$('autoSpin').textContent='Rotate'
  id=save.p.mount;outfit=save.p.outfit;dye=save.p.dye;lastHorseName=''
  hook=save.p.saddle?.post===3&&!save.p.homeRail?.sketch?1:save.p.delivery?2:save.p.saddle?.post===3?1:0
  render();if(save.p.bonds[id].length>=2)room.pet();size();$('rideNow').focus({preventScroll:true})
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
  audio.unlock()
  if(b.id==='traceOak'){close();rideOak();return}
  if(b.id==='brushHorse'){
   let msg=''
   save.change(p=>{msg=brushHorse(p)})
   audio.cue('cloth');room?.pet();render(msg||'Coat gleaming clean.');return
  }
  if(b.id==='feedApple'){
   let res={ok:false,msg:''}
   save.change(p=>{res=feedApple(p)})
   audio.cue(res.ok?'pet':'locked');if(res.ok)room?.pet();render(res.msg);return
  }
  if(d.atelier!==undefined){
   const itemId=+d.atelier
   const item=ATELIER_ITEMS.find(x=>x.id===itemId)
   if(item){
    let out={ok:false,purchased:false,msg:''}
    const alreadyWorn=save.p.atelier?.[item.slot]===item.index
    if(alreadyWorn){
     let msg=''
     save.change(p=>{msg=unequipAtelier(p,item.slot)})
     audio.cue('cloth');render(msg)
    }else{
     save.change(p=>{const r=buyAtelier(p,itemId);out={ok:r.ok,purchased:!!r.purchased,msg:r.msg};return r.ok})
     audio.cue(out.ok?(out.purchased?'coin':'saddle'):'locked')
     render(out.msg)
    }
   }
   return
  }
  if(b.id==='recall'){room?.pet();audio.cue('bond');notice.textContent=memory(save.p,id);return}
  if(b.id==='stableJournal'){close();openJournal();return}
  if(d.tab!==undefined){
   room?.cancelFit()
   tab=+d.tab;id=save.p.mount;dye=save.p.dye;outfit=save.p.outfit;body.scrollTop=0
   audio.cue('mapOpen')
  }else if(d.hook!==undefined){hook=+d.hook;audio.cue(hook===1?'quill':'uiSoft')}
  else if(d.song!==undefined){save.change(p=>chooseCall(p,id,+d.song!));nextCall=0;$('callHorse').click()}
  else if(d.horse!==undefined){
   room?.cancelFit();id=+d.horse;audio.cue('horse')
   const set=id===save.p.mount?save.p:save.p.homeRail?.gear[id]??save.p
   dye=set.dye;outfit=set.outfit
  }
  else if(d.suit!==undefined){room?.cancelFit();outfit=+d.suit;audio.cue('cloth')}
  else if(d.dye!==undefined){room?.cancelFit();dye=+d.dye;audio.cue('cloth')}
  else return
  render(d.song!==undefined?'♪ '+songs[+d.song]+' · '+save.p.names[id]:'')
  if(!b.isConnected){
   const key=Object.keys(d)[0]
   body.querySelector<HTMLButtonElement>('[data-'+key+'="'+d[key]+'"]')?.focus({preventScroll:true})
  }
 }
 $('rideNow').onclick=$('exitBarn').onclick=close
 $('turnLeft').onclick=()=>{audio.unlock();audio.cue('turn');room?.rotate(-.47)}
 $('turnRight').onclick=()=>{audio.unlock();audio.cue('turn');room?.rotate(.47)}
 $('autoSpin').onclick=()=>{audio.unlock();audio.cue('uiSoft');spin=!spin;$('autoSpin').textContent=spin?'Stop':'Rotate'}
 let nextCall=0
 $('callHorse').onclick=()=>{
  if(performance.now()<nextCall)return
  nextCall=performance.now()+1450
  const personal=save.p.bonds[id].length>=9,motif=personal?save.p.homeRail?.songs[id]??0:0
  audio.unlock();audio.cue('pet');audio.chime(0,save.p.seals.includes(10),personal?1+id*.15+.06:1,motif)
  room?.pet()
  if(!document.documentElement.classList.contains('quiet'))notice.textContent=personal?'♪ '+songs[motif]:save.p.seals.includes(10)?'♪ Three bells answer':'♪ Two clear notes'
 }
 $('saveState').onclick=()=>{save.retry();notice.textContent=save.warning||'Progress saved.';warning()}
 bay.onclick=e=>{
  if(tab!==3||!room)return
  const index=room.pick(e.clientX,e.clientY)
  if(index>=0)body.querySelector<HTMLButtonElement>('[data-hook="'+index+'"]')?.click()
 }
 bay.onpointerdown=e=>{if(tab===3)return;drag=e.pointerId;lastX=e.clientX;bay.setPointerCapture(drag)}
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
