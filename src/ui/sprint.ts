import {matchPace,togetherTicks} from '../progress/cup.ts'
import './sprint.css'
import {animateLaurel,FRAMES,playOnce} from './motion.ts'
import {CaptionFeed} from './caption.ts'
import {keyName,prefix,usesTouch} from './options.ts'
import {$} from './ride.ts'
import {route,contracts,lap,laps,anchors,finish,obstacles,station} from '../race/course.ts'
import {nextEffort,riders} from '../race/opponent.ts'
import type {Sprint} from '../race/race.ts'
import {medal,comparison} from '../progress/performance.ts'
import {tierFor} from '../progress/ladder.ts'
export {medal}
const ordinal=['','1st','2nd','3rd','4th','5th','6th']
export function stopwatch(ticks:number){
 const n=Math.round(Math.max(0,ticks)*100/60)
 return Math.floor(n/6000)+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0')
}
const colours=riders.map(r=>'#'+r.silk.toString(16).padStart(6,'0'))
const flag='<svg viewBox="0 0 26 28" width="24" height="27" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M4 26V3"/><path fill="#ec5941" d="M5 4Q10 1 15 4T25 4l-4 5 4 6q-5 3-10 0T5 15Z"/><path fill="none" stroke="#ffcf77" stroke-width="2" d="M5 7q5-3 10 0t8 0"/></svg>'
export function sprintHud(game:HTMLElement){
 const dialog=$('pauseTitle').closest('dialog')!
 const help=dialog.querySelector('p')!,oldHelp=help.textContent
 const assist=document.createElement('label')
 assist.id='guideLine';assist.innerHTML='Follow trail and race bends <input type="checkbox" id="assist" checked>'
 help.after(assist)
 $('recover').insertAdjacentHTML('afterend','<button id="free">Leave sprint</button>')
 game.insertAdjacentHTML('beforeend',`
 <button id="raceEntry">`+flag+`<span>Red Sail Sprint</span><kbd>G</kbd></button>
 <section id="sprintHud">
  <div id="standing"><div><strong id="place"></strong><span> / 6</span></div><div><b class="caps" id="leg"></b><div id="clock"></div></div></div>
  <div id="ribbon"><i id="progress"></i>`+anchors.map(a=>'<em style="left:'+100*a.s/finish+'%"></em>').join('')+`</div>
  <div id="pursuit"></div><span id="paceGap"></span><span id="flowBadge" hidden></span>
  <div id="raceCue" role="status"></div>
  <div id="release"></div>
  <button id="neigh" hidden><svg width="23" height="23" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 24C3 15 7 9 14 7l2-5 2 6 5 7-3 3-6-3c-2 3-2 6-1 9M4 14l-2 1 4-6 6-3M16 11h1M23 10l3-1M22 6l2-3"/></svg>Neigh <kbd></kbd></button>
  <div id="coach"></div>
 </section>
 <dialog id="podium" aria-labelledby="resultTitle">
 <div class="caps" id="raceTitle">Red Sail Sprint &nbsp; / &nbsp; Orchard</div>
 <div class="finishLine"><div class="finishHead"><span id="resultBadge" aria-hidden="true"></span><h1 id="resultTitle"></h1></div><strong id="finishTime"></strong></div>
 <div id="score"></div>
 <div id="tableLabel" class="caps">Field at your finish</div>
 <ol id="standings"></ol>
 <div id="best"></div>
 <section id="nextRide"><small class="caps" id="nextTag"></small><div id="nextDetail"></div><div id="nextChoices"><button id="continueRace" autofocus></button><button id="alternateRace" hidden></button></div></section>
 <footer><button id="roam">Free ride</button><button id="resultJournal">Journal</button><button id="again">Rematch ↻</button></footer></dialog>`)
 const podium=$<HTMLDialogElement>('podium')

 let last=-500,alert='',until=-500,lastCue='',total=0,pb=Infinity,split=0,lastPlace='',lastRelease='',lastResultId=-1
 const coachFeed=new CaptionFeed(),cueFeed=new CaptionFeed()
 const set=(id:string,value:string)=>{const element=$(id);if(element.textContent!==value)element.textContent=value}
 function mode(active:boolean){
  coachFeed.reset();cueFeed.reset()
  $('neigh').hidden=true
  game.classList.remove('rearing')
  game.classList.toggle('racing',active)
  if(active)$('ribbon').innerHTML='<i id="progress"></i>'+anchors.map(a=>'<em style="left:'+100*a.s/finish+'%"></em>').join('')
  help.textContent=active?'Pass between the flags. Steer to change lines, jump the rails and duck under the cloth. Go wide to bypass. Recovering costs time.':oldHelp
  set('recover',active?'Return to last gate':'Return to trail')
  set('restart',active?'New race':'Restart')
  last=-500;alert='';until=-500;lastCue='';split=0;lastPlace='';lastRelease=''
  $('listen').textContent=''
  for(const id of ['jump','duck','toast'])$(id).classList.remove('ready')
  if(podium.open)podium.close()
 }
 function message(text:string,tick:number){alert=text;until=tick+77}
 function update(r:Sprint,signal:(low:boolean)=>void){
  const e=r.player,h=e.h,t=r.tick
  if(t-last<2&&!r.result)return
  last=t
  if(t<=6||!$('neigh').hidden||game.classList.contains('rearing')){
   const available=!r.tour&&r.call.available(t)
   const button=$('neigh')
   if(button.hidden!==!available)button.hidden=!available
   if(available){
    const hint=button.querySelector('kbd')!
    if(hint.textContent!==keyName('KeyH'))hint.textContent=keyName('KeyH')
   }
   game.classList.toggle('rearing',!!h.rear)
  }
  if(t>0&&t<=12&&r.call.strong&&alert!=='Flying start')message('Flying start',t)
  const ahead=r.order[r.place-2],other=r.cupRival?r.pack[r.cupRival]:ahead??r.order[1]
  const inFront=other.s>e.s
  const next=anchors.slice(1).find(a=>a.s>e.s)??anchors.at(-1)!
  const final=e.s>finish-155
  set('leg',final?'Home straight':next.name+'  ·  '+Math.max(0,Math.ceil(next.s-e.s))+' m')
  set('clock',r.tour?'Untimed':(laps>1?'Lap '+(e.s>=lap?2:1)+'/2 · ':'')+stopwatch(t))
  const nextPlace=r.tour?'◇':ordinal[r.place]
  if(nextPlace!==lastPlace){lastPlace=nextPlace;set('place',nextPlace);if(nextPlace!=='◇')playOnce($('place'),FRAMES.place,185)}
  $('place').nextElementSibling!.textContent=r.tour?'':' / 6'
  $('progress').style.transform='scaleX('+Math.max(0,Math.min(1,e.s/finish))+')'
  const margin=r.cupRival?Math.hypot(h.x-other.h.x,h.z-other.h.z):Math.abs(other.s-e.s)
  const otherName=riders[other.id].name
  $('pursuit').style.borderColor=t<until||t<1?'':colours[other.id]
  if(e.splits.length>split){
   split=e.splits.length
   if(split>1&&t-e.splits.at(-1)!<30)message(anchors[split-1].name+'  ·  '+stopwatch(e.splits[split-1]),t)
  }
  let pursuit=otherName+'   '+(margin<.85?'alongside':(Math.round(margin*10)/10)+' m '+(inFront?'ahead':'behind'))
  if(r.cupRival){
   if(isFinite(other.time))pursuit=otherName+' finished'
   else if(e.s<80)pursuit+=' · Pair in '+Math.ceil(80-e.s)+' m'
   else if(r.pairedTicks===togetherTicks)pursuit+=' · ◆ Paired'
   else pursuit+=(matchPace(r)?' · ◆ ':' · ◇ ')+(Math.floor(r.pairedTicks/6)/10).toFixed(1)+'/4 s'
  }
  if(t<until)pursuit=alert
  if(t<1)pursuit=r.cupRival?'Silk '+(route+1)+'/3  ·  '+otherName+' & '+riders[other.id].mount:contracts.events[route]+'   ·   '+(finish/1000).toFixed(2)+' km'
  set('pursuit',r.tour?contracts.events[route]+'  ·  Trail ride':pursuit)
  const gap=r.paceGap
  set('paceGap',gap===undefined?'':Math.abs(gap)<.5?'PB · Level':'You’re '+Math.round(Math.abs(gap))+' m '+(gap>0?'behind':'ahead of')+' PB')
  const flowEl=$('flowBadge')
  if(h.flow>=2&&!r.tour){
   flowEl.hidden=false
   const label=h.flow>=5?'5× WINDBORNE':h.flow+'× Flow'
   if(flowEl.textContent!==label){flowEl.textContent=label;playOnce(flowEl,FRAMES.settle,170)}
   flowEl.dataset.tier=h.flow>=5?'max':h.flow>=3?'high':'mid'
  }else flowEl.hidden=true
  const releaseText=r.tour?'':e.delay?'Regrouping':t<=0?String(Math.max(1,Math.ceil(-t/60))):t<40?'Ride!':''
  if(releaseText!==lastRelease){lastRelease=releaseText;set('release',releaseText);if(releaseText)playOnce($('release'),FRAMES.countdown,265)}
  const now=performance.now()
  const hint=usesTouch()?'Push the stick forward  ·  Steer to pass':keyName('KeyW')+'  Ride     '+keyName('KeyA')+' / '+keyName('KeyD')+'  '+(r.assisted?'Choose line':'Steer')+'     '+keyName('ShiftLeft')+'  Sprint'
  const coachKey=r.tour?'':t<85||h.distance<2?'start:'+hint:h.exhausted?'exhausted':''
  const coachText=r.tour?'':t<85||h.distance<2?hint:h.exhausted?'Ease sprint to recover':''
  set('coach',coachFeed.step(coachKey,coachText,now,false))
  const o=nextEffort(e),ford=route===2&&o?.s===577,ready=o&&!(ford&&e.d< -3.4)&&Math.abs(e.d)<station(o.s).w-1.15&&h.grounded&&!h.gather&&h.speed>3
  const eta=o?(o.s-e.s)/Math.max(3,h.speed):99
  let cueKey='',cueText='',action='',stickyCue=false
  if(o&&eta<2.05&&ready&&!e.delay){
   const rightNow=eta<(o.duck?.52:.60)&&eta>.08
   if(lastCue!==o.label){lastCue=o.label;signal(o.duck)}
   const key=prefix(o.duck?'KeyE':'Space')
   const holdingDuck=o.duck&&h.duck>.6
   cueText=o.label+'  ·  '+(holdingDuck?'Stay low':key+(o.duck?'↓ Duck':'↑ Jump')+(rightNow?' now':' ahead'))
   stickyCue=rightNow||holdingDuck
   cueKey='effort:'+o.label+':'+o.s+':'+(holdingDuck?'hold':rightNow?'now':'ahead')
   if(rightNow)action=o.duck?'duck':'jump'
  }else if(route===2&&e.s>462&&e.s<577){
   cueKey=e.d< -3.4?'fork:willow':'fork:rail'
   cueText=e.d< -3.4?'Willow cut · Low grip':'Left through water · Right over rail'
  }else if(t>0&&!r.assisted&&Math.cos(h.yaw-station(e.s).yaw)<0){
   cueKey='wrongway'
   cueText='Wrong way  ·  Return to gate'
  }
  const shownCue=cueFeed.step(cueKey,cueText,now,stickyCue)
  set('raceCue',shownCue)
  $('raceCue').classList.toggle('ready',!!action&&!!shownCue)
  for(const id of ['jump','duck'])$(id).classList.toggle('ready',action===id)
 }
 function settle(r:Sprint,prior:number,xp:number,player:string,unlock:string,priorMedal=0,resultId=0){
  if(!r.result||podium.open)return
  const m=r.result
  total=xp;pb=prior||Infinity
  const improved=m.ticks<pb&&isFinite(pb),firstWin=m.place===1&&priorMedal!==1
  pb=Math.min(pb,m.ticks)
  set('raceTitle',contracts.events[route]+'  /  '+medal(route,m.ticks)+' time  ·  '+comparison(route,m.ticks,prior))
  set('resultTitle',m.place===1?'Victory':ordinal[m.place]+' place')
  set('finishTime',stopwatch(m.ticks))
  const tier=tierFor('valley-'+route,m.ticks/60)
  const flowBonus=r.player.h.maxFlow*5
  const flowText=r.player.h.maxFlow>=2?' · '+r.player.h.maxFlow+'× Flow (+'+flowBonus+' g)':''
  set('score',m.clean+'/'+obstacles.length+' clean   ·   '+m.passes+' passes   ·   +'+m.xp+' XP · +'+(25+(6-m.place)*5)+' gold'+(tier!=='None'?' · '+tier:'')+flowText)
  $('standings').innerHTML=m.order.map((id,i)=>`<li class="`+(id?'':'you')+`"><span>`+(i+1)+`</span><i style="background:`+colours[id]+`"></i><b>`+riders[id].name+`</b><small>`+riders[id].mount+`</small><span>`+(isFinite(m.times[id])?stopwatch(m.times[id]):Math.ceil(m.distances[id])+' m left')+`</span></li>`).join('')
  const text=$('standings').querySelector('.you small')
  if(text)text.textContent=player
  set('best',(improved?'New best':'Best time')+'  '+stopwatch(pb)+'    ·    '+total+' XP'+unlock)
  const freshResult=resultId!==lastResultId
  lastResultId=resultId
  podium.showModal()
  podium.scrollTop=0
  animateLaurel($('resultBadge'),firstWin||improved,freshResult)
  playOnce($('resultTitle'),FRAMES.resultTitle,360)
  ;[...$('standings').children].forEach((row,i)=>playOnce(row,FRAMES.row,225,30*i))
 }
 return {mode,podium,update,message,settle}
}
