import {setWaypointArrow,$} from '../ui/ride.ts'
import {subVistas} from '../ui/worlds.ts'
import {keyName,usesTouch} from '../ui/options.ts'
import type {RideState} from '../ride/horse.ts'
import {posts,sideRoad,stops,trail} from './road.ts'
import {rainUI} from './rainUI.ts'
import {entries,type SunRoad} from './story.ts'
import './chart.css'

function write(id:string,text:string){
 const el=$(id)
 if(el.textContent!==text)el.textContent=text
}
const pos=(x:number,s:number)=>[126+x*.84,457-s*.365]
const line=(i=-1)=>Array.from({length:237},(_,n)=>{
 const s=5*n
 return pos(i===-1?trail(s):sideRoad(s,i),s).join(',')
}).join(' ')
export function sunChart(game:HTMLElement,enter:()=>void,leave:()=>void,close:()=>void,place:(i:number)=>void,call:()=>void,seat:(guest:'nell'|'rider')=>void,active:()=>boolean){
 if(!$('sunTravel'))$('worldCards').insertAdjacentHTML('beforeend','<button id="sunTravel" class="forestBtn">Kingdom of the Lost Sun · The second spoon →</button>')
 $('atlas').insertAdjacentHTML('beforeend',`<section id="sunMap">
 <div><div class="caps">The caravan road</div><h1>Kingdom of the Lost Sun</h1>
 <svg viewBox="0 0 270 480" role="img" aria-label="Caravan road from the southern gate to supper in the north. Blue branches lead to letters.">
 <g fill="none" stroke="#61c5bf" stroke-width="3" stroke-dasharray="6 4">
 ${stops.map((_,i)=>'<polyline points="'+line(i)+'"/>').join('')}
 </g><polyline fill="none" stroke="#ffd794" stroke-width="4" points="${line()}"/>
 ${posts.map((p,i)=>{
  const [x,y]=pos(p.x,p.s)
  return '<circle id="hour'+i+'" cx="'+x+'" cy="'+y+'" r="7" stroke="#ffe0a5"/><text x="'+(x+(x>145?-13:13))+'" y="'+(y+5)+'" text-anchor="'+(x>145?'end':'start')+'">'+p.name+'</text>'
 }).join('')}
 <path id="sunPin" d="M0 -12L8 7L0 4L-8 7Z" fill="white" stroke="#206375" stroke-width="2"/></svg></div>
 <article><div class="regionBanner" id="sunVistaBanner"><img id="sunVistaImg" src="${subVistas.sun}" alt=""><div><b id="sunVistaTitle">Desert Story · Sundial Shelters</b><small id="sunVistaText">Match moving sundial shadows, brave the canyon storm &amp; reach supper.</small></div></div>
 <div class="caps" id="sunCount"></div><h2 id="sunTitle"></h2><p id="sunLetter"></p>
 <button id="sunReturn" class="forestBtn"></button>
 <button id="sunDuet" class="forestBtn" hidden></button>
 <button id="sunGuide" class="forestBtn"></button>
 <div id="sunStops"></div>
 <button id="sunFold" class="forestBtn">Continue riding</button>
 <button id="sunBack" class="forestBtn">Return to Emerald Valley</button>
 </article></section>`)
 game.insertAdjacentHTML('beforeend',`<div id="sunAct" hidden>
 <button class="forestBtn" id="sunCall"></button>
 <button class="forestBtn" id="sunNell">For Nell</button>
 <button class="forestBtn" id="sunRider">Next rider</button></div>`)
 const rain=rainUI(game,place,close,active)
 $('sunDuet').onclick=()=>{close();place(-2)}
 $('sunTravel').onclick=enter;$('sunBack').onclick=leave;$('sunFold').onclick=close
 $('sunCall').onclick=call;$('sunNell').onclick=()=>seat('nell');$('sunRider').onclick=()=>seat('rider')
 function mode(on:boolean){
  game.classList.toggle('sunland',on);$('sunAct').hidden=true
  if(!on){
   rain.reset()
   $('sunGuide').onclick=$('sunReturn').onclick=null;$('sunStops').replaceChildren()
   return
  }
  $('atlas').setAttribute('aria-label','Nell’s sun chart')
  game.querySelector('header .caps')!.textContent='Lost Sun'
  $('valleyMap').querySelector('span')!.textContent='Sun chart'
  $('settings').querySelector('.caps')!.textContent='Wildrein / Lost Sun'
  $('ridePage').querySelector('p')!.textContent='Stop beneath each striped awning. Neigh when the hand lights up. Sprint or steer to leave the guide. The sun chart holds your last shelter.'
  write('recover','Return to shelter')
 }
 function open(w:SunRoad,h:RideState){
  const b=w.book,p=w.save.p,letters=stops.filter((_,i)=>b.letters&1<<i)
  $('sunPin').setAttribute('transform','translate('+pos(h.x,-h.z).join(' ')+') rotate('+h.yaw*180/Math.PI+')')
  write('sunCount',Math.min(3,b.step)+' / 3 shadows   ·   '+letters.length+' / 3 letters')
  write('sunTitle',w.done?'Nell’s supper letter':w.goal.name)
  const start=p.wood?.partner!==undefined?'“'+p.names[p.wood.partner]+' heard the bell at Saint Orra’s. '+(p.wood.waited?'You waited for the little one. I remember.”':'I knew that sound.”')+'\n\n':''
  const closeLetter=(b.guest==='nell'?'“You gave me the big spoon. Kit took a bite, then I did. We talked till the lamps burnt dry.”':'“We left a bowl outside for the next rider. By morning there was a thank-you scratched in the sand.”')+
   '\n\n'+p.names[b.partner!]+' '+(b.together?'kept pace with Pharaoh’s Stallion all the way home.':'brought us to the same table at last.')+
   (b.vault?'\n\nIn the saddle lining, a pressed snow flower. Who took the winter post to Frostpeak?':'\n\nOpen the sea chart in Corsair’s Paradise. At Brinewick Fort, choose the last clock mark · Wing.')
  write('sunLetter',w.save.warning||(w.done?closeLetter:start+entries[b.step]+'\n\n'+(b.step<3?'Halt in the striped shade. Neigh when the hand meets the gold diamond. The second sweep waits for you.':b.step===3?'Halt under the awning and call Pharaoh’s Stallion.':'Stay near the stallion and halt at the supper rug.')))
  $('sunDuet').hidden=!w.done
  write('sunDuet',(w.replay?'Restart':'Ride')+' · Evening duet · Best '+(b.duet??0)+' / 3')
  if(b.duet===3)$('sunLetter').textContent+='\n\n“Three calls and three answers. I used to whistle that tune all the way to school.” — Nell'
  write('sunReturn',w.done?'Ride from the gate':b.step===4?'Rejoin at Windbreak':'Ride from '+w.goal.name)
  $('sunReturn').onclick=()=>{close();place(w.done?-1:b.step)}
  $('sunGuide').hidden=!p.settings.assist
  write('sunGuide',w.free?'Follow the road':'Ride freely')
  $('sunGuide').onclick=()=>{w.free=!w.free;close()}
  document.getElementById('sunNotes')?.remove()
  if(b.step){
   const details=document.createElement('details')
   const title=document.createElement('summary')
   title.textContent='Notes under the lid'
   details.append(title)
   for(const text of entries.slice(0,b.step+1)){
    const line=document.createElement('p');line.textContent=text;details.append(line)
   }
   $('sunLetter').after(details)
   details.id='sunNotes'
  }
  posts.forEach((_,i)=>$('hour'+i).setAttribute('fill',i<b.step?'#ffc75a':'#331f29'))
  const group=$('sunStops');group.hidden=false;group.replaceChildren()
  stops.forEach((q,i)=>{
   if(i>=b.step)return
   const btn=document.createElement('button')
   btn.className='forestBtn';btn.textContent=(b.letters&1<<i?'✉ '+q.text:'Blue arch · Search beyond '+posts[i].name+' →')
   btn.onclick=()=>{close();place(i);w.free=false;w.detour=i}
   group.append(btn)
  })
  rain.open(w)
 }
 function draw(w:SunRoad,h:RideState){
  if(rain.draw(w,h))return
  const p=w.goal,s=-h.z
  const d=Math.hypot(h.x-p.x,p.s-s)
  write('destination',s<40?'Caravan Gate':posts.find(v=>Math.abs(v.s-s)<43)?.name??(s<359?'Amber Steps':s<807?'Sand Sea':'The Supper Road'))
  setWaypointArrow(w.done||w.hold?null:Math.atan2(p.x-h.x,h.z+p.s)-h.yaw)
  write('distance',w.replay?w.replies+' / 3':w.done?'Sundown':w.hold?p.mark:Math.round(d)+' m')
  write('toast',w.hint(h))
  $('sunAct').hidden=!w.invitation&&!w.askingNow&&!w.meeting&&(!w.ready||w.book.step>=4)
  $('sunNell').hidden=$('sunRider').hidden=!w.meeting
  $('sunCall').hidden=w.meeting
  if(w.invitation||w.askingNow||w.ready&&!w.meeting)write('sunCall',(w.invitation?'Neigh for lanterns':'Neigh')+(usesTouch()?'':' · '+keyName('KeyH')))
 }
 return {open,draw,mode,pick:rain.pick}
}
