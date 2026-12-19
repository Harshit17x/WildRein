import './welcome.css'
import type {Save} from '../progress/save.ts'
import {cleanName} from '../progress/profile.ts'

export function shouldShowWelcome(save:Save,skip:boolean){
 if(skip)return false
 const p=save.p
 return !p.book.days&&!p.seals.length&&!p.medals.some(Boolean)&&!p.care?.pats
}

export function showWelcome(parent:HTMLElement,save:Save,onEnter:(horseName:string)=>void){
 const el=document.createElement('section')
 el.id='welcomeGate'
 el.setAttribute('role','dialog')
 el.setAttribute('aria-modal','true')
 el.setAttribute('aria-labelledby','welcomeTitle')
 el.innerHTML=`
  <div class="welcomeCard">
   <div class="welcomeGlow" aria-hidden="true"></div>
   <div class="welcomeKicker">Emerald Valley &nbsp;/&nbsp; Stable Rise</div>
   <h1 id="welcomeTitle">The gate lantern is lit</h1>
   <p class="welcomeStory">Kit left fresh oats by the hitching post and a folded note: <em>“She’s been watching the orchard road all morning. Take the reins whenever you’re ready.”</em></p>
   <label class="welcomeName">
    <span>Your horse’s name</span>
    <input id="welcomeHorse" maxlength="18" autocomplete="off" value="${save.p.names[0]}">
   </label>
   <div class="welcomeActions">
    <button id="welcomeRide" class="welcomePrimary">Meet ${save.p.names[0]} &amp; Ride →</button>
    <button id="welcomeQuiet" class="welcomeGhost">Step onto the trail quietly</button>
   </div>
   <small class="welcomeHint">Press <kbd>K</kbd> anytime while riding to pat her neck · <kbd>V</kbd> opens the World Atlas</small>
  </div>`
 parent.append(el)
 const input=el.querySelector<HTMLInputElement>('#welcomeHorse')!
 const rideBtn=el.querySelector<HTMLButtonElement>('#welcomeRide')!
 const quietBtn=el.querySelector<HTMLButtonElement>('#welcomeQuiet')!
 input.oninput=()=>{
  const clean=cleanName(input.value,0)
  rideBtn.textContent='Meet '+clean+' & Ride →'
 }
 function finish(){
  const name=cleanName(input.value,0)
  save.change(p=>{p.names[0]=name})
  el.remove()
  onEnter(name)
 }
 rideBtn.onclick=finish
 quietBtn.onclick=finish
 el.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();finish()}
 }
 rideBtn.focus({preventScroll:true})
 return {el,finish}
}
