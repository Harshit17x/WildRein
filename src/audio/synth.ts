import type {Surface} from '../world/surface.ts'
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(v,max))

export type BankId=
 |'dirt'|'grass'|'wood'|'water'|'stone'
 |'thump'|'creak'|'tack'|'leaves'|'canvas'
 |'timber'|'splashDeep'|'snort'|'whoosh'

export const BANK_IDS:BankId[]=[
 'dirt','grass','wood','water','stone',
 'thump','creak','tack','leaves','canvas',
 'timber','splashDeep','snort','whoosh'
]

const DURATION:Record<BankId,number>={
 dirt:.30,grass:.30,wood:.34,water:.36,stone:.28,
 thump:.28,creak:.30,tack:.24,leaves:.36,canvas:.35,
 timber:.34,splashDeep:.46,snort:.34,whoosh:.30
}

export function brushBankFor(foot:string):BankId{
 const s=foot.toLowerCase()
 if(/(canvas|linen|colour|awning|sash|canopy|wash|line)/.test(s))return 'canvas'
 if(/(rail|fence)/.test(s))return 'timber'
 if(/bank/.test(s))return 'stone'
 return 'leaves'
}

export function refuseBankFor(kind:string):BankId{
 const s=kind.toLowerCase()
 if(s==='wall'||s==='jump'||s==='rail')return 'timber'
 if(s==='trunk')return 'wood'
 if(s==='bank'||s==='edge')return 'stone'
 return 'thump'
}

export function surfaceForZone(surface:Surface,x:number,z:number,river:boolean):BankId{
 if(river&&surface==='dirt'&&(z< -96||(z> -1&&z<15&&Math.abs(x)<5)))return 'stone'
 return surface
}

export function panRelativeToCamera(dx:number,dz:number,listenerYaw:number){
 const d=Math.hypot(dx,dz)
 if(d<0.05)return 0
 return clamp((Math.cos(listenerYaw)*dx+Math.sin(listenerYaw)*dz)/Math.max(2,d),-.95,.95)
}

export function distanceCutoff(dist:number,maxDist=28){
 const t=clamp(dist/maxDist,0,1)
 return 14500*Math.exp(-2.6*t)
}

export function renderImpactSamples(name:BankId,rate:number,sr:number,rand:()=>number):Float32Array{
 const dur=DURATION[name],len=Math.max(256,Math.floor(dur*sr)),data=new Float32Array(len)
 // Pre-roll tiny discrete bubble/pebble micro-events for water & dirt tails.
 const drops=name==='water'||name==='splashDeep'||name==='dirt'
  ?Array.from({length:name==='splashDeep'?14:name==='water'?7:6},()=>({
   t:(name==='dirt'?.02:.03)+rand()*(dur-.08),
   f:(name==='dirt'?1100:680)+rand()*(name==='dirt'?2100:1750),
   d:name==='dirt'?180:55+rand()*45,
   a:name==='splashDeep'?.26:.18
  })):[]
 let lp1=0,lp2=0,hpPrev=0,bpLow=0,bpBand=0
 for(let i=0;i<len;i++){
  const t=i/sr,q=t*rate,n=rand()*2-1
  lp1+=(n-lp1)*.16
  lp2+=(lp1-lp2)*.06
  const hp=n-lp1
  let sample=0
  if(name==='dirt'){
   const clack=(Math.sin(6.283*1180*q)+.55*Math.sin(6.283*1840*q))*Math.exp(-t*180)*.26
   const body=(Math.sin(6.283*96*(q+.0035*(1-Math.exp(-t*120))))*.42
    +Math.sin(6.283*158*q)*.24+Math.sin(6.283*242*q)*.14)*Math.exp(-t*32)
   sample=clack+body+lp1*Math.exp(-t*34)*.62+hp*Math.exp(-t*95)*.30
  }else if(name==='grass'){
   const turf=(Math.sin(6.283*72*(q+.004*(1-Math.exp(-t*90))))*.48
    +Math.sin(6.283*118*q)*.24)*Math.exp(-t*25)
   const shear=(lp1-lp2)*1.65*Math.exp(-t*26)+hp*Math.exp(-t*55)*.34*(1+.3*Math.sin(t*75))
   sample=turf*.7+shear*.85
  }else if(name==='wood'){
   const knock=(Math.sin(6.283*142*q)*.42+Math.sin(6.283*238*q)*.32+Math.sin(6.283*378*q)*.18)*Math.exp(-t*16)
   const nail=(Math.sin(6.283*740*q)+.6*Math.sin(6.283*1320*q))*Math.exp(-t*130)*.22
   sample=knock+nail+lp1*Math.exp(-t*42)*.48
  }else if(name==='stone'){
   const ring=(Math.sin(6.283*560*q)*.28+Math.sin(6.283*1190*q)*.26+Math.sin(6.283*2240*q)*.20+Math.sin(6.283*3480*q)*.12)*Math.exp(-t*58)
   const thud=(Math.sin(6.283*118*q)*.35+Math.sin(6.283*210*q)*.18)*Math.exp(-t*32)
   sample=ring+thud+hp*Math.exp(-t*130)*.34
  }else if(name==='water'||name==='splashDeep'){
   const heavy=name==='splashDeep'
   const wave=Math.sin(6.283*(heavy?72:150)*(q-.08*t))*Math.exp(-t*(heavy?7:13))*(heavy?.45:.24)
   const churn=(lp1*(heavy?1.45:1.15)+hp*.45)*Math.exp(-t*(heavy?5.8:9.5))*(1+.32*Math.sin(t*64))
   sample=wave+churn
  }else if(name==='thump'){
   const sub=Math.sin(6.283*56*(q+.005*(1-Math.exp(-t*85))))*.62
    +Math.sin(6.283*104*q)*.34+Math.sin(6.283*176*q)*.18
   sample=Math.tanh((sub*Math.exp(-t*22)+lp2*Math.exp(-t*26)*.95)*1.25)*.82
  }else if(name==='creak'){
   const slip=15*Math.sin(38*q)+6*Math.sin(71*q)
   const groan=Math.sin(2420*q+slip)*.14+Math.sin(620*q+slip*.4)*.24
   sample=(groan+lp1*.38+hp*.14)*Math.sin(clamp(t/dur,0,1)*Math.PI)*(1+.4*Math.sin(t*28))*Math.exp(-t*8)
  }else if(name==='tack'){
   const chink=(Math.sin(6.283*2380*q)*.28+Math.sin(6.283*2425*q)*.24+Math.sin(6.283*3740*q)*.22+Math.sin(6.283*5280*q)*.14)*Math.exp(-t*32)
   const leather=lp1*Math.exp(-t*90)*.28+Math.sin(6.283*310*q)*Math.exp(-t*85)*.16
   sample=chink+leather
  }else if(name==='leaves'){
   const twig=Math.sin(6.283*960*t)*Math.exp(-Math.abs(t-.014)*260)*.32
   const swish=(hp*.58+lp1*.52)*Math.exp(-t*7.5)*(1+.42*Math.sin(t*76))*(.6+.4*Math.sin(t*22))
   sample=twig+swish
  }else if(name==='canvas'){
   const snap=Math.sin(6.283*112*(q+.004*(1-Math.exp(-t*140))))*Math.exp(-t*42)*.55
   const crack=hp*Math.exp(-t*95)*.62
   const flap=(lp1-lp2)*1.5*Math.exp(-t*8)*(Math.sin(t*38)**2+.25)
   sample=snap+crack+flap
  }else if(name==='timber'){
   const crack=(Math.sin(6.283*285*q)*.42+Math.sin(6.283*615*q)*.32+Math.sin(6.283*1180*q)*.22)*Math.exp(-t*28)
   const rattle=Math.sin(6.283*195*q)*Math.exp(-Math.abs(t-.068)*45)*.34
   sample=crack+rattle+lp1*Math.exp(-t*38)*.48
  }else if(name==='snort'){
   const env=Math.sin(clamp(t/dur,0,1)*Math.PI)**1.1*Math.exp(-t*4.5)
   const flutter=.45+.55*Math.max(0,Math.sin(6.283*(32-12*t/dur)*q))
   const chest=Math.sin(6.283*148*q)*.28+Math.sin(6.283*340*q)*.18
   sample=((lp1-lp2)*1.8+chest+hp*.22)*flutter*env
  }else if(name==='whoosh'){
   const u=t/dur,env=Math.sin(clamp(u,0,1)*Math.PI)**1.35
   const f=Math.min(0.45,2*(240+740*Math.sin(u*Math.PI))/sr)
   const qCoeff=0.45
   const notch=n-lp1*.3
   const svHigh=notch-bpLow-qCoeff*bpBand
   bpBand+=f*svHigh
   bpLow+=f*bpBand
   sample=(bpBand*1.45+(lp1-lp2)*.4)*env
  }
  for(const d of drops){
   const dt=t-d.t
   if(dt>0&&dt<.075){
    const sweep=name==='dirt'?1:1+.25*(dt/.075)
    sample+=Math.sin(6.283*d.f*dt*sweep)*Math.exp(-dt*d.d)*d.a
   }
  }
  // Remove micro-DC via leaky HPF and apply smooth fade-in / fade-out tails.
  const clean=sample-hpPrev*.995
  hpPrev=sample
  data[i]=clamp(clean*Math.min(1,t*800)*Math.min(1,(len-i)/180),-.92,.92)
 }
 return data
}

// One variation of every surface before extra takes. A separate seed keeps effects
// independent of how much ambient audio has played while this queue is running.
export type Impact={name:BankId,take:number,pcm:Float32Array}
export function *impactSamples(sr:number):Generator<Impact>{
 let seed=372
 const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 for(let take=0;take<4;take++)for(const name of BANK_IDS){
  yield {name,take,pcm:renderImpactSamples(name,.93+rand()*.14,sr,rand)}
 }
}
