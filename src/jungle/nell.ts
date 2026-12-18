import * as T from 'three'
import {Batch} from '../view/geometry.ts'
import {ease,clamp} from '../world/surface.ts'
import {land} from './land.ts'
import type {Wren} from './wren.ts'

// The courier comes around the far side of the trough. Local +Z is her gaze.
export function courierRig(scene:T.Scene,map:T.Texture,kit=false){
 const root=new T.Group(),coat=new T.Group(),head=new T.Group(),b=new Batch()
 root.name=kit?'Kit':'Nell';scene.add(root);root.add(coat);coat.add(head)
 const green=kit?0xb74a27:0x13886c,cloth=kit?0x293958:0x184941,leather=0x632d1f,brass=0xffb147
 const skin=kit?0x9c573d:0xc88251,hair=kit?0x463439:0x381c18,boot=0x332127,cream=0xffe1a2
 const legs:T.Group[]=[],arms:T.Group[]=[]
 for(const k of [-1,1]){
  const leg=new T.Group(),arm=new T.Group()
  root.add(leg);coat.add(arm)
  leg.position.set(k*.098,.82,0);arm.position.set(k*.198,1.37,0)
  b.beam([0,0,0],[0,-.413,.039],.102,0x453944,.074)
  b.beam([0,-.38,.039],[0,-.755,0],.083,boot,.064)
  b.beam([0,-.395,.04],[0,-.466,.034],.093,leather)
  b.rock(.085,.074,.15,boot,0,-.756,.057)
  b.finish(leg);legs.push(leg)
  b.rock(.106,.11,.107,cloth,0,0,0)
  b.beam([0,0,0],[k*.047,-.285,-.032],.096,cloth,.074)
  b.beam([k*.047,-.27,-.032],[k*.033,-.5,.087],.074,green,.06)
  b.beam([k*.033,-.48,.076],[k*.033,-.52,.099],.067,brass)
  b.rock(.058,.096,.057,skin,k*.033,-.57,.117,-.42)
  b.finish(arm);arms.push(arm)
 }
 b.beam([0,.68,0],[0,1,0],.266,cloth,.17)
 b.beam([0,.69,0],[0,.73,0],.263,green,.257)
 b.beam([0,.98,0],[0,1.365,0],.166,green,.216)
 b.beam([0,.961,0],[0,1.04,0],.192,leather,.187)
 b.box(0,1,.183,.078,.052,.025,brass)
 for(let i=0;i<3;i++)b.rock(.018,.018,.018,brass,0,1.097+i*.085,.188+i*.011)
 b.box(.219,.917,.065,.14,.18,.21,leather)
 b.box(.229,.945,.068,.15,.074,.225,0x9e522c)
 b.beam([.18,.95,.138],[-.177,1.396,.134],.038,leather)
 b.rock(.219,.095,.227,cream,0,1.402,0)
 b.rock(.051,.055,.05,brass,-.1,1.404,.189)
 b.finish(coat)
 head.position.set(0,1.415,0)
 b.rock(.151,.193,.155,skin,0,.17,.025)
 b.rock(.177,.196,.169,hair,0,.209,-.021)
 if(!kit)b.rock(.094,.091,.092,hair,0,.104,-.159)
 for(const k of [-1,1]){
  b.rock(.018,.022,.014,hair,k*.061,.168,.158)
  b.rock(.035,.096,.063,hair,k*.138,.21,.049)
  b.rock(.014,.024,.014,brass,k*.143,.096,.049)
 }
 b.rock(.023,.03,.03,skin,0,.132,.171)
 if(kit){
  b.rock(.185,.124,.178,cloth,0,.321,-.039)
  b.rock(.182,.032,.145,green,0,.282,.104)
  b.rock(.139,.08,.13,hair,0,.068,.035)
 }else{
 b.add(new T.CylinderGeometry(.269,.26,.025,14),leather,0,.293,0,-.12)
 b.add(new T.CylinderGeometry(.145,.188,.143,12),0x9a4c2a,0,.36,0,-.12)
 b.add(new T.CylinderGeometry(.178,.19,.046,12),green,0,.33,0,-.12)
 b.rock(.025,.037,.026,brass,-.055,.351,.171)
 }
 b.finish(head)
 const shadow=new T.Mesh(new T.PlaneGeometry(1.35,1),new T.MeshBasicMaterial({
  map,color:0x1b0e09,transparent:true,opacity:.88,depthWrite:false
 }))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.026;root.add(shadow)
 return {root,coat,head,legs,arms}
}
export function courier(scene:T.Scene,w:Wren,map:T.Texture){
 const {root,coat,head,legs,arms}=courierRig(scene,map)
 return (time:number)=>{
  const t=w.reunion
  root.visible=t>155&&w.gap<60
  if(!root.visible)return
  const walk=clamp((t-155)/210,0,1),stride=Math.sin(walk*7*Math.PI)
  const reach=ease((t-348)/75)*(1-ease((t-795)/83))
  const p=w.courierPosition()
  root.position.set(p.x,land(p.x,p.z),p.z)
  root.rotation.y=-p.yaw-1.25-.49*walk
  coat.position.y=.026*Math.abs(stride)+.009*Math.sin(time*2.8)
  coat.rotation.x=reach*.16
  coat.position.z=-.15*reach
  head.rotation.y=.3+.12*Math.sin(time*1.9)-.45*reach
  head.rotation.x=.18*reach+.045*Math.sin(time*2.6)
  legs[0].rotation.x=stride*.39;legs[1].rotation.x=-stride*.39
  arms[0].rotation.x=-stride*.31-reach*(1.22+.09*Math.sin(time*3.2))
  arms[1].rotation.x=stride*.31-.11
 }
}
