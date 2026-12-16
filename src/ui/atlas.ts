import './atlas.css'
import vistaSail from './assets/vista-sail.webp'
import vistaMill from './assets/vista-mill.webp'
import vistaBanks from './assets/vista-banks.webp'
import {keyName,usesTouch} from './options.ts'
import mill from '../../content/valley/millwheel.json' with {type:'json'}
import banks from '../../content/valley/two-banks.json' with {type:'json'}
import sprint from '../../content/valley/sprint.json' with {type:'json'}
import {contracts,route,finish} from '../race/course.ts'
import type {Save} from '../progress/save.ts'
import {journal} from './journal.ts'
import {featured,dayNumber,ribbonNews,stamp} from '../progress/journal.ts'
import {claim} from '../progress/rewards.ts'
import {medal,stopwatch} from './sprint.ts'
import {$} from './ride.ts'
import {playOnce} from './motion.ts'
import type {Sprint} from '../race/race.ts'

const routes=[sprint,mill,banks],inks=['#ffac79','#ffd981','#88e4df'],vistas=[vistaSail,vistaMill,vistaBanks]
const names=['Red Sail','Millwheel','Two Banks']
const details=['1.26 km · Point to point','2 × 1.16 km · Lantern circuit','1.45 km · River circuit']
const scenes=[
 'Abbey stone arches, alpine peaks & orchard slopes',
 'Crimson festival lanterns along golden mill hills',
 'Turquoise Willow bend, pine cliffs & kiln'
]
const cardScenes=[
 'Abbey arches · Orchard descent',
 'Lantern ridge · Golden mill hills',
 'Turquoise river · Glazed kiln'
]
const profiles=['7 obstacles · 1.26 km · Point to point','12 obstacles · 2 × 1.16 km · 2 laps','9 obstacles · 1.45 km · River loop']

function buildShape(anchors:readonly (readonly (string|number)[])[],closed:boolean,accent:string){
 const pts=anchors.map(a=>[+a[1],+a[2]] as const)
 const raw:Array<[number,number]>=[]
 const n=pts.length-1
 const catmull=(a:number,b:number,c:number,d:number,t:number)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
 for(let i=0;i<n;i++){
  const b=pts[i],c=pts[i+1]
  const extend=(u:readonly [number,number],v:readonly [number,number]):[number,number]=>[2*u[0]-v[0],2*u[1]-v[1]]
  const a=pts[i-1]??(closed?pts[n-1]:extend(b,c)),d=pts[i+2]??(closed?pts[1]:extend(c,b))
  for(let j=0;j<10;j++){
   const t=j/10
   raw.push([catmull(a[0],b[0],c[0],d[0],t),catmull(a[1],b[1],c[1],d[1],t)])
  }
 }
 if(!closed)raw.push([pts[n][0],pts[n][1]])
 else raw.push(raw[0])
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity
 for(const [x,y] of raw){
  if(x<minX)minX=x;if(x>maxX)maxX=x
  if(y<minY)minY=y;if(y>maxY)maxY=y
 }
 const W=220,H=150,pad=22
 const spanX=Math.max(40,maxX-minX),spanY=Math.max(40,maxY-minY)
 const scale=Math.min((W-pad*2)/spanX,(H-pad*2)/spanY)
 const ox=(W-spanX*scale)*.5-minX*scale,oy=(H-spanY*scale)*.5-minY*scale
 const map=(p:readonly [number,number])=>[Math.round((p[0]*scale+ox)*10)/10,Math.round((p[1]*scale+oy)*10)/10] as const
 const scaled=raw.map(map)
 const [sx,sy]=scaled[0],[nx,ny]=scaled[3]??scaled[1],[ex,ey]=scaled.at(-1)!
 const dir=Math.atan2(ny-sy,nx-sx)*180/Math.PI
 const pointsStr=scaled.map(p=>p[0]+','+p[1]).join(' ')
 return '<svg viewBox="0 0 '+W+' '+H+'" aria-hidden="true">'+
  '<polyline class="trackGlow" points="'+pointsStr+'" fill="none" stroke="'+accent+'" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" opacity=".2"/>'+
  '<polyline class="trackLine" pathLength="100" points="'+pointsStr+'" fill="none" stroke="'+accent+'" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>'+
  '<g transform="translate('+nx+','+ny+') rotate('+dir.toFixed(1)+')"><path d="M-5 -4L5 0L-5 4Z" fill="#fff2d4"/></g>'+
  '<circle cx="'+sx+'" cy="'+sy+'" r="6.5" fill="#132d29" stroke="'+accent+'" stroke-width="3"/>'+
  (closed?'':'<circle cx="'+ex+'" cy="'+ey+'" r="5.5" fill="#fff2d4" stroke="#132d29" stroke-width="2.5"/>')+
  '</svg>'
}
const shapes=routes.map((a,i)=>buildShape(a.anchors,i!==0,inks[i]))

export function atlas(game:HTMLElement,save:Save,pick:(route:number,tour:boolean,post?:number)=>void,freeze:(on:boolean)=>void,sound:()=>void,cue?:(kind:'open'|'close'|'travel'|'post'|'sketch')=>void){
 game.insertAdjacentHTML('beforeend',`
 <button id="valleyMap"><svg viewBox="0 0 24 24" width="20" stroke="#ffce85" fill="none" stroke-width="1.6"><path d="M2 5L9 2L16 5L22 2V19L16 22L9 19L2 22ZM9 2V19M16 5V22"/></svg><span>Valley map</span><kbd>V</kbd></button>
 <dialog id="atlas" aria-label="Emerald Valley routes">
 <button id="fold" aria-label="Close map">×</button>
 <div id="atlasHead">
  <div><div class="caps">Wildrein &nbsp; / &nbsp; Route book</div><h1>Emerald Valley</h1></div>
  <div id="contract"></div>
  <button id="journalTab" aria-controls="rideBook">Rider journal</button>
 </div>
 <div id="rideBook" hidden></div>
 <div id="atlasBody">
  <section id="atlasStage" aria-label="Course scenic preview">
   <figure id="vista">
    <img id="vistaImg" alt="">
    <figcaption id="vistaCaption">
     <div id="vistaMeta">
      <span id="vistaKind" class="caps"></span>
      <h2 id="vistaName"></h2>
      <p id="vistaScene"></p>
     </div>
     <div id="vistaMap"></div>
    </figcaption>
   </figure>
   <div id="atlasFoot">
    <div class="caps">Travel posts &nbsp; · &nbsp; Visit to open</div>
    <div id="posts"></div><div id="card"></div>
   </div>
  </section>
  <div id="races"></div>
 </div>
 </dialog>
 <div id="trailNote" hidden><span></span><button id="takeSeal">Sketch</button><button id="trailExit">Leave trail</button></div>`)
 const book=$<HTMLDialogElement>('atlas'),mark=$<HTMLButtonElement>('takeSeal'),note=$('trailNote')
 const read=journal(save,vistas)
 let focused=0,until=0,news='',previewed=0
 function preview(i:number){
  previewed=i
  const vista=$('vista')
  vista.style.setProperty('--accent',inks[i])
  const img=$<HTMLImageElement>('vistaImg')
  if(img.dataset.route!==String(i)){
   img.dataset.route=String(i)
   img.src=vistas[i]
   img.alt=contracts.events[i]+' — '+scenes[i]
   playOnce(img,[{opacity:.6,transform:'scale(1.018)'},{opacity:1,transform:'scale(1)'}],240)
  }
  $('vistaKind').textContent=profiles[i]
  $('vistaName').textContent=contracts.events[i]
  $('vistaScene').textContent=scenes[i]
  $('vistaMap').innerHTML=shapes[i]
  for(const card of $('races').children){
   const on=(card as HTMLElement).dataset.route===String(i)
   card.classList.toggle('active',on)
   card.setAttribute('aria-current',on?'true':'false')
  }
 }
 function open(showJournal=false){
  if(book.open)return
  freeze(true)
  const p=save.p,today=featured().course
  const returning=p.book.days>0||p.sequence>0||p.seals.length>0
  $('races').innerHTML=names.map((_n,i)=>{
   const finds=contracts.finds.filter(f=>f.route===i)
   const pb=p.best[i]?medal(i,p.best[i])+' · '+stopwatch(p.best[i]):'Five rivals · 50 XP'
   return '<article data-route="'+i+'" style="--accent:'+inks[i]+'">'+
    '<div class="courseHead">'+
     '<img class="courseThumb" src="'+vistas[i]+'" alt="" loading="eager">'+
     '<div class="courseInfo"><strong>'+contracts.events[i]+'</strong><small>'+details[i]+'</small><small class="courseScene">'+cardScenes[i]+'</small><small>'+pb+'</small></div>'+
     '<div class="courseTrack">'+shapes[i]+'</div>'+
    '</div>'+
    '<div class="courseActions"><button data-race="'+i+'">Race</button>'+
    (finds.length?'<button data-tour="'+i+'">Explore · '+finds.filter(f=>p.seals.includes(f.id)).length+'/'+finds.length+(finds.length===1?' seal':' seals')+'</button>':'<small class="courseStat">Two laps · 12 obstacles</small>')+
    '</div></article>'
  }).join('')
  $('contract').textContent=(p.challenge?'Mara beaten · Violet pennant earned':'Beat Mara on Two Banks to win her violet pennant')+'  /  '+p.seals.length+' of 10 seals'
  $('posts').innerHTML=contracts.posts.map((n,i)=>'<button data-post="'+i+'" '+(p.posts&1<<i?'':'disabled')+'>'+n+((p.posts&1<<i)?'':' · Locked')+'</button>').join('')
  $('card').innerHTML=(returning?'<svg viewBox="0 0 140 72" width="112"><path fill="#e7b96c" d="M0 0H140V72H0Z"/><circle fill="#ffeeac" cx="98" cy="28" r="16"/><path fill="#618171" d="M0 60L32 20L65 56L113 38L140 60V72H0"/><path fill="#23453c" d="M0 51L140 66V72H0 M26 60L32 20L46 20L53 60Z"/><path stroke="#fff1c4" stroke-width="5" d="M20 14L59 42M25 48L53 8"/></svg>':'')+
   '<span>'+(returning?'Today · '+names[today]+' duel in Rider journal. '+(p.book.days<7&&p.book.last<dayNumber()?'Earn a ribbon on your ride. ':''):'Choose Explore for a quiet ride. Slow down beside a brass ring and sketch it. ')+(p.sketch?'Willow sketch · Take the left channel past the flood rail.':'Look for a shallow path at Willow.')+'</span>'
  if(p.sketch)$('card').insertAdjacentHTML('beforeend','<svg width="96" viewBox="0 0 90 54" aria-label="Sketch of the left channel around the rail"><path stroke="#77ccce" stroke-width="13" fill="none" d="M49 52Q-8 30 39 3"/><path d="M49 52Q66 22 39 3" fill="none" stroke="#eacc93" stroke-width="19"/><path d="M31 26H72" stroke="#b63d29" stroke-dasharray="6 3" stroke-width="6"/><path d="M35 48Q1 31 32 10L28 22M32 10L19 11" fill="none" stroke="white" stroke-width="2"/></svg>')
  preview(route)
  read(showJournal)
  book.showModal()
  cue?.('open')
 }
 function close(){book.close();freeze(false);cue?.('close')}
 book.oncancel=e=>{e.preventDefault();close()}
 $('fold').onclick=close
 $('races').onpointerover=e=>{
  if(e.pointerType==='touch')return
  const card=(e.target as HTMLElement).closest<HTMLElement>('article[data-route]')
  if(card)preview(Number(card.dataset.route))
 }
 $('races').addEventListener('focusin',e=>{
  const card=(e.target as HTMLElement).closest<HTMLElement>('article[data-route]')
  if(card)preview(Number(card.dataset.route))
 })
 book.onclick=e=>{
  const target=e.target as HTMLElement
  const b=target.closest('button')
  if(!b){
   const card=target.closest<HTMLElement>('article[data-route]')
   if(card)preview(Number(card.dataset.route))
   return
  }
  if(b.disabled||b.id==='fold')return
  const d=b.dataset
  if(d.start===undefined&&d.race===undefined&&d.tour===undefined&&d.post===undefined)return
  close()
  cue?.('travel')
  if(d.post!==undefined)pick(+d.post===2?2:0,true,+d.post)
  else pick(Number(d.start??d.race??d.tour),d.tour!==undefined)
 }
 function tell(s:string){news=s;until=performance.now()+2900}
 function collect(){
  if(!focused||mark.disabled||mark.hidden)return
  const f=contracts.finds.find(f=>f.id===focused)!
  const before=save.p
  if(save.change(p=>{if(!claim(p,f.id))return false;stamp(p)})){
   const news=ribbonNews(before,save.p)
   sound();tell(f.token+' · +20 gold · +40 XP'+(news?' · '+news:''))
  }
  focused=0;mark.hidden=true
 }
 mark.onclick=collect
 function visit(id:number){
  if(save.p.posts&1<<id)return
  save.change(p=>{p.posts|=1<<id})
  cue?.('post')
  tell(contracts.posts[id]+' post opened')
 }
 function update(r:Sprint){
  const {s,h}=r.player
  if(route!==2&&s>=0&&s<55||route===2&&Math.abs(s-1290)<25)visit(1)
  if(route===0&&s>finish-26||route===1&&Math.abs(s-981)<20||route===2&&s>=0&&s<24)visit(2)
  if(route===2&&s>540&&s<615&&h.surface==='water'&&!save.p.sketch){
   save.change(p=>{p.sketch=true});cue?.('sketch');tell('Willow cut sketched · Check the map')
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
 return {open,close,book,update,visit,mode,collect,get near(){return !!focused},get previewed(){return previewed}}
}
