import {keyName,usesTouch} from '../ui/options.ts'
import {setWaypointArrow,$} from '../ui/ride.ts'
import {CaptionFeed} from '../ui/caption.ts'
import type {RideState} from '../ride/horse.ts'
import type {Save} from '../progress/save.ts'
import {distance,extent} from './land.ts'
import {chart,xy,coord} from './chart.ts'
import {region,outposts,quarters} from './rim.ts'
import {endings,fragments,count,unlocked,type Expedition} from './expedition.ts'

export function guide(game:HTMLElement,store:Save,travel:()=>void,leave:()=>void,close:()=>void,revisit:(i:number)=>void){
 const map=$('atlas'),valley=game.querySelector('header .caps')!,label=$('valleyMap').querySelector('span')!
 const help=$('ridePage').querySelector('p')!,original=help.textContent
 const title=$('settings').querySelector('.caps')!,oldTitle=title.textContent
 game.insertAdjacentHTML('beforeend','<button class="forestBtn" id="echoCall" hidden>Neigh</button><button id="jungleRide" class="forestBtn">Forgotten Jungle <kbd>J</kbd></button>')
 $('atlasHead').insertAdjacentHTML('afterend','<button id="jungleTravel" class="forestBtn">Free ride · The Forgotten Jungle →</button>')
 map.insertAdjacentHTML('beforeend',`
 <section id="chart">
  <div><div class="caps">Free ride &nbsp; / &nbsp; ${(extent*extent*4/1e6).toFixed(2)} km²</div><h1>The Forgotten Jungle</h1>
   <img width="720" height="720" id="forestMap" alt="Jungle trails, discoveries and rider heading">
   <button id="clearPin" class="forestBtn" hidden>Clear pin</button>
  </div>
  <div id="fieldNotes">
   <div class="caps">Expedition journal</div>
   <h2 id="forestScore"></h2>
   <p>Tap the chart to set a compass pin. Ride south from the gate to find the flooded forest.</p>
   <p id="rimCount"></p><button class="forestBtn" id="starwake" hidden></button><p id="hiddenCount"></p><p id="forestGoal"></p><div id="discovered"></div>
   <button id="phantom" class="forestBtn"></button>
   <button id="foldChart" class="forestBtn">Continue riding</button>
   <button id="leaveJungle">Return to Emerald Valley</button>
  </div>
 </section>`)
 $('jungleRide').onclick=$('jungleTravel').onclick=travel
 $('leaveJungle').onclick=leave;$('foldChart').onclick=close
 const paint=()=>{$('phantom').textContent=store.p.jungle.phantom?'Switch to stable coat':'Wear Jungle Phantom coat'}
 $('phantom').onclick=()=>{if(unlocked(store.p.jungle.done)){store.change(p=>{p.jungle.phantom=!p.jungle.phantom});paint()}}
 const feed=new CaptionFeed()
 let introDone=false
 function mode(on:boolean){
  feed.reset();introDone=false
  if(!on){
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
  if(j.pin){
   c.save();c.strokeStyle='#ff9576';c.lineWidth=3;c.setLineDash([6,7])
   c.beginPath();c.moveTo(xy(h.x),xy(h.z));c.lineTo(xy(j.pin.x),xy(j.pin.z));c.stroke()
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
  if(data.known||seen||data.explored)notes.textContent='Select a discovery to ride from there.'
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
  const secret=j.secret,puzzle=secret&&!j.solved
  const q=puzzle?secret:j.target,site=puzzle?undefined:j.site
  const call=j.canCall
  $('echoCall').hidden=!call
  const hint=puzzle?(j.close?secret.tip+(j.held?' …':''):'Approach the circle of light'):''
  if(call)$('echoCall').textContent=usesTouch()?'Neigh':'Neigh · '+keyName('KeyH')
  const near=j.sites.find(s=>s.kind==='trial'&&distance(h,s)<27)
  const v=j.voyage
  const show=(id:string,text:string)=>{if($(id).textContent!==text)$(id).textContent=text}
  show('destination',secret?.name??site?.name??v.place?.title??region(h.x,h.z))
  const goal=q??(site?.kind==='deer'?site:undefined)??v.target??(v.hint?undefined:j.pin)
  setWaypointArrow(goal?Math.atan2(goal.x-h.x,h.z-goal.z)-h.yaw:null)
  show('distance',goal?Math.round(distance(h,goal))+' m':['N','NE','E','SE','S','SW','W','NW'][(Math.round(h.yaw*4/Math.PI)%8+8)%8])
  const timing=site?.kind==='trial'&&q&&q.z<h.z&&(h.z-q.z)/Math.max(1,h.speed)
  const cue=!!timing&&timing<.62&&timing>.12
  const now=performance.now()
  let key='',text='',sticky=false
  if(v.canCall&&v.window){
   key='eclipse-open';text=v.hint;sticky=true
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
  }else if(!introDone&&h.distance<16){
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
