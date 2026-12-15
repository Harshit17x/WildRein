import './atlas.css'
import {keyName,usesTouch} from './options.ts'
import mill from '../../content/valley/millwheel.json' with {type:'json'}
import banks from '../../content/valley/two-banks.json' with {type:'json'}
import sprint from '../../content/valley/sprint.json' with {type:'json'}
import {contracts,route,finish} from '../race/course.ts'
import type {Save} from '../progress/save.ts'
import {claim} from '../progress/rewards.ts'
import {medal,stopwatch} from './sprint.ts'
import {$} from './ride.ts'
import type {Sprint} from '../race/race.ts'

const routes=[sprint,mill,banks],inks=['#ffac79','#ffd981','#88e4df']
const shapes=routes.map((a,i)=>{
 const x=+a.anchors[0][1],z=+a.anchors[0][2]
 return '<g stroke="'+inks[i]+'" stroke-width="11" fill="none"><polyline points="'+a.anchors.map(a=>a[1]+','+a[2]).join(' ')+'"/><circle cx="'+x+'" cy="'+z+'" r="23" fill="#213734"/></g>'
})
const names=['Red Sail','Millwheel','Two Banks']
const details=['1.26 km · Point to point','2 × 1.16 km · Lantern circuit','1.45 km · River circuit']
export function atlas(game:HTMLElement,save:Save,pick:(route:number,tour:boolean,post?:number)=>void,freeze:(on:boolean)=>void,sound:()=>void){
 game.insertAdjacentHTML('beforeend',`
 <button id="valleyMap"><svg viewBox="0 0 24 24" width="20" stroke="#ffce85" fill="none" stroke-width="1.6"><path d="M2 5L9 2L16 5L22 2V19L16 22L9 19L2 22ZM9 2V19M16 5V22"/></svg> Valley map <kbd>V</kbd></button>
 <dialog id="atlas" aria-label="Emerald Valley routes">
 <button id="fold" aria-label="Close map">×</button>
 <div class="caps">Wildrein &nbsp; / &nbsp; Route book</div>
 <h1>Emerald Valley</h1><div id="races"></div>
 <div id="contract"></div><div class="caps">Travel posts &nbsp; · &nbsp; Visit to open</div>
 <div id="posts"></div><div id="card"></div></dialog>
 <div id="trailNote" hidden><span></span><button id="takeSeal">Sketch</button><button id="trailExit">Leave trail</button></div>`)
 const book=$<HTMLDialogElement>('atlas'),mark=$<HTMLButtonElement>('takeSeal'),note=$('trailNote')
 const today=Math.floor(Date.now()/86400000)%3
 const returning=save.p.sequence>0||save.p.seals.length>0
 let focused=0,until=0,news=''
 function open(){
  if(book.open)return
  freeze(true)
  const p=save.p
  $('races').innerHTML=names.map((n,i)=>{
   const finds=contracts.finds.filter(f=>f.route===i)
   return '<article style="--accent:'+inks[i]+'"><svg viewBox="0 0 1000 680" aria-hidden="true">'+shapes[i]+'</svg><strong>'+contracts.events[i]+'</strong><small>'+details[i]+'</small><small>'+(p.best[i]?medal(i,p.best[i])+' · '+stopwatch(p.best[i]):'Five rivals · 50 XP')+'</small><button data-race="'+i+'">Race</button>'+
   (finds.length?'<button data-tour="'+i+'">Explore · '+finds.filter(f=>p.seals.includes(f.id)).length+'/'+finds.length+(finds.length===1?' seal':' seals')+'</button>':'<small>Two laps · 12 obstacles</small>')+'</article>'
  }).join('')
  $('contract').textContent=(p.challenge?'Mara beaten · Violet pennant earned':'Beat Mara on Two Banks to win her violet pennant')+'  /  '+p.seals.length+' of 10 seals'
  $('posts').innerHTML=contracts.posts.map((n,i)=>'<button data-post="'+i+'" '+(p.posts&1<<i?'':'disabled')+'>'+n+((p.posts&1<<i)?'':' · Locked')+'</button>').join('')
  $('card').innerHTML=(returning?'<svg viewBox="0 0 140 72" width="112"><path fill="#e7b96c" d="M0 0H140V72H0Z"/><circle fill="#ffeeac" cx="98" cy="28" r="16"/><path fill="#618171" d="M0 60L32 20L65 56L113 38L140 60V72H0"/><path fill="#23453c" d="M0 51L140 66V72H0 M26 60L32 20L46 20L53 60Z"/><path stroke="#fff1c4" stroke-width="5" d="M20 14L59 42M25 48L53 8"/></svg>':'')+
   '<span>'+(returning?'From the mill · Today’s ride is '+names[today]+'. Try beating your best. ':'Choose Explore for a quiet ride. Slow down beside a brass ring and sketch it. ')+(p.sketch?'Willow sketch · Take the left channel past the flood rail.':'Look for a shallow path at Willow.')+'</span>'
  if(p.sketch)$('card').insertAdjacentHTML('beforeend','<svg width="96" viewBox="0 0 90 54" aria-label="Sketch of the left channel around the rail"><path stroke="#77ccce" stroke-width="13" fill="none" d="M49 52Q-8 30 39 3"/><path d="M49 52Q66 22 39 3" fill="none" stroke="#eacc93" stroke-width="19"/><path d="M31 26H72" stroke="#b63d29" stroke-dasharray="6 3" stroke-width="6"/><path d="M35 48Q1 31 32 10L28 22M32 10L19 11" fill="none" stroke="white" stroke-width="2"/></svg>')
  book.showModal()
 }
 function close(){book.close();freeze(false)}
 book.oncancel=e=>{e.preventDefault();close()}
 $('fold').onclick=close
 book.onclick=e=>{
  const b=(e.target as HTMLElement).closest('button')
  if(!b||b.disabled||b.id==='fold')return
  const d=b.dataset
  close()
  if(d.post!==undefined)pick(+d.post===2?2:0,true,+d.post)
  else pick(Number(d.race??d.tour),d.tour!==undefined)
 }
 function tell(s:string){news=s;until=performance.now()+2900}
 function collect(){
  if(!focused||mark.disabled||mark.hidden)return
  const f=contracts.finds.find(f=>f.id===focused)!
  if(save.change(p=>claim(p,f.id))){
   sound();tell(f.token+' · +20 gold · +40 XP')
  }
  focused=0;mark.hidden=true
 }
 mark.onclick=collect
 function visit(id:number){
  if(save.p.posts&1<<id)return
  save.change(p=>{p.posts|=1<<id})
  tell(contracts.posts[id]+' post opened')
 }
 function update(r:Sprint){
  const {s,h}=r.player
  if(route!==2&&s>=0&&s<55||route===2&&Math.abs(s-1290)<25)visit(1)
  if(route===0&&s>finish-26||route===1&&Math.abs(s-981)<20||route===2&&s>=0&&s<24)visit(2)
  if(route===2&&s>540&&s<615&&h.surface==='water'&&!save.p.sketch){
   save.change(p=>{p.sketch=true});tell('Willow cut sketched · Check the map')
  }
  if(!r.tour)return
  const list=contracts.finds.filter(f=>f.route===route&&!save.p.seals.includes(f.id))
  const near=list.find(f=>Math.abs(f.s-s)<16)
  const target=near??list.find(f=>f.s>s)
  focused=near?.id??0;mark.hidden=!near
  mark.disabled=!h.grounded||Math.abs(h.speed)>5
  const caption=mark.disabled?'Slow to sketch':usesTouch()?'Sketch':keyName('KeyE')+' · Sketch'
  if(mark.textContent!==caption)mark.textContent=caption
  const text=target&&target.s-s<48?(Math.abs(h.speed)>5?'Brake · ':'')+target.name+' · '+Math.ceil(Math.abs(target.s-s))+' m':performance.now()<until?news:target?target.name+' · '+Math.ceil(Math.abs(target.s-s))+' m':list.length?'Missed a ring · Restart in Pause':'Trail complete · '+save.p.seals.length+' seals'
  if(note.firstElementChild!.textContent!==text)note.firstElementChild!.textContent=text
 }
 function mode(tour:boolean){focused=until=0;note.hidden=!tour;mark.hidden=true;game.classList.toggle('touring',tour)}
 return {open,close,book,update,visit,mode,collect,get near(){return !!focused}}
}
