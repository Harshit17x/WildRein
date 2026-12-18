import {keyName,usesTouch} from '../ui/options.ts'
import {subVistas} from '../ui/worlds.ts'
import {setWaypointArrow,$} from '../ui/ride.ts'
import type {RideState} from '../ride/horse.ts'
import type {Profile} from '../progress/profile.ts'
import type {Expedition} from './expedition.ts'
import {seconds,type Run} from './delivery.ts'
import {distance} from './land.ts'
import {posts} from './rim.ts'

export type Dispatch=(mode:Run|'recover'|'free',bend?:number)=>void
const returnLabel=(mode:Run)=>mode==='return'?'Stay at Reedwatch':'Stay with Sorrel'
const sketch=`<svg viewBox="0 0 380 78" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="An ink sketch of a switchback, a lantern and a little foal">
<path d="M9 64q31-14 67-7l35-15 28 8 45-30 37 15 48-24 19 12 16-8 54 26M10 72Q53 55 92 66T170 61T251 43T370 64M34 53V21l-7 8 7-16 8 16-8-8M57 51V33L49 41 57 25 65 41 57 33M102 49V26l-7 6 7-15 7 15-7-6" opacity=".5"/>
<path d="M127 74Q232 56 190 50T247 27M153 75Q247 56 206 49T249 27M290 58V13h23m-9 1v6m-7 6 7-7 7 7zm2 1 1 12h8l1-12m-12 13h14M320 58l-2-13 6-5 12 2 7-11v-6l4 4 4-3-1 5 7 6-2 3-9-3-4 10-2 14m-16-14-1 12m4-19c-15-5-12 6-16 8m14-1 13 2m1-3 6 13"/>
<path d="m304 4 1 6m10 8 8-4m-7 15h9m-9 7 6 4" stroke="#b95721"/>
</svg>`
function story(p:Profile){
 const book=p.delivery
 if(!book)return '“Bet you lose sight of my red scarf before the first bend. If you keep up, I’ll tell you why I’ve carried this envelope through six races.”'
 return '“I wrote this the night the river took our road. Nell tied her scarf to the gate and went back for the last foal. I ran home. Every time I tried to give her this, I turned it into another race.”'
}
function put(id:string,text:string){const node=$(id);if(node.textContent!==text)node.textContent=text}
export function dispatchDesk(game:HTMLElement,close:()=>void,act:Dispatch,showMap:()=>void){
 game.insertAdjacentHTML('beforeend','<button class="forestBtn" hidden id="meetNia"></button><div id="niaClock" hidden></div>')
 $('atlas').insertAdjacentHTML('beforeend','<section id="dispatch" hidden></section>')
 $('forestScore').insertAdjacentHTML('afterend','<button id="niaRoute" class="forestBtn"></button>')
 const desk=$('dispatch'),meet=$('meetNia'),clock=$('niaClock')
 let requested=false
 meet.onclick=()=>{requested=true;showMap()}
 function fold(){desk.hidden=true;$('atlas').classList.remove('readingPost')}
 function clear(){fold();$('niaRoute').onclick=null;desk.replaceChildren();meet.hidden=clock.hidden=true;requested=false}
 function open(j:Expedition,h:RideState,p:Profile){
  const n=j.delivery,book=p.delivery,available=n.discovered
  const button=$('niaRoute')
  button.textContent=available?'Nia’s Last Delivery  →':j.pin?.x===posts[0].x?'Reedwatch pinned · Ride east from Moonfen':'Pin the east road from Moonfen'
  const show=()=>{
   $('atlas').classList.add('readingPost');desk.hidden=false
   const action=(id:string,label:string)=>'<button class="forestBtn" id="'+id+'">'+label+'</button>'
   const record=book?book.splits.map((t,i)=>['South','East','Finish'][i]+' '+seconds(t)).join('  ·  '):''
   const times=n.mode==='duel'&&n.finished?'<p class="niaResult">'+(n.victory?'You won':n.rivalTime===n.finished?'Dead heat':'Nia won')+'  ·  You '+seconds(n.finished)+'  /  Nia '+(n.rivalTime?seconds(n.rivalTime):'still riding')+'</p>':''
   const comparison=times&&n.other.length===2?'<p>'+n.other.map((t,i)=>{
    const diff=t-n.splits[i]
    return (i?'East':'South')+' · '+(diff===0?'level':seconds(Math.abs(diff))+(diff>0?' ahead':' behind'))
   }).join(' &nbsp; / &nbsp; ')+'</p>':''
   desk.innerHTML=`<div class="niaLetter"><div class="postmark">Reedwatch &nbsp; ◆ &nbsp; Honeycomb Pass</div>
    <h2>Nia’s Last Delivery</h2>`+sketch+'<p>'+story(p)+'</p>'+
    (book?'<p><em>Nell, I kept the lamp burning. He came up the bank just before dawn. I called him Sorrel. He still waits for you to whistle.</em></p><p id="postName"></p>':
    '<p><em>Sorrel pulls at the bit. Nia folds the corner of the letter twice and slips it behind her saddle.</em></p>')+
    (book?.won?'<p>“Your finish was worth the wait. Wear my colours next time.” · Scarlet cuff earned</p>':'')+
    (book?.waited?'<p>“You stayed until he caught his breath. I’d ride with you again.”</p>':'')+
    (book&&p.saddle?.post===3?'<p class="decoded"><b>Joined sketch</b> · Nell’s beam meets the fourth lamp. Under the fold, two words in the keeper’s hand. <em>Foals first.</em></p>':'')+
    (book?.lens?p.coast?.lit!==undefined?'<p>The light held. Nell took the oars. Her answer is waiting on the sea chart.</p>':'<p>Through the returned lens, the fourth light falls on a tiny boat. Who took the oars?</p>':'')+
    '</div><div class="niaOptions"><img class="subVistaBanner" src="'+subVistas.nia+'" alt="Nia and Sorrel racing along the outer jungle road"><div class="caps">Outer post road &nbsp; / &nbsp; 1,079 m</div>'+times+comparison+
    (book?'<p>Best ride · '+record+'</p>':'')+
    (n.mode?action('postResume',n.finished?returnLabel(n.mode):'Resume ride')+(!n.finished?action('postRecover',n.mode==='practice'?'Retry this bend':'Return to last gate'):'')+action('postLeave','End ride · Explore here'):'')+
    action('sealRun',book?'Race Nia again':'Race Nia · Sealed letter')+
    '<p>Ride through twelve pairs of red flags in order. Finish to read the letter. Win for Nia’s cuff. '+(p.settings.assist?'Hold forward to follow the road. Steer to change lanes.':'Steering assist is off.')+'</p>'+
    '<div class="practiceRow">'+action('studyRun','Practice')+action('studySouth','South bend')+action('studyEast','East bend')+'</div>'+
    '<p>Follow Sorrel’s practice pace. Sorrel waits if you fall behind. Watch where Nia eases off.</p>'+
    (book?action('carryLens','Return post · Carry the lens')+'<p>Ride back to Reedwatch. Sprinting and hard landings dim the lens. A steady canter restores it.'+(book.lens?' Best '+seconds(book.lens):'')+'</p>':'')+
    action('postMap','Field map')+(n.mode?'':action('postResume','Continue exploring'))+'</div>'
   if(book)$('postName').textContent='Delivered with '+p.names[book.partner]+' · Torn silk pinned at Stable Rise.'
   const start=(mode:Parameters<Dispatch>[0],bend=0)=>{close();act(mode,bend)}
   $('sealRun').onclick=()=>start('duel')
   $('studyRun').onclick=()=>start('practice')
   $('studySouth').onclick=()=>start('practice',316)
   $('studyEast').onclick=()=>start('practice',694)
   if(book)$('carryLens').onclick=()=>start('return')
   if(n.mode){
    $('postLeave').onclick=()=>start('free')
    if(!n.finished)$('postRecover').onclick=()=>start('recover')
   }
   $('postResume').onclick=close
   $('postMap').onclick=()=>{fold();button.focus()}
   $('atlas').scrollTop=0
  }
  fold()
  if(available)button.onclick=show
  if(available&&(requested||n.mode))show()
  requested=false
 }
 function draw(j:Expedition,h:RideState){
  const n=j.delivery
  meet.hidden=n.mode?!n.finished&&!n.missed:!n.discovered||distance(h,posts[0])>25
  clock.hidden=!n.mode
  put('meetNia',n.finished?n.mode==='duel'?'Read the letter':'Ride notes':n.missed?'Recover ride':'Meet Nia')
  if(!n.mode)return false
  $('echoCall').hidden=true
  const goal=n.target
  setWaypointArrow(n.finished?null:Math.atan2(goal.x-h.x,h.z-goal.z)-h.yaw)
  put('distance',n.finished?'◆':n.remaining+' m')
  put('destination',n.reverse?'Return post':n.mode==='practice'?'Practice':'Sealed letter')
  const gap=n.gap
  const relative=Math.abs(gap)<2?'Side by side':gap>0?'Nia +'+gap+' m':'You +'+(-gap)+' m'
  const label=n.reverse?'Lens '+Math.floor(n.lens)+'%':n.finished?n.mode==='practice'?'Practice complete':'Delivered':relative
  put('niaClock',n.gate+'/12   ·   '+seconds(n.finished||n.time)+'   ·   '+label)
  const move=usesTouch()?'Push forward':'Hold '+keyName('KeyW')
  const msg=n.finished?n.result:n.missed?'Missed the flags · Recover from the last post':
   n.waiting?move+' to start · '+(n.reverse?'Keep the lens bright':'Follow the scarlet flags'):
   n.ready?String(Math.ceil(n.ready/60)):n.time<56?'Ride!':n.hint||
   (n.reverse&&n.lens<70?'Ease back to steady the glass':n.mode==='practice'&&n.mare.sprinting?'Sorrel stretches out · Nia is sprinting':'')
  put('toast',msg)
  return true
 }
 return {open,clear,draw}
}
