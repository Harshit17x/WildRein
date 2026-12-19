import type {SenderId} from '../progress/postbox.ts'

export type Mood='warm'|'focused'|'tired'

interface Look {
 bg:string
 skin:string
 hair:string
 coat:string
 scarf:string
 hairStyle:'cap'|'ponytail'|'curls'|'bob'|'bun'|'hood'|'braid'|'beanie'
 hat?:string
 glasses?:boolean
 beard?:boolean
}

const LOOKS:Record<SenderId,Look>={
 kit:{bg:'#264e44',skin:'#e8bc96',hair:'#5a3a26',coat:'#365b4e',scarf:'#e8b55d',hairStyle:'cap',hat:'#6a452d'},
 nia:{bg:'#4d2420',skin:'#c98b63',hair:'#241614',coat:'#8a2f26',scarf:'#ffe0b0',hairStyle:'ponytail'},
 tomas:{bg:'#153c48',skin:'#ddb08c',hair:'#382a24',coat:'#195b6e',scarf:'#cdeae6',hairStyle:'curls',beard:true},
 liv:{bg:'#4a3b14',skin:'#f0c9a8',hair:'#9b5727',coat:'#9c731d',scarf:'#343248',hairStyle:'bob'},
 idris:{bg:'#1b3f2f',skin:'#9b6743',hair:'#191614',coat:'#295b3d',scarf:'#f8dd9e',hairStyle:'bun',glasses:true},
 mara:{bg:'#301f50',skin:'#e4b795',hair:'#1f1c2e',coat:'#553588',scarf:'#ffca6c',hairStyle:'braid'},
 nell:{bg:'#1c3542',skin:'#ebc3a2',hair:'#47332a',coat:'#2e5b52',scarf:'#79d2bc',hairStyle:'hood',hat:'#214440'},
 keeper:{bg:'#1b2c38',skin:'#d6a786',hair:'#b8bcc0',coat:'#3a4854',scarf:'#f3bd65',hairStyle:'beanie',hat:'#4b3e30',beard:true}
}

export const SPEAKER_NAMES:Record<SenderId,string>={
 kit:'Kit · Stable Keeper',
 nia:'Nia · Red Sail Rider',
 tomas:'Tomas · Millwright’s Son',
 liv:'Liv · Orchard Scout',
 idris:'Idris · Foal Counter',
 mara:'Mara · Violet Pennant',
 nell:'Nell · Post Rider',
 keeper:'Lighthouse Keeper'
}

export function portrait(id:SenderId,mood:Mood='warm',size=64){
 const l=LOOKS[id]??LOOKS.kit
 const mouth=mood==='warm'?'M26 40Q32 45 38 40':mood==='focused'?'M27 41H37':'M27 42Q32 39 37 42'
 const browY=mood==='focused'?28:mood==='tired'?27:26.5
 const hairBack=l.hairStyle==='ponytail'
  ?`<path d="M44 26Q54 31 51 49Q45 45 42 35Z" fill="${l.hair}"/>`
  :l.hairStyle==='braid'
  ?`<path d="M18 32Q15 47 21 54Q25 51 24 38Z" fill="${l.hair}"/>`
  :l.hairStyle==='bun'
  ?`<circle cx="32" cy="14" r="7" fill="${l.hair}"/>`
  :l.hairStyle==='bob'
  ?`<path d="M17 26Q16 42 22 45H42Q48 42 47 26Z" fill="${l.hair}"/>`
  :''
 const hatMarkup=l.hat
  ?l.hairStyle==='cap'
   ?`<path d="M18 24Q32 10 46 24Z" fill="${l.hat}"/><path d="M16 24H49Q46 27 32 26Q19 26 16 24Z" fill="#3a2518"/>`
   :l.hairStyle==='beanie'
   ?`<path d="M18 25Q32 8 46 25Z" fill="${l.hat}"/><rect x="17" y="22" width="30" height="5" rx="2.5" fill="#6d563c"/>`
   :`<path d="M14 34Q17 11 32 11Q47 11 50 34L44 40L41 24Q32 18 23 24L20 40Z" fill="${l.hat}"/>`
  :''
 const beardMarkup=l.beard?`<path d="M21 37Q22 48 32 49Q42 48 43 37Q37 44 32 44Q27 44 21 37Z" fill="${l.hair}" opacity=".85"/>`:''
 const glassMarkup=l.glasses?`<g stroke="#f0d59c" stroke-width="1.3" fill="none"><circle cx="26.5" cy="32.5" r="4"/><circle cx="37.5" cy="32.5" r="4"/><path d="M30.5 32.5H33.5"/></g>`:''
 return `<svg class="wr-portrait" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${SPEAKER_NAMES[id]}">
  <defs><clipPath id="pc-${id}"><circle cx="32" cy="32" r="30"/></clipPath></defs>
  <circle cx="32" cy="32" r="31" fill="${l.bg}" stroke="#e9c478" stroke-width="2"/>
  <g clip-path="url(#pc-${id})">
   <circle cx="46" cy="16" r="18" fill="#ffe6a8" opacity=".13"/>
   ${hairBack}
   <path d="M10 64Q14 48 32 47Q50 48 54 64Z" fill="${l.coat}"/>
   <path d="M22 49Q32 58 42 49L40 46Q32 53 24 46Z" fill="${l.scarf}"/>
   <rect x="28" y="42" width="8" height="8" rx="3" fill="${l.skin}"/>
   <ellipse cx="32" cy="31" rx="11.5" ry="13.5" fill="${l.skin}"/>
   <path d="M20 27Q21 15 32 15Q43 15 44 27Q38 20 32 21Q26 20 20 27Z" fill="${l.hair}"/>
   ${beardMarkup}
   ${hatMarkup}
   <path d="M23 ${browY}Q26.5 ${browY-1.5} 29.5 ${browY}M34.5 ${browY}Q37.5 ${browY-1.5} 41 ${browY}" stroke="#2b1e16" stroke-width="1.5" fill="none" stroke-linecap="round"/>
   <circle cx="26.5" cy="32.5" r="1.7" fill="#1e1714"/>
   <circle cx="37.5" cy="32.5" r="1.7" fill="#1e1714"/>
   ${glassMarkup}
   <path d="${mouth}" stroke="#592e22" stroke-width="1.7" fill="none" stroke-linecap="round"/>
   <circle cx="22.5" cy="36" r="2.2" fill="#e28c74" opacity=".28"/>
   <circle cx="41.5" cy="36" r="2.2" fill="#e28c74" opacity=".28"/>
  </g>
 </svg>`
}
