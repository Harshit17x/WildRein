const EASE = 'cubic-bezier(.18,.8,.2,1)'
const reducedQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined
const active = new Map<Element, Animation>()
const stitches = new Map<Element, SVGSVGElement>()

export function isCalm(){
 return !!reducedQuery?.matches || document.documentElement.classList.contains('still')
}

export function clearMotion(){
 for(const view of stitches.values())view.remove()
 stitches.clear()
 for(const anim of active.values())anim.cancel()
 active.clear()
}

export function playOnce(node:Element|null|undefined,frames:Keyframe[],duration:number,delay=0,easing=EASE){
 if(!node||isCalm()||!node.isConnected||typeof node.animate!=='function')return undefined
 active.get(node)?.cancel()
 const anim=node.animate(frames,{duration,delay,easing})
 active.set(node,anim)
 anim.oncancel=anim.onfinish=()=>{
  if(active.get(node)===anim)active.delete(node)
 }
 return anim
}

export const FRAMES={
 tap:[{transform:'scale(1)'},{transform:'scale(1.09)',offset:.36},{transform:'scale(1)'}] as Keyframe[],
 stamp:[{scale:'1.45',opacity:.3},{scale:'.92',offset:.54},{scale:'1',opacity:1}] as Keyframe[],
 settle:[{transform:'translateY(4px)',opacity:.74},{transform:'translateY(0)',opacity:1}] as Keyframe[],
 horseName:[{transform:'translateY(4px)',opacity:.74},{transform:'translateY(0)',opacity:1}] as Keyframe[],
 place:[{transform:'translateY(2px) scale(1.12)'},{transform:'translateY(0) scale(1)'}] as Keyframe[],
 countdown:[{transform:'translateX(-50%) scale(1.19)'},{transform:'translateX(-50%) scale(.98)',offset:.63},{transform:'translateX(-50%) scale(1)'}] as Keyframe[],
 reward:[{transform:'translateX(-50%) scale(.96)'},{transform:'translateX(-50%) scale(1.025)',offset:.5},{transform:'translateX(-50%) scale(1)'}] as Keyframe[],
 resultTitle:[{transform:'rotate(-2deg) scale(1.09)'},{transform:'rotate(0) scale(1)'}] as Keyframe[],
 row:[{transform:'translateY(4px)',opacity:.74},{transform:'translateY(0)',opacity:1}] as Keyframe[]
}

function svgEl<K extends keyof SVGElementTagNameMap>(kind:K,attrs:Record<string,string|number>){
 const el=document.createElementNS('http://www.w3.org/2000/svg',kind)
 for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v))
 return el
}

/** Draw one curved golden stitch along the lower edge with three fleeting glints (by 530 ms). */
export function threadStitch(node:HTMLElement|null|undefined){
 if(!node||isCalm()||!node.isConnected||!node.offsetWidth||typeof Element.prototype.animate!=='function')return
 stitches.get(node)?.remove()
 const view=svgEl('svg',{'class':'wr-stitch','aria-hidden':'true',viewBox:'0 0 280 100',preserveAspectRatio:'none'})
 const line=svgEl('path',{d:'M6 77 Q-2 95 64 92 Q198 88 236 93 T274 72',fill:'none',stroke:'#ffe299','stroke-width':2,'stroke-linecap':'round','stroke-dasharray':300,'vector-effect':'non-scaling-stroke'})
 line.style.stroke='#ffe299'
 view.append(line);node.append(view);stitches.set(node,view)
 const sweep=line.animate([{strokeDashoffset:300,opacity:1},{strokeDashoffset:0,offset:.65,opacity:1},{strokeDashoffset:0,opacity:0}],{duration:530,easing:'ease-out'})
 sweep.onfinish=sweep.oncancel=()=>{
  view.remove()
  if(stitches.get(node)===view)stitches.delete(node)
 }
 for(const [x,y,delay] of [[22,88,10],[236,91,128],[265,78,195]] as const){
  const star=svgEl('path',{fill:'#fff3bc',d:'M0 -9 L2 -2 L8 0 L2 2 L0 9 L-2 2 L-8 0 L-2 -2Z'})
  star.style.opacity='0';view.append(star)
  star.animate([
   {transform:'translate('+x+'px,'+y+'px) scale(.14)',opacity:0},
   {transform:'translate('+x+'px,'+(y-6)+'px) scale(1)',opacity:1,offset:.4},
   {transform:'translate('+(x+4)+'px,'+(y-16)+'px) scale(.2)',opacity:0}
  ],{duration:310,delay})
 }
}

/** Collect stamp animation on one story seal ring (340 ms). */
export function stampSeal(seal:Element|null|undefined){
 if(!seal)return
 if(seal instanceof SVGElement){
  seal.style.transformBox='fill-box'
  seal.style.transformOrigin='center'
 }
 playOnce(seal,FRAMES.stamp,340)
}

/** Pass 01: Bond embroidery gold stitch from previous mark to next with settled tack knot (400 ms). */
export function bondStitch(bar:HTMLElement|null|undefined,oldCount:number,newCount:number,tackColor:string){
 if(!bar||newCount<=oldCount||!bar.isConnected)return
 bar.querySelectorAll('.wr-bond-stitch,.wr-bond-knot').forEach(el=>el.remove())
 const fromPct=Math.max(0,Math.min(100,oldCount/14*100))
 const toPct=Math.max(0,Math.min(100,newCount/14*100))
 const span=Math.max(.5,toPct-fromPct)
 const knot=document.createElement('span')
 knot.className='wr-bond-knot'
 knot.style.left=toPct+'%'
 knot.style.setProperty('--tack',tackColor)
 if(isCalm()||typeof knot.animate!=='function'){
  bar.append(knot)
  return
 }
 const stitch=document.createElement('span')
 stitch.className='wr-bond-stitch'
 stitch.style.left=fromPct+'%'
 stitch.style.width=span+'%'
 stitch.style.setProperty('--tack',tackColor)
 bar.append(stitch,knot)
 playOnce(stitch,[
  {transform:'scaleX(0)',opacity:1},
  {transform:'scaleX(1)',opacity:1,offset:.72},
  {transform:'scaleX(1)',opacity:0}
 ],400)!.onfinish=()=>stitch.remove()
 const ka=playOnce(knot,[
  {transform:'translate(-50%,-50%) scale(.4)',backgroundColor:'#fff3bc',opacity:0},
  {transform:'translate(-50%,-50%) scale(1.3)',backgroundColor:'#ffda86',opacity:1,offset:.68},
  {transform:'translate(-50%,-50%) scale(1)',backgroundColor:tackColor,opacity:1}
 ],400)
 if(ka)ka.onfinish=()=>{knot.style.backgroundColor=tackColor}
}

/** Pass 02: Signed directional note lean (6 px over 240 ms toward source, then dissolve). */
export function leanNote(note:HTMLElement|null|undefined,sign:number){
 if(!note||!sign||isCalm()||!note.isConnected||typeof note.animate!=='function')return
 note.dataset.side=sign>0?'left':'right'
 const dx=sign>0?-6:6
 note.style.opacity='1'
 const anim=playOnce(note,[
  {transform:'translateX(0)',opacity:.95},
  {transform:'translateX('+dx+'px)',opacity:1,offset:.48},
  {transform:'translateX('+(dx*1.15)+'px)',opacity:0}
 ],240)
 const done=()=>{if(note.isConnected)note.style.opacity='0'}
 if(anim){anim.onfinish=done;anim.oncancel=done}
}

/** Pass 04: Single laurel stitch around rosette for first win or new PB (650 ms, static if calm). */
export function animateLaurel(badge:HTMLElement|null|undefined,enabled:boolean,once:boolean){
 if(!badge)return
 badge.querySelector('.wr-laurel')?.remove()
 badge.classList.toggle('has-laurel',enabled)
 if(!enabled)return
 const svg=svgEl('svg',{'class':'wr-laurel','aria-hidden':'true',viewBox:'0 0 76 76'})
 const leftArc=svgEl('path',{d:'M27 61 C12 52 8 33 17 17 C20 12 24 9 28 7',fill:'none',stroke:'#ffe190','stroke-width':2.4,'stroke-linecap':'round'})
 const rightArc=svgEl('path',{d:'M49 61 C64 52 68 33 59 17 C56 12 52 9 48 7',fill:'none',stroke:'#ffe190','stroke-width':2.4,'stroke-linecap':'round'})
 const leaves=[
  'M14 44 L8 39 L15 39Z','M11 33 L6 27 L14 28Z','M14 21 L10 15 L18 17Z','M21 12 L19 6 L25 9Z',
  'M62 44 L68 39 L61 39Z','M65 33 L70 27 L62 28Z','M62 21 L66 15 L58 17Z','M55 12 L57 6 L51 9Z'
 ].map(d=>svgEl('path',{d,fill:'#ffe59e'}))
 svg.append(leftArc,rightArc,...leaves)
 badge.append(svg)
 if(!once||isCalm()||typeof leftArc.animate!=='function')return
 for(const arc of [leftArc,rightArc]){
  arc.setAttribute('stroke-dasharray','96')
  playOnce(arc,[{strokeDashoffset:96,opacity:.4},{strokeDashoffset:0,opacity:1}],650)
 }
 leaves.forEach((leaf,idx)=>{
  playOnce(leaf,[{opacity:0,transform:'scale(.5)'},{opacity:1,transform:'scale(1)'}],260,120+idx*45)
 })
}

if(typeof document!=='undefined'){
 reducedQuery?.addEventListener('change',clearMotion)
 new MutationObserver(()=>{if(isCalm())clearMotion()}).observe(document.documentElement,{attributes:true,attributeFilter:['class']})
 document.addEventListener('visibilitychange',clearMotion)
}
