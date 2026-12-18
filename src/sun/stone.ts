import * as T from 'three'
import {Batch} from '../view/geometry.ts'
import {glow} from '../jungle/gorge.ts'
import {bed,posts,sideRoad,stops,trail} from './road.ts'
import {calls,type SunRoad} from './story.ts'

const gold=0xffb940,blue=0x164558,tile=0x1f9396,stone=0xd48651,light=0xffd38a,red=0xc5382a
function needle(b:Batch,x:number,z:number,y:number,h:number){
 const w=h*.068
 b.box(x,y+.37,z,w*2.98,1.2,w*2.98,blue)
 b.add(new T.CylinderGeometry(w*.7,w*1.44,h,4),stone,x,y+h*.5,z,0,Math.PI/4)
 b.add(new T.ConeGeometry(w*.72,w*1.75,4),gold,x,y+h+w*.86,z,0,Math.PI/4)
 for(const k of [.08,.13,.88,.92,.99])b.box(x,y+h*k,z,w*(2.2-k),.23,w*(2.2-k),k===.92?blue:gold)
 for(let j=0;j<9;j++){
  const a=.22+j*.071
  b.box(x,y+a*h,z+w*(1.02-.52*a),w*(j%3?.32:.58),w*.32,.1,j%2?blue:light,0,0,.785)
 }
}
function gate(b:Batch,x:number,y:number,z:number,width:number){
 for(const sign of [-1,1]){
  const u=x+sign*width
  b.beam([u,y-1,z],[u,y+7,z],.89,stone,.66)
  for(const k of [.28,1.1,5.9,6.45,6.87])b.beam([u,y+k,z],[u,y+k+.19,z],1.02,k===6.45?gold:blue)
  for(let j=0;j<7;j++)b.box(x+sign*(1.15+.45*j),y+7.81-.11*j,z+.72,.45,1.2-.095*j,.14,j%2?tile:blue,0,0,-sign*.24)
 }
 b.box(x,y+7.45,z,width*2+2,.97,1.41,light)
 b.box(x,y+8.01,z,width*2+2.5,.28,1.54,blue)
 b.add(new T.CylinderGeometry(.93,.93,.35,24),gold,x,y+7.5,z+.88,1.57)
 b.add(new T.CylinderGeometry(.68,.68,.38,24),red,x,y+7.5,z+.92,1.57)
}
function clock(scene:T.Scene,map:T.Texture,w:SunRoad,i:number){
 const dial=new T.Group();scene.add(dial)
 const {x,s,side}=posts[i],z=-s-12,y=4.45
 const b=new Batch()
 b.add(new T.CylinderGeometry(2.02,2.02,.28,40),blue,x,y,z,1.57)
 b.add(new T.TorusGeometry(2,.11,6,44),gold,x,y,z+.16)
 b.add(new T.TorusGeometry(1.34,.046,5,36),tile,x,y,z+.16)
 for(let j=-10;j<=10;j++){
  const a=.125*j
  b.box(x+1.74*Math.sin(a),y+1.74*Math.cos(a),z+.17,.055,.19,.08,light,0,0,-a)
 }
 for(const a of [-.8,0,.8]){
  const u=x+Math.sin(a)*1.36,v=y+Math.cos(a)*1.36
  b.box(u,v,z+.23,.41,.41,.14,side*.8===a?gold:tile,0,0,.785)
 }
 b.beam([x,y,z+.1],[x,y,z+.76],.26,gold,.034)
 b.beam([x,6.43,z],[x,7,z],.075,gold)
 b.finish(dial)
 const hand=new T.Mesh(new T.BoxGeometry(.13,1.8,.1).translate(0,.9,0),new T.MeshBasicMaterial({color:0xf3d480}))
 hand.position.set(x,y,z+.39);dial.add(hand)
 const shine=glow(dial,map,x+Math.sin(side*.8)*1.36,y+Math.cos(side*.8)*1.36,z+.53,0xffc366,2.8)
 return (t:number)=>{
  const lit=i<w.book.step||i===w.book.step&&w.aligned
  const turn=i<w.book.step?side:i===w.book.step?w.sunHand:Math.sin(t)*1.35
  hand.rotation.z=-.8*turn
  hand.material.color.setHex(lit?0x90fff6:0x140f2b)
  // Raise the entire dial above the rider once the road opens.
  dial.position.y+=((i<w.book.step?2.6:0)-dial.position.y)*.13
  shine.material.opacity=lit?.94:.46+.14*Math.sin(t*4)
 }
}

export function monuments(scene:T.Scene,map:T.Texture,w:SunRoad){
 const b=new Batch(),land=w.ground
 const lamps:T.Sprite[]=[],clocks=posts.slice(0,3).map((_,i)=>clock(scene,map,w,i))
 function arch(x:number,s:number,k=6){
  gate(b,x,bed(x,s),-s,k)
  for(const sign of [-1,1])land.block(x+sign*k,s,.94)
 }
 for(const s of [21,290,552,711,954,1098,1180])arch(trail(s),s,8)
 for(const sign of [-1,1]){
  needle(b,sign*11,-23,0,23)
  land.block(sign*11,23,2)
  for(let j=0;j<7;j++){
   const x=sign*(13+j*5.2),z=-1181+Math.abs(j-3)*1.4
   b.box(x,6,z,5.4,14,5,stone)
   for(const h of [2,11,12.8])b.box(x,h,z,5.6,.38,5.35,h===11?blue:gold)
   b.box(x,6.4,z+2.55,2.8,7,.18,blue)
   b.box(x,9,z+2.72,1.2,1.2,.17,gold,0,0,.785)
   land.block(x,-z,2.7)
  }
 }
 for(const [i,p] of posts.entries()){
  const {x,s}=p
  if(i<3)arch(x,s+12)
  for(const sign of [-1,1]){
   const u=x+sign*7
   needle(b,u,-s-3,0,i===4?25:15)
   land.block(u,s+3,1.8)
   b.beam([u,0,-s+6],[u,6,-s+6],.13,blue)
   land.block(u,s-6,.18)
   b.beam([u,6,-s+6],[u,6,-s-4],.15,gold)
   for(let j=0;j<7;j++){
    const a=j/7,c=(j+1)/7
    b.beam([x+sign*a*7,5+a*a,-s+6],[x+sign*c*7,5+c*c,-s+6],.088,gold)
    for(let k=0;k<8;k++)b.box(x+sign*(a+.071)*7,5+a*a+.14*a,-s+5.35-1.25*k,1.08,.11,1.26,k===0||k===7?gold:j%2?tile:blue,0,0,sign*.28*a)
    b.add(new T.ConeGeometry(.29,.69,4),j%2?red:tile,x+sign*(j+.5),4.63+a*a,-s+6,Math.PI)
   }
  }
  // Geometric shade stays readable on devices without a shadow map.
  const shade=new T.Mesh(new T.PlaneGeometry(13.6,9.7),new T.MeshBasicMaterial({color:0x341842,transparent:true,opacity:.34,depthWrite:false}))
  shade.rotation.x=-Math.PI/2;shade.position.set(x,.038,-s+1);scene.add(shade)
 }
 const banners=calls.map(s=>{
  const x=trail(s)-5,y=bed(x,s)
  b.beam([x,y-.1,-s],[x,y+5.4,-s],.125,blue)
  land.block(x,s,.15)
  b.beam([x,y+5,-s],[x+1.6,y+5,-s],.07,gold)
  b.box(x+.8,y+4,-s,1.4,2,.05,red)
  b.box(x+.8,y+4,-s+.05,.64,.64,.08,gold,0,0,.785)
  return glow(scene,map,x+.8,y+4,-s+.19,0xffda78,6)
 })
 const letters=stops.map(({s},i)=>{
  const x=sideRoad(s,i),y=bed(x,s)
  for(const offset of [-68,-46,-24,24,46,68]){
   const at=s+offset,u=sideRoad(at,i)+stops[i].side*5.5,h=bed(u,at)
   b.beam([u,h-.3,-at],[u,h+3,-at],.067,blue)
   b.box(u,h+2.14,-at,.67,1.48,.056,0x0d73bc)
   b.box(u,h+2.35,-at+.045,.34,.34,.06,light,0,0,.785)
  }
  arch(x,s)
  for(const k of [-1,1])b.box(x+k*6,y+4,-s+1,1,5,.09,blue)
  const letter=new T.Group();scene.add(letter)
  const seal=new Batch()
  seal.box(0,0,0,1.27,.8,.07,0xffedc9)
  for(const k of [-1,1])seal.beam([k*.63,.4,.06],[0,-.12,.06],.036,stone)
  seal.box(0,-.1,.09,.25,.25,.05,red,0,0,.785)
  seal.finish(letter);letter.position.set(x,y+2,-s);return letter
 })
 for(let s=12;s<1158;s+=12){
  const x=trail(s),z=-s
  if(posts.some(p=>Math.abs(p.s-s)<18))continue
  const k=s%24?-1:1,u=x+k*5.4,y=bed(u,s)
  b.beam([u,y-.25,z],[u,y+1.45,z],.22,blue,.14)
  b.box(u,y+1.54,z,.43,.43,.43,gold,0,0,.785)
  land.block(u,s,.21)
  lamps.push(glow(scene,map,u,y+1.55,z,0xffda75,3.8))
 }
 // Two places on a low rug and the dented tin.
 b.box(0,.07,-1167,6,.13,3,red)
 for(const k of [-1,1]){
  b.box(k*2.6,.15,-1167,.23,.05,3,gold)
  b.beam([k*1.2,.14,-1167],[k*1.2,.46,-1167],.26,light,.54)
  b.rock(.41,.18,.41,stone,k*1.2,.47,-1167)
  b.beam([k*1.6,.16,-1166.4],[k*2.2,.16,-1166.6],.049,gold)
  b.rock(.16,.05,.1,gold,k*1.57,.17,-1166.4)
 }
 b.box(0,.41,-1167,.85,.55,.65,blue);b.box(0,.73,-1167,.93,.1,.73,gold)
 land.block(0,1167,2.7,1.3)
 b.finish(scene)
 return (s:number,t:number)=>{
  banners.forEach((m,i)=>m.material.opacity=w.next===i&&w.askingNow?.83+.16*Math.sin(t*7):.12)
  for(const clock of clocks)clock(t)
  letters.forEach((m,i)=>{
   m.visible=!(w.book.letters&1<<i)
   m.rotation.y=t*1.55;m.rotation.z=.13*Math.cos(t*1.3)
  })
  for(const lamp of lamps){
   const d=-lamp.position.z
   lamp.visible=Math.abs(d-s)<119&&d<w.goal.s+8
   lamp.material.opacity=.82+.16*Math.sin(d*.1+t*3)
  }
 }
}
