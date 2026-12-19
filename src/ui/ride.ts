import './ride.css'
import {prefix,usesTouch,keyName} from './options.ts'
import type {RideState} from '../ride/horse.ts'
import {approach} from '../ride/efforts.ts'
import type {Trail} from '../ride/trail.ts'
import {FRAMES,leanNote,playOnce} from './motion.ts'
import {CaptionFeed,readDurationMs} from './caption.ts'
const icon=(body:string)=>`<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">${body}</svg>`
const speaker=icon('<path d="M3 9h4l5-4v14l-5-4H3z"/><path class="wave" d="M16 9q3 3 0 6m3-9q5 6 0 12"/><path class="silent" d="m16 10 5 5m0-5-5 5"/>')
const emblem=icon('<path d="M6 3C-4 26 28 26 18 3l-4 1.5c7 16-11 16-4 0z"/><path d="M12 2v6m-2-3h4"/>')
export const $=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E
const compass='<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M12 3.2L18.4 18.8L12 15.1L5.6 18.8Z" fill="#ffda86" stroke="#102e2b" stroke-width="1.6" stroke-linejoin="round"/></svg>'
let arrowDeg=0,arrowInit=false
export function setWaypointArrow(angleRad:number|null){
 const arrow=document.getElementById('navArrow')
 if(!arrow)return
 if(angleRad===null||!Number.isFinite(angleRad)){arrow.hidden=true;return}
 arrow.hidden=false
 const target=angleRad*180/Math.PI
 if(!arrowInit){arrowDeg=target;arrowInit=true}
 else{
  let diff=(target-arrowDeg)%360
  if(diff>180)diff-=360
  if(diff<-180)diff+=360
  arrowDeg+=diff
 }
 arrow.style.transform='rotate('+arrowDeg.toFixed(1)+'deg)'
}
export function hud(parent:HTMLElement,trail:Trail,signal:(duck:boolean)=>void){
 parent.insertAdjacentHTML('beforeend',`
 <div id="shade"></div><header><span class="mark">${emblem}</span><div><b class="caps">Emerald Valley</b>
 <div class="title"><span id="destination">Oak Bridge</span></div></div></header>
 <div id="waypoint"><span id="navArrow" aria-hidden="true">${compass}</span><span id="distance">83 m</span></div>
 <div id="direction"></div><div id="trailHelp" hidden>
  <div class="caps" id="retryTitle"></div>
  <div id="retryMessage"></div>
  <button id="rejoin" hidden>Return to trail</button>
  <button id="steady" hidden>Steady approach</button>
 </div>
 <nav><button aria-label="Mute audio" title="Sound · M" id="mute">${speaker}</button>
 <button aria-label="Change camera" title="Camera · C" id="view">${icon('<path d="M2 7h5l2-3h6l2 3h5v13H2z"/><circle cx="12" cy="13" r="4"/>')}</button>
 <button aria-label="Pause ride" title="Pause · P" id="pause">${icon('<path stroke-width="3.5" d="M8 6v12m8-12v12"/>')}</button></nav>
 <aside id="rideStats">
 <div class="pace"><span id="speed">0</span><small>km/h</small><span id="gait" class="caps">Rest</span></div>
 <div class="reserve"><svg aria-hidden="true" viewBox="0 0 24 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 20C9 17 2 13 2 7a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-7 10-10 13Z"/><path d="M3 10h5l2-4 3 8 2-4h6"/></svg>
 <span id="reserveLabel">Stamina</span><span id="tired" hidden>Tired</span><span id="percent">100%</span></div>
 <div class="meter" id="stamina" role="meter" aria-labelledby="reserveLabel" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><div id="fill"></div></div></aside>
 <div id="tips"><kbd>W</kbd> Ride <kbd>A</kbd><kbd>D</kbd> Steer <kbd>S</kbd> Brake <kbd>Shift</kbd> Sprint <kbd>Space</kbd> Jump <kbd>E</kbd> Duck</div>
 <div id="soundText" role="status"></div><div id="listen" role="status"></div><div id="listenNote" aria-hidden="true">♪</div><div id="toast" role="status"></div>
 <div id="touch"><div id="stick" aria-label="Steer and ride"><span></span></div>
 <button id="sprint">Sprint</button><button id="duck">Duck</button><button id="jump">Jump</button></div>
 <dialog id="settings" aria-labelledby="pauseTitle">
 <div class="caps">Wildrein &nbsp; / &nbsp; Emerald Valley</div><h1 id="pauseTitle">Ride paused</h1>
 <div id="pages"><button data-page="ridePage">Ride</button><button data-page="controlsPage">Controls</button><button data-page="soundPage">Sound & HUD</button></div>
 <div id="settingsBody"><div id="ridePage">
 <div id="pauseQuick">
  <button type="button" id="pauseAtlas">World Atlas</button>
  <button type="button" id="pauseStable">Stable</button>
  <button type="button" id="pauseJournal">Journal</button>
  <button type="button" id="pauseReturn" hidden>Return to Valley</button>
 </div>
 <p>Jump the rain pool and split rail. Duck under the oak and hanging canvas. Follow the gold arrows around the orchard. Cross the checked line at Stable Rise to finish.</p>
 <label>Camera<select id="cameraMode"><option value="0">Head · First person</option><option value="2">Chase · Third person</option><option value="1">Body · First person</option></select></label>
 <label>Comfort mode <input type="checkbox" id="comfort"></label>
 <label>Speed zoom <input type="checkbox" id="zoom" checked></label>
 <label>Field of view <output id="degrees">62°</output><input type="range" min="50" max="80" id="fov" value="62"></label>
 <label>Graphics <select id="quality"><option value="auto">Adaptive</option><option value="safe">Safe</option><option value="balanced">Balanced</option><option value="high">High</option></select></label><div id="resolution"></div>
 <p class="help"></p>
 <p class="mobileHelp">Drag the stick to ride. Swipe to look and tap to center. Tap Duck or hold to stay low.</p>
 <button id="recover">Return to trail</button></div>
 <div id="controlsPage" hidden>
 <label>Touch controls<select id="touchMode"><option value="auto">Automatic</option><option value="on">Show</option><option value="off">Hide</option></select></label>
 <label>Stick on the right<input type="checkbox" id="mirror"></label>
 <p id="keyStatus" role="status"></p><div id="keyList"></div>
 <button id="defaultKeys">Restore default keys</button></div>
 <div id="soundPage" hidden>
 <label>Mute all sound<input id="silent" type="checkbox"></label>
 <label>Horse and tack<select id="hooves"></select></label>
 <label>Wind, river and breath<select id="ambience"></select></label>
 <label>Bells and signals<select id="bells"></select></label>
 <label>Music<select id="music"></select></label>
 <label>Sound captions<input id="captions" type="checkbox"></label>
 <label>Riding HUD<select id="hudSize"><option value="100">Standard</option><option value="115">Large · 115%</option></select></label>
 <p>Route directions and obstacle prompts stay visible even with sound and captions off.</p></div></div>
 <footer><button id="restart">Restart</button><button id="resume" autofocus>Resume ride</button></footer>
 </dialog>
 <dialog id="home" aria-labelledby="homeTitle">
 <div class="caps">Stable Rise &nbsp; / &nbsp; Trail complete</div>
 <h1 id="homeTitle">Welcome home</h1>
 <p id="homeScore"></p>
 <div id="bondReveal"><b id="bondName"></b><span id="bondMarks"></span><div id="bondLine"></div><div id="trailPrize"></div></div>
 <p id="homeNext"></p>
 <button id="homeRace">Race Red Sail Sprint &nbsp; →</button>
 <footer><button id="homeMap">Valley map</button><button id="homeStable">Stable</button><button id="homeAgain">Ride again</button></footer>
 <div id="tomorrowRide"></div>
 </dialog>`)
 const stats=$('rideStats'),meter=$('stamina'),fill=$('fill'),percent=$('percent'),tired=$('tired')
 const speed=$('speed'),gait=$('gait')
 let retry=false,lastHelp=''
 let previous=-1,lastGait='',lastState='',lastListenSign=0,lastListenMsg=''
 function instruments(h:RideState){
  if(captionUntil&&performance.now()>=captionUntil){$('soundText').textContent='';captionUntil=0}
  const km=String(Math.round(Math.abs(h.speed)*3.6))
  const name=!h.grounded?'Jump':h.duck>.7?'Duck':h.speed<0?'Back':h.sprinting?'Sprint':h.balance?'Steady':h.gait
  if(speed.textContent!==km)speed.textContent=km
  if(gait.textContent!==name){gait.textContent=name;if(lastGait)playOnce(gait,FRAMES.settle,150);lastGait=name}
  const value=Math.round(h.stamina)
  if(previous!==value){
   previous=value
   fill.style.transform='scaleX('+value/100+')'
   percent.textContent=value+'%'
   meter.setAttribute('aria-valuenow',String(value))
  }
  const state=h.exhausted?'spent':value<=25?'low':(h.pushTicks||h.rallyTicks)?'bright':'normal'
  if(stats.dataset.state!==state){
   stats.dataset.state=state
   if((state==='low'||state==='spent')&&lastState!==state)playOnce(percent,FRAMES.tap,230)
   lastState=state
   tired.hidden=!h.exhausted
   if(h.exhausted)meter.setAttribute('aria-describedby','tired')
   else meter.removeAttribute('aria-describedby')
  }
 }
 let captionUntil=0
 function sound(text:string){
  $('soundText').textContent=text
  captionUntil=text?performance.now()+Math.max(1500,readDurationMs(text)-300):0
 }
 let sayText='',sayLeft=0,lastTick=-1,last='',lastTime=-1,announced='',tipsLeft=4200,firstTipsDone=false,returningPlayer=false
 const stateFeed=new CaptionFeed()

 const home=$<HTMLDialogElement>('home')
 home.oncancel=e=>e.preventDefault()
 function say(s:string,seconds=2){
  sayText=s
  sayLeft=s?Math.max(seconds*1000,readDurationMs(s)):0
  $('toast').textContent=s
 }
 function reset(){retry=false;lastHelp='';parent.classList.remove('recovering');$('trailHelp').hidden=true;$('rejoin').hidden=true;$('soundText').textContent='';$('listen').textContent='';sayText='';sayLeft=0;lastTick=-1;stateFeed.reset();lastTime=-1;last='';announced='';lastGait='';lastState='';lastListenSign=0;lastListenMsg='';arrowInit=false;setWaypointArrow(0);say('')}
 function update(h:RideState,now:number,caption='',guide='',returning=false){
  if(returning)returningPlayer=true
  const cue=approach(h)
  if(now-lastTime<55&&!cue?.now&&!trail.stopped)return
  lastTime=now
  const dt=lastTick>=0?Math.min(250,Math.max(0,now-lastTick)):0
  lastTick=now
  if(sayLeft>0)sayLeft=Math.max(0,sayLeft-dt)
  if(tipsLeft>0&&!returningPlayer&&!firstTipsDone)tipsLeft=Math.max(0,tipsLeft-dt)
  const {turn,name,distance,lost,delta}=trail.guidance(h)
  if(last!==name){$('destination').textContent=name;last=name}
  $('distance').textContent=Math.round(distance)+' m'
  setWaypointArrow(distance>=3?delta:null)
  if(trail.stopped||h.refusal>0)retry=true
  else if(Math.abs(h.speed)>1)retry=false
  const help=lost||retry
  const state=!help?'':trail.stopped?'rail'+Math.min(2,trail.railStops):'lost'
  const shortcut=help&&!usesTouch()?'  ·  '+keyName('KeyT'):''
  if(state+shortcut!==lastHelp){
   lastHelp=state+shortcut
   const panel=$('trailHelp'),button=$('rejoin'),steady=$('steady')
   parent.classList.toggle('recovering',help)
   panel.hidden=button.hidden=!help
   panel.dataset.rail=String(trail.stopped)
   steady.hidden=!trail.stopped||trail.railStops<2
   $('retryTitle').textContent=trail.stopped?'Split Rail · Jump missed':lost?'Off trail':'Path blocked'
   $('retryMessage').textContent=trail.stopped?
    (steady.hidden?'Back up or take another run.':'Steady approach lines you up. You jump.'):'Turn back or rejoin your route.'
   button.textContent=(trail.stopped?'Retry jump':'Return to trail')+shortcut
  }
  if($('direction').textContent!==turn)$('direction').textContent=turn
  const tips=$('tips'),wasTipsVisible=!tips.classList.contains('away')
  const showTips=!returningPlayer&&!firstTipsDone&&tipsLeft>0&&h.distance<=28
  if(!showTips&&(tipsLeft===0||h.distance>28||returningPlayer))firstTipsDone=true
  tips.classList.toggle('away',!showTips)
  if(wasTipsVisible&&!showTips&&guide&&!h.exhausted)stateFeed.extend('guide:'+guide,readDurationMs(guide))
  const toast=$('toast')
  const message=cue?'':caption
  if($('listen').textContent!==message)$('listen').textContent=message
  const sign=Math.abs(h.listen)>.08?Math.sign(h.listen):0
  if(sign&&message&&!document.documentElement.classList.contains('quiet')&&(sign!==lastListenSign||message!==lastListenMsg)){
   leanNote($('listenNote'),sign)
  }
  lastListenSign=sign;lastListenMsg=message
  let action=''
  let shown=''
  if(cue){
   const {duck,label,now:ready,id}=cue
   const key=prefix(duck?'KeyE':'Space')
   const doing=duck&&h.duck>.65
   const slow=!duck&&h.speed<(id==='pool'?5.75:4.5)
   const text=doing?'Stay low':slow?'Build speed or go wide':(ready?key+(duck?'↓ Duck now':'↑ Jump now'):duck?'Low clearance ahead':'Watch for gold')
   if(announced!==id){signal(duck);announced=id}
   if(ready||doing){
    action=ready&&!doing&&!slow?duck?'duck':'jump':''
    sayLeft=0
    shown=stateFeed.step('cue:'+id+':ready',label+'   ·   '+text,now,true)
   }else if(sayLeft>0){
    shown=sayText
   }else{
    shown=stateFeed.step('cue:'+id+':'+(slow?'slow':'ahead'),label+'   ·   '+text,now,false)
   }
  }else{
   if(!h.speed||h.brushed||h.gather)announced=''
   if(sayLeft>0){
    shown=sayText
   }else{
    const gKey=h.exhausted?'exhausted':guide?'guide:'+guide:''
    const gText=h.exhausted?'Ease sprint to recover':guide
    shown=stateFeed.step(gKey,gText,now,false)
   }
  }
  if(toast.textContent!==shown)toast.textContent=shown
  toast.classList.toggle('ready',!!action&&!!shown)
  $('jump').classList.toggle('ready',action==='jump')
  $('duck').classList.toggle('ready',action==='duck')
 }
 return {say,sound,update,reset,instruments,home}
}
