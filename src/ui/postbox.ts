import './postbox.css'
import type {Save} from '../progress/save.ts'
import {claimDailyPost,dailyDispatch,POSTCARDS} from '../progress/postbox.ts'
import {portrait,SPEAKER_NAMES} from './portraits.ts'

export function renderPostbox(container:HTMLElement,save:Save,onClaim:(msg:string)=>void,onBonus?:()=>void){
 const info=dailyDispatch(save.p)
 const stamps=save.p.post?.stamps??0
 container.innerHTML=`
  <div class="postboxCard">
   <div class="postHead">
    <div class="postPortrait">${portrait(info.card.sender,'warm',58)}</div>
    <div class="postMeta">
     <span class="caps">${info.card.season} &nbsp;/&nbsp; Morning Postbox</span>
     <h3>${info.card.title}</h3>
     <small>${SPEAKER_NAMES[info.card.sender]}</small>
    </div>
    <span class="stampCount">${info.totalStamps} / ${POSTCARDS.length} stamps</span>
   </div>
   <p class="postBody">“${info.card.body}”</p>
   <div class="postFavor"><b>Today’s gentle favor:</b> ${info.card.favor}</div>
   <div class="postActions">
    <button id="claimPost" ${info.canClaim?'':'disabled'}>${info.canClaim?'Claim Parcel · +'+info.card.rewardGold+' gold · +'+info.card.rewardApples+' apples':'Today’s parcel claimed ✓'}</button>
    ${onBonus&&info.canClaim?'<button id="bonusPost" class="ghostPost">Double Parcel ✨</button>':''}
   </div>
   <div class="stampRow">${POSTCARDS.map((c,i)=>`<span class="stampChip ${stamps&(1<<i)?'got':''}" title="${c.season}: ${c.title}">${i+1}</span>`).join('')}</div>
   <div class="postTomorrow">${info.tomorrow}</div>
  </div>`
 const claimBtn=container.querySelector<HTMLButtonElement>('#claimPost')
 if(claimBtn)claimBtn.onclick=()=>{
  const res=claimDailyPost(save.p)
  if(res.ok){
   save.change(p=>{
    const s=p.post??={stamps:0,lastClaim:-1,favorDay:-1,claimedCount:0}
    Object.assign(s,save.p.post)
    p.gold=save.p.gold
    p.care=save.p.care
   })
   onClaim(res.msg)
   renderPostbox(container,save,onClaim,onBonus)
  }
 }
 const bonusBtn=container.querySelector<HTMLButtonElement>('#bonusPost')
 if(bonusBtn&&onBonus)bonusBtn.onclick=()=>onBonus()
}
