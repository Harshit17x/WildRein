import {saddleUp} from '../progress/keepsakes.ts'
import '../ui/bell.css'
import {captions,keyName,usesTouch} from '../ui/options.ts'
import type * as T from 'three'
import {Ford,ground} from './ford.ts'
import {Journal,angle,range,sites,stable,bank,island,type Site} from './sites.ts'
import {bellwater} from '../view/bellwater.ts'
import {tideCoat} from '../view/tide.ts'
import type {Maps} from '../view/valley/assets.ts'
import {mount} from '../view/horse.ts'
import {horse,type RideState} from '../ride/horse.ts'
import type {RideSound} from '../audio/ride.ts'
import {$,setWaypointArrow} from '../ui/ride.ts'
import {FRAMES,playOnce,stampSeal,threadStitch} from '../ui/motion.ts'

const drawings=['M-9 5V0a9 9 0 0 1 18 0v5M-6 6h12M0-7V4','M-10-6L9-4M-6-5V6L5 8V-5M-4 3L3 5','M0 8L-10-1Q0-16 10-1ZM0 8L-4-7M0 8L4-7','M-8 5Q-6 4-6-2A6 6 0 0 1 6-2Q6 4 8 5ZM-2 8H2','M-8 0L0-10L8 0L0 10ZM-12 0H12M0-6V6']
import type {Save} from '../progress/save.ts'
import {ribbonNews,stamp} from '../progress/journal.ts'
import {claim,bond} from '../progress/rewards.ts'
export function journey(asset:Parameters<typeof mount>[1],game:HTMLElement,h:RideState,mare:ReturnType<typeof mount>|undefined,scene:T.Scene,maps:Maps,audio:RideSound,store:Save,award:(s:string)=>void,reset:()=>void){
 const journal=new Journal(),ford=new Ford()
 let stage:ReturnType<typeof bellwater>|undefined
 let mode:'off'|'bridge'|'water'='off',ticks=0,until=0,ear=0,dwell=0,notice='',action='',focus:Site|undefined
 let waiting:ReturnType<typeof mount>|undefined
 const idle=horse(11.4,13.6,-.38);idle.y=ground(idle.x,idle.z);idle.river=true
 const heard=new Map<number,number>()
 const title=$('destination'),distance=$('distance'),cap=game.querySelector('header b')!
 const help=$('pauseTitle').closest('dialog')!.querySelector('p')!,normal=help.textContent
 game.insertAdjacentHTML('beforeend',`<button id="quest"><svg viewBox="0 0 26 26" fill="none" stroke-width="2"><path d="M4 19q4-2 3-9a6 6 0 0 1 12 0q-1 7 3 9ZM10 22q3 4 6 0M13 1v3"/></svg><span>The third bell</span><kbd>N</kbd></button>
 <div id="notes" hidden><div class="caps" id="mountName"></div><svg viewBox="0 0 250 32"><path d="M16 16H234" stroke="#f6ce84" stroke-dasharray="3 4"/>`+drawings.map((d,i)=>`<g transform="translate(`+(17+54*i)+` 16)"><circle r="15" fill="#182c35" stroke="#dec184"/><path id="sketch`+i+`" d="`+d+`" fill="none" stroke="#ffde90" stroke-width="1.8" opacity=".14"/></g>`).join('')+`</svg><p id="hint" role="status"></p></div>
 <button id="find" hidden></button>`)
 $('recover').insertAdjacentHTML('beforebegin','<label id="dwellLabel" hidden>Sketch after 1 second at rest<input type="checkbox" id="dwell"></label><button id="quitQuest" hidden>Return to free ride</button>')
 const button=$<HTMLButtonElement>('find')
 const label=(id:string,s:string)=>{const node=$(id);if(node.textContent!==s){node.textContent=s;if(id==='hint'&&s&&!$('notes').hidden)playOnce(node,FRAMES.settle,180)}}
 function say(s:string){notice=s;until=ticks+205}
 function save(){
  const prev=store.p
  store.change(p=>{
   p.ground=mode==='off'?'rise':mode==='bridge'?'bridge':!journal.tide?'village':h.z< -49.5?'island':'bank'
   if(journal.tide&&mode==='water'&&journal.eligible)saddleUp(p,3)
   for(const id of journal.seals)if(claim(p,id))stamp(p)
  })
  if(store.p.gold>prev.gold){
   const extra=store.p.owned.length>prev.owned.length?' · '+store.p.names[store.p.owned.at(-1)!]+' unlocked':''
   const news=ribbonNews(prev,store.p)
   award('+20 gold · +'+(store.p.xp-prev.xp)+' XP'+extra+(news?' · '+news:''))
  }
 }
 function book(animate=false){
  sites.forEach((s,i)=>{
   const el=$('sketch'+i),had=el.getAttribute('opacity')==='1',has=journal.seals.has(s.id)
   el.setAttribute('opacity',has?'1':'.14')
   if(animate&&!had&&has){stampSeal(el.parentElement);threadStitch($('notes'))}
  })
  label('mountName',(store.p.names[store.p.mount])+'   ·   '+Math.min(journal.seals.size,4)+' / 4 seals')
 }
 function place(x:number,z:number,yaw=0){
  Object.assign(h,horse(x,z,yaw))
  if(mode==='water'){h.river=true;h.y=ground(x,z)}
  reset()
 }
 function setMode(next:typeof mode){
  mode=next;action='';focus=undefined;until=ear=dwell=0;heard.clear()
  const on=mode!=='off'
  game.classList.toggle('seeking',on);game.classList.toggle('basin',mode==='water')
  $('notes').hidden=$('quitQuest').hidden=$('dwellLabel').hidden=!on
  $('dwellLabel').style.display=on?'flex':'none'
  button.hidden=true
  help.textContent=on?'Slow to a walk near a sign. Sketch the mark when prompted. Turn in place at Bellwater. Raise the crossing on Tidewalker.':normal
  cap.textContent=on?'The third bell':'Emerald Valley'
  $('recover').textContent=on?'Return to safe ground':'Return to trail'
  book()
 }
 $('dwellLabel').style.display='none'
 function enter(far=false){
  if(!mare)return
  if(!stage){
   try{const built=bellwater(maps)
    waiting=mount(built.scene,asset,false);tideCoat(waiting)(true,false)
    stage=built;ford.ready=true}
   catch(err){console.warn(err);say('The path is closed. Try again.');return}
  }
  setMode('water');stage.scene.add(mare.root);audio.cue('travel')
  journal.tide=store.p.mount===3&&journal.eligible
  if(far)place(0,-101,0)
  else if(journal.tide)place(0,3)
  else place(-56,119)
  save()
 }
 function begin(){
  if(mode!=='off'||!mare)return
  for(const id of store.p.seals)journal.seals.add(id)
  store.p.medals.forEach((place,i)=>{if(place)journal.events.add(String(i))})
  audio.unlock();audio.cue('mapOpen');setMode('bridge')
  if(range(h,sites[0])<18)place(h.x,h.z,h.yaw)
  else place(0,0)
  say(usesTouch()?'Ride forward. Pull back to listen at the bridge.':'Ride with '+keyName('KeyW')+'. Brake with '+keyName('KeyS')+' to listen at the bridge.')
  save()
 }
 function leave(){
  if(!mare)return
  ford.close();scene.add(mare.root)
  setMode('off');place(0,0);save()
 }
 function recover(){
  if(mode==='bridge'){place(0,0);return}
  const p=ford.restore(h.z)
  ford.close();place(p.x,p.z,p.yaw);save()
 }
 function mark(s:Site){
  if(!journal.mark(s.id))return
  audio.cue('sketch');audio.cue('waxSeal')
  audio.chime(Math.sin(angle(h,s)),s.id===10)
  say(s.line);save();book(true);dwell=0
 }
 function perform(q=false){
  if(mode==='off')return
  display()
  if(!h.grounded||Math.abs(h.speed)>5)return
  audio.unlock()
  if(q&&action!=='wake')return
  if(action==='mark'&&focus&&range(h,focus)<=12)mark(focus)
  if(action==='path')enter()
  if(action==='mount'){
   journal.tide=true;place(0,5)
   say('Tidewalker hears the stones beneath the current.');audio.cue('tidewalker');audio.chime(0);save();book()
  }
  if(action==='wake'&&ford.wake(h.x,h.z,journal.tide&&journal.eligible,false)){
   h.yaw=h.z< -50?Math.PI:0;h.x=0;h.speed=h.turn=0;reset()
   audio.chime(0,journal.seals.has(10));say('The stones rise. Follow the lanterns.')
  }
  if(action==='home'){
   say('Home again. The valley now sings all three notes.')
   audio.cue('bond');audio.chime(0,true);journal.log.push({kind:'return',id:10})
   place(0,8,0);save()
  }
  if(action==='exit'){audio.cue('saddle');leave()}
  action='';button.hidden=true
 }
 $('quest').onclick=begin
 button.onclick=()=>perform()
 function tick(){
  ticks++
  const river=mode==='water',far=h.z<=island.z
  if(river){
   ford.step(h.z)
   audio.ford(ford.raised,ford.active)
   if(journal.tide&&((h.z< -49.5)!==wasFar)){wasFar=h.z< -49.5;save()}
  }
  if(ticks%30===0&&Math.abs(h.speed)<5){
   for(const s of sites)if((s.id===1)!==river&&journal.seals.has(s.id)&&range(h,s)<=12&&!store.p.bonds[store.p.mount].includes(16+s.id)){
    store.change(p=>bond(p,16+s.id));audio.cue('bond');award('Listening together · +1 bond')
   }
  }
  const remaining=sites.filter(s=>!journal.seals.has(s.id)&&(river?s.id!==1&&(s.id!==10||far):s.id===1))
  const close=remaining.filter(s=>range(h,s)<45)
  close.sort((a,b)=>Math.abs(angle(h,a))-Math.abs(angle(h,b))||range(h,a)-range(h,b)||a.id-b.id)
  const near=close[0]
  if(near&&Math.abs(angle(h,near))<1.74&&ticks-(heard.get(near.id)??-900)>720){
   heard.set(near.id,ticks)
   const pan=Math.sin(angle(h,near))
   ear=(pan>0?-1:1)*(ticks+42)
   journal.log.push({kind:'ear',id:near.id},{kind:'caption',id:near.id})
   audio.chime(pan)
  }
  h.listen=Math.sign(ear)*Math.min(1,Math.max(0,(Math.abs(ear)-ticks)/8))
  if(focus!==near)dwell=0
  focus=near
  if(near&&near.id!==10&&range(h,near)<=12&&Math.abs(h.speed)<.7&&h.grounded&&$<HTMLInputElement>('dwell').checked){
   if(++dwell>=60)mark(near)
  }else dwell=0
  if(ticks%3===0)display()
 }
 let wasFar=false
 function display(){
  const done=journal.seals.has(10),far=h.z<=-99
  const slow=Math.abs(h.speed)<=5&&h.grounded
  let name='',choice='',hint='',point:{x:number,z:number}=bank,verb=''
  const goal=(target:typeof point,text:string,lead:string)=>{point=target;name=text;hint=lead}
  const offer=(id:string,text:string)=>{choice=id;verb=text}
  if(mode==='bridge'&&journal.seals.has(1)){
   goal(sites[0],'Western path','Take the lane to the village.')
   if(range(h,point)<=18)offer('path','Ride to Bellwater')
  }else if(focus&&!journal.seals.has(focus.id)&&range(h,focus)<=12){
   goal(focus,focus.name,focus.line)
   offer('mark',focus.id===10?'Ring the third bell':'Sketch '+focus.token.toLowerCase())
  }else if(!journal.eligible){
   const s=sites.filter(s=>s.id!==10&&!journal.seals.has(s.id)&&(mode==='bridge'?s.id===1:true)).sort((a,b)=>range(h,a)-range(h,b))[0]
   if(s)goal(s,s.name,'Follow the three gold cuts. Slow within 12 m.')
  }else if(!journal.tide){
   goal(stable,'River stable','Reed carving found. Meet the horse with the shell braid.')
   if(range(h,stable)<10)offer('mount','Mount Tidewalker')
  }else if(ford.active){
   const out=h.z>=-99&&h.z<=0?Math.cos(h.yaw)>=0:h.z>=0
   goal(out?island:bank,out?'Bell Arch':'Reed bank',store.p.coast?.heard&&h.z< -28&&h.z> -62?'Beneath the stones · Two hoofprints, one inside the other.':'Stay between the lanterns. Turn in place to face the shore.')
   if(ford.raised<120)verb='Stones rising…'
  }else if(far&&!done){
   goal(sites[4],'Bell Arch','Ring the bell beneath the arch.')
  }else if(done&&!far){
   const home=journal.log.some(e=>e.kind==='return')
   goal(stable,home?'The valley answers':'River stable',home?'Your shell carries all three notes.':'Ride back to the stable with the final note.')
   if(home)offer('exit','Return to free ride')
   else if(range(h,stable)<10)offer('home','Play the homecoming')
  }else{
   goal(far?island:bank,far?'Island shore':'Reed bank','Stand between the first two lanterns.')
   if(Math.abs(h.x)<=5&&Math.abs(h.z-point.z)<=8)offer('wake',far?'Raise the way home':'Wake the ford')
  }
  const a=angle(h,point),d=range(h,point)
  action=choice
  if(title.textContent!==name)title.textContent=name
  label('distance',name==='The valley answers'?'':Math.round(d)+' m')
  setWaypointArrow(name==='The valley answers'||d<3?null:a)
  const sideSound=focus?Math.sin(angle(h,focus)):0
  const cue=captions()&&focus&&!journal.seals.has(focus.id)&&Math.abs(ear)>ticks-80?(Math.abs(sideSound)<.1?'♪ Ahead   ·   ':sideSound<0?'♪ Left   ·   ':'♪ Right   ·   ')+focus.token:''
  label('hint',ticks<until?notice:cue||hint)
  button.hidden=!verb;button.disabled=!slow||!choice
  if(verb)label('find',!slow?'Slow to a walk':!choice||usesTouch()?verb:keyName(choice==='wake'?'KeyQ':'KeyE')+'  ·  '+verb)
 }
 let elapsed=0
 function draw(p:T.Vector3,dt:number){
  elapsed+=dt
  if(waiting&&mode==='water'){
   waiting.root.visible=!journal.tide&&range(h,idle)<48
   if(waiting.root.visible)waiting.draw(idle,elapsed,1)
  }
  if(mode==='water')stage!.update(h,p,ford,elapsed,journal.seals.has(10))
  if(mode==='bridge')display()
 }
 function restore(){
  const p=store.p
  for(const id of p.seals)journal.seals.add(id)
  p.medals.forEach((place,i)=>{if(place)journal.events.add(String(i))})
  journal.tide=p.mount===3&&journal.eligible
  if(['bank','village','island'].includes(p.ground)&&journal.seals.has(1))enter(p.ground==='island'&&journal.tide)
  else if(p.ground==='bridge'){
   begin();place(0,sites[0].z+4)
  }
 }
 return {journal,ford,begin,leave,perform,tick,draw,restore,recover,get on(){return mode!=='off'},get river(){return mode==='water'},get scene(){return stage?.scene},get action(){return action}}
}
