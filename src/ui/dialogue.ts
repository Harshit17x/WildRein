import './dialogue.css'
import {portrait,SPEAKER_NAMES,type Mood} from './portraits.ts'
import type {SenderId} from '../progress/postbox.ts'
import {readDurationMs} from './caption.ts'

export function createDialogue(parent:HTMLElement){
 const box=document.createElement('aside')
 box.id='storyCard'
 box.hidden=true
 box.setAttribute('aria-live','polite')
 parent.append(box)
 let timer=0

 function hide(){
  window.clearTimeout(timer)
  box.hidden=true
  box.classList.remove('open')
 }

 function show(speaker:SenderId,line:string,mood:Mood='warm',durationMs?:number){
  window.clearTimeout(timer)
  box.replaceChildren()
  const pic=document.createElement('div')
  pic.className='sc-pic'
  pic.innerHTML=portrait(speaker,mood,56)
  const body=document.createElement('div')
  body.className='sc-body'
  const name=document.createElement('strong')
  name.textContent=SPEAKER_NAMES[speaker]
  const text=document.createElement('p')
  text.textContent=line
  body.append(name,text)
  const close=document.createElement('button')
  close.className='sc-close'
  close.setAttribute('aria-label','Dismiss note')
  close.textContent='×'
  close.onclick=hide
  box.append(pic,body,close)
  box.hidden=false
  box.classList.add('open')
  const wait=durationMs??Math.max(4800,readDurationMs(line)+1200)
  timer=window.setTimeout(hide,wait)
 }

 return {show,hide}
}
