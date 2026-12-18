import {dispatchDesk,type Dispatch} from './dispatch.ts'
import {subVistas} from '../ui/worlds.ts'
import {approach,checkpoints,station,eastRoad} from './deliveryRoad.ts'
import {keyName,usesTouch} from '../ui/options.ts'
import {setWaypointArrow,$} from '../ui/ride.ts'
import {CaptionFeed} from '../ui/caption.ts'
import type {RideState} from '../ride/horse.ts'
import type {Save} from '../progress/save.ts'
import {distance,extent} from './land.ts'
import {postRoad,home,clearing} from './postRoad.ts'
import {chart,xy,coord} from './chart.ts'
import {region,outposts,quarters} from './rim.ts'
import {endings,fragments,count,unlocked,type Expedition} from './expedition.ts'

export function guide(game:HTMLElement,store:Save,travel:()=>void,leave:()=>void,close:()=>void,revisit:(i:number)=>void,act:Dispatch,showMap:()=>void){
 const map=$('atlas'),valley=game.querySelector('header .caps')!,label=$('valleyMap').querySelector('span')!
 const help=$('ridePage').querySelector('p')!,original=help.textContent
 const title=$('settings').querySelector('.caps')!,oldTitle=title.textContent
 game.insertAdjacentHTML('beforeend','<button class="forestBtn" id="echoCall" hidden>Neigh</button><button id="jungleRide" class="forestBtn" title="Enter The Forgotten Jungle · J"><svg aria-hidden="true" viewBox="0 0 24 24" width="20"><path d="M12 2C7 8 6 14 12 21C18 14 17 8 12 2Z"/></svg><span>Forgotten Jungle</span><kbd>J</kbd></button>')
 if(!$('jungleTravel'))$('worldCards').insertAdjacentHTML('beforeend','<button id="jungleTravel" class="forestBtn">Free ride · The Forgotten Jungle →</button>')
 map.insertAdjacentHTML('beforeend',`
 <section id="chart">
  <div><div class="caps">Free ride &nbsp; / &nbsp; ${(extent*extent*4/1e6).toFixed(2)} km²</div><h1>The Forgotten Jungle</h1>
   <img width="720" height="720" id="forestMap" alt="Jungle trails, discoveries and rider heading">
   <button id="clearPin" class="forestBtn" hidden>Clear pin</button>
  </div>
  <div id="fieldNotes">
   <div class="regionBanner"><img src="${subVistas.jungle}" alt=""><div><b>Story Expedition · Open Canopy</b><small>Click the map to place a compass pin, revisit solved sites, or ride south to Moonfen.</small></div></div>
   <div class="caps">Expedition journal</div>
   <h2 id="forestScore"></h2>
   <p id="rimCount"></p><button class="forestBtn" id="starwake" hidden></button><p id="hiddenCount"></p><p id="forestGoal"></p><div id="discovered"></div>
   <button id="phantom" class="forestBtn"></button>
   <button id="foldChart" class="forestBtn">Continue riding</button>
   <button id="leaveJungle">Return to Emerald Valley</button>
  </div>
 </section>`)
 $('jungleRide').onclick=travel;$('jungleTravel').onclick=travel
 $('leaveJungle').onclick=leave;$('foldChart').onclick=close
 const paint=()=>{$('phantom').textContent=store.p.jungle.phantom?'Switch to stable coat':'Wear Jungle Phantom coat'}
 $('phantom').onclick=()=>{if(unlocked(store.p.jungle.done)){store.change(p=>{p.jungle.phantom=!p.jungle.phantom});paint()}}
 const post=dispatchDesk(game,close,act,showMap)
 const feed=new CaptionFeed()
 let introDone=false
 function mode(on:boolean){
  feed.reset();introDone=false
  if(!on){
   post.clear()
   for(const id of ['forestMap','clearPin','starwake'])$(id).onclick=null
   $('discovered').replaceChildren()
  }
  game.classList.toggle('jungle',on)
  game.classList.remove('riding')
  map.setAttribute('aria-label',on?'Forgotten Jungle map':'Emerald Valley routes')
  label.textContent=on?'Field map':'Valley map'
  valley.textContent=on?'Forgotten Jungle':'Emerald Valley'
  title.textContent=on?'Wildrein / Forgotten Jungle':oldTitle
  help.textContent=on?'Ride freely. Find camps, watch wildlife and follow glowing seals. Cross rope bridges at a canter. Open the field map to leave.':original
  $('recover').textContent=on?'Return to last discovery':'Return to trail'
  $('direction').textContent='';$('toast').classList.remove('ready')
 }
 function open(j:Expedition,h:RideState){
  const data=j.book
  post.open(j,h,store.p)
  if(!j.delivery.discovered)$('niaRoute').onclick=()=>{
   j.pin=outposts[4];open(j,h)
  }
  $('forestScore').textContent=count(data.done)+' / '+j.sites.length+' stories complete'
  $('forestGoal').textContent=store.warning||(unlocked(data.done)?'Jungle Phantom awakened · This coat is yours in the jungle.':'Awaken the Jungle Phantom by finishing six stories, including one buried temple.')
  $('phantom').hidden=!unlocked(data.done);paint()
  const notes=$('discovered');notes.replaceChildren()
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=720
  const c=sheet.getContext('2d')!
  c.drawImage(chart(),0,0)
  const field=$<HTMLImageElement>('forestMap')
  field.onclick=e=>{
   const r=field.getBoundingClientRect()
   j.pin={x:coord((e.clientX-r.left)/r.width),z:coord((e.clientY-r.top)/r.height)}
   open(j,h)
  }
  $('clearPin').hidden=!j.pin
  $('clearPin').onclick=()=>{j.pin=undefined;open(j,h)}
  if(j.delivery.discovered){
   c.save();c.strokeStyle='#ff6f4a';c.lineWidth=5;c.beginPath()
   for(let s=0;s<=checkpoints.at(-1)!;s+=5){const p=station(s);c.lineTo(xy(p.x),xy(p.z))}
   c.stroke();c.restore()
  }
  if(j.pin){
   c.save();c.strokeStyle='#ff9576';c.lineWidth=3;c.setLineDash([6,7])
   c.beginPath()
   if(j.eastbound){for(const p of eastRoad)c.lineTo(xy(p.x),xy(p.z))}
   else{c.moveTo(xy(h.x),xy(h.z));c.lineTo(xy(j.pin.x),xy(j.pin.z))}
   c.stroke()
   c.setLineDash([]);c.beginPath();c.arc(xy(j.pin.x),xy(j.pin.z),11,0,6.29);c.stroke()
   c.restore()
   $('clearPin').textContent='Clear pin · '+Math.round(distance(j.pin,h))+' m'
  }
  $('rimCount').textContent=count(data.stars??0)+' / 4 stars  ·  '+count(data.explored??0)+' / 12 outer stops'
  $('starwake').hidden=data.stars!==15
  $('starwake').textContent=data.starwake?'Turn off Starwake':'Wear Starwake'
  $('starwake').onclick=()=>{store.change(p=>{p.jungle.starwake=!p.jungle.starwake});open(j,h)}
  const seen=data.rumours??0
  $('hiddenCount').textContent=seen?count(data.awakened??0)+' / 6 hidden places awakened':''
  if(!j.wren.memory&&(data.known||seen||data.explored))notes.textContent='Select a discovery to ride from there.'
  const w=j.wren
  notes.scrollTop=0
  if(w.memory){
   const note=document.createElement('button'),info=document.createElement('small')
   note.id='postRoad';note.className='returnSite'
   note.textContent=w.stage==='home'?'The Empty Saddle ✓ · Visit Wren →':'The Empty Saddle · Return to Wren →'
   info.textContent=w.journal;note.append(info)
   note.onclick=()=>{close();revisit(-50)}
   notes.append(note)
   if(w.stage==='home'){
    const letter=document.createElement('dialog')
    const read=document.createElement('button')
    read.id='readMail';read.textContent='Read Nell’s letter  →'
    read.onclick=()=>letter.showModal()
    letter.setAttribute('aria-label','Letter from the mailbag')
    letter.id='saltwindMail'
    letter.innerHTML=`<h2>Letter from the mailbag</h2>
    <svg viewBox="0 0 285 76" role="img" aria-label="Half a torn lighthouse sketch, beam pointing inland">
     <path d="M0 64Q24 53 46 63T92 63M2 71Q24 60 46 70T92 70M72 70L110 46L134 54L173 44L196 51L234 38L277 57M108 48L113 21H125L130 51M110 21H128V12L119 5L110 12ZM114 12V21M124 12V21M129 14L268 3M129 18L260 32M189 48V32M183 39L189 30L195 39M237 40V25M231 32L237 22L243 32" fill="none" stroke="currentColor" stroke-width="2"/>
    </svg>
    <p>Kit,</p><p>If Wren comes in alone, leave the lamp on. I took the last boat to find the keeper. The night the river rose, his light swept across our kitchen wall. Why was he pointing it inland?</p>
    <p>Give the rider who brings her back my brass stirrup. Wren will know the sound of it.</p><p>— Nell</p><form method="dialog"><button>Fold letter</button></form>`
    notes.append(read,letter)
   }
   c.save();c.strokeStyle='#93f3d1';c.lineWidth=5;c.beginPath()
   for(let s=clearing;s<=home;s+=5){const p=postRoad(s);c.lineTo(xy(p.x),xy(p.z))}
   c.stroke();c.fillStyle='#fff3cd';c.beginPath();c.arc(xy(w.body.x),xy(w.body.z),10,0,Math.PI*2);c.fill();c.restore()
  }
  outposts.forEach((p,i)=>{
   if(!(data.explored&1<<i))return
   const done=data.stars&1<<i,q=quarters[i]
   const note=document.createElement('button')
   note.className='returnSite';note.textContent=(q?'✦ ':'◆ ')+p.name+(done?' ✓':'')+' →'
   if(q){
    const info=document.createElement('small')
    info.textContent=done?q.record:q.title;note.append(info)
   }
   note.onclick=()=>{close();revisit(-20-i)};notes.append(note)
   c.save();c.fillStyle=done?'#baffdb':'#fff0aa';c.strokeStyle='#081e23';c.lineWidth=4
   c.font='bold 32px Georgia';c.textAlign='center'
   const symbol=q?'✦':'◆'
   c.strokeText(symbol,xy(p.x),xy(p.z)+10);c.fillText(symbol,xy(p.x),xy(p.z)+10)
   c.restore()
  })
  j.secrets.forEach((s,i)=>{
   if(!(seen&1<<i))return
   const done=data.awakened&1<<i
   const note=document.createElement('button'),detail=document.createElement('small')
   note.className='returnSite'
   note.textContent='✧ '+s.name+(done?' ✓':'')+' →'
   detail.textContent=done?s.record:s.tip
   note.append(detail);notes.append(note)
   note.onclick=()=>{close();revisit(-i-1)}
   c.fillStyle=done?'#97f5d0':'#ffd983';c.font='bold 32px Georgia'
   c.fillText('✧',xy(s.x)-12,xy(s.z)+10)
  })
  j.sites.forEach((s,i)=>{
   if(!(data.known&1<<i))return
   const done=data.done&1<<i,best=data.times[i-12]
   const note=document.createElement('button')
   note.className='returnSite'
   note.onclick=()=>{close();revisit(i)}
   note.textContent=(i+1)+' · '+s.name+(done?' ✓':'')+(best?' · '+(best/60).toFixed(1)+'s':'')+'   →'
   if(!done||endings[i]){
    const detail=document.createElement('small')
    detail.textContent=done?endings[i]:fragments[i];note.append(detail)
   }
   notes.append(note)
   c.beginPath();c.arc(xy(s.x),xy(s.z),16,0,6.29);c.fillStyle=done?'#84e8bb':'#ffcb70';c.fill()
   c.fillStyle='#102e28';c.font='bold 19px sans-serif';c.textAlign='center';c.fillText(String(i+1),xy(s.x),xy(s.z)+6);c.textAlign='left'
  })
  c.save();c.translate(xy(h.x),xy(h.z));c.rotate(h.yaw)
  c.fillStyle='white';c.strokeStyle='#0d2626';c.lineWidth=4
  c.beginPath();c.moveTo(0,-17);c.lineTo(12,13);c.lineTo(0,8);c.lineTo(-12,13);c.closePath();c.stroke();c.fill();c.restore()
  $<HTMLImageElement>('forestMap').src=sheet.toDataURL()
 }
 function draw(j:Expedition,h:RideState){
  if(post.draw(j,h))return
  const secret=j.secret,puzzle=secret&&!j.solved
  const q=puzzle?secret:j.target,site=puzzle?undefined:j.site
  const call=j.canCall
  $('echoCall').hidden=!call
  const hint=puzzle?(j.close?secret.tip+(j.held?' …':''):'Approach the circle of light'):''
  if(call)$('echoCall').textContent=usesTouch()?'Neigh':'Neigh · '+keyName('KeyH')
  const near=j.sites.find(s=>s.kind==='trial'&&distance(h,s)<27)
  const v=j.voyage
  const show=(id:string,text:string)=>{if($(id).textContent!==text)$(id).textContent=text}
  const w=j.wren
  show('destination',secret?.name??site?.name??v.place?.title??(w.nearby?(w.stage==='home'?'Saltwind':'The Empty Saddle'):region(h.x,h.z)))
  const goal=j.eastbound?approach(h)??j.pin:q??(site?.kind==='deer'?site:undefined)??v.target??w.goal??(v.hint?undefined:j.pin)
  setWaypointArrow(goal?Math.atan2(goal.x-h.x,h.z-goal.z)-h.yaw:null)
  show('distance',goal?Math.round(j.eastbound?distance(h,outposts[4]):goal===w.goal&&w.remaining!==undefined?w.remaining:distance(h,goal))+' m':['N','NE','E','SE','S','SW','W','NW'][(Math.round(h.yaw*4/Math.PI)%8+8)%8])
  const timing=site?.kind==='trial'&&q&&q.z<h.z&&(h.z-q.z)/Math.max(1,h.speed)
  const cue=!!timing&&timing<.62&&timing>.12
  const now=performance.now()
  let key='',text='',sticky=false
  if(w.listening&&w.hint){
   key='boots:'+w.hint;text=w.hint;sticky=true
  }else if(j.eastbound){
   key='east-road';text=store.p.settings.assist?'Reedwatch · Hold forward on the east road':'Turn south and follow the east road from Moonfen'
  }else if(v.canCall&&v.window){
   key='eclipse-open';text=v.hint;sticky=true
  }else if(w.hint&&!site&&!puzzle&&!v.hint){
   key='mail:'+w.hint;text=w.hint;sticky=w.canCall||w.waiting
  }else if(j.until>h.tick&&!(v.index===1&&v.step>0&&!v.solved)){
   key='notice:'+j.until+':'+j.notice;text=j.notice;sticky=true
  }else if(puzzle){
   key='puzzle:'+j.hidden+':'+j.close;text=hint;sticky=j.held>0
  }else if(site){
   if(site.kind==='trial'){
    key='trial:'+j.active+':'+j.step;text=j.hint;sticky=cue||h.speed>1.5
   }else if(site.kind==='deer'){
    key='deer:'+j.active;text=j.hint;sticky=j.still>0
   }else{
    key='site:'+j.active+':'+j.step;text=j.hint
   }
  }else if(v.hint){
   key='rim:'+v.index+':'+v.step;text=v.hint;sticky=true
  }else if(near){
   key='near:'+near.name;text='Ride north under the start arch to begin'
  }else if(!introDone&&h.distance<16&&!w.nearby){
   key='jungle-intro';text='Ride freely · Follow the clay or explore the undergrowth'
  }else if(h.exhausted){
   key='exhausted';text='Ease sprint to recover'
  }
  const shown=feed.step(key,text,now,sticky)
  if(h.distance>=16||(key==='jungle-intro'&&!shown))introDone=true
  $('toast').classList.toggle('ready',cue&&!!shown)
  show('toast',shown)
 }
 return {mode,open,draw}
}
