import * as T from 'three'
import {Batch} from './geometry.ts'
import {hooks} from '../progress/keepsakes.ts'
import type {Profile} from '../progress/profile.ts'

const brass=0xfbb54c,light=0xffe196,iron=0x403132,green=0x27876c
export function keepsakes(scene:T.Scene){
 const board=new T.Group(),b=new Batch()
 board.position.set(2.75,1.39,-3.39)
 scene.add(board)
 b.box(0,0,0,1.57,.84,.1,0x392028)
 for(let i=-1;i<=1;i++){
  const x=i*.47
  b.box(x,0,.048,.465,.72,.04,0x6e3524)
  b.box(x,0,.067,.435,.68,.012,0x421f1b)
  for(const s of [-1,1]){
   b.box(x+s*.211,0,.076,.004,.66,.005,0xb77b39)
   b.box(x,s*.327,.076,.425,.004,.005,0xb77b39)
   for(const t of [-1,1])b.box(x+s*.188,t*.301,.079,.017,.017,.006,brass,0,0,.785)
  }
  b.beam([x,.223,.07],[x,.245,.16],.018,iron)
  b.add(new T.SphereGeometry(.027,10,8),brass,x,.245,.16)
 }
 for(const s of [-1,1]){
  b.box(0,s*.383,.067,1.61,.059,.13,0x94502c)
  b.box(0,s*.365,.134,1.59,.009,.005,brass)
  b.box(s*.738,0,.066,.044,.72,.054,0x91502d)
  for(let i=-3;i<=3;i++)b.box(s*.738,i*.094,.1,.02,.02,.017,brass,0,0,.785)
 }
 b.finish(board,false)
 const items=[0,1,2].map(i=>{
  const item=new T.Group()
  item.position.set((i-1)*.47,.231,.127)
  board.add(item)
  return item
 })
 for(const s of [-1,1]){
  b.beam([0,0,0],[s*.119,-.16,0],.009,0xb07b4d)
  b.box(s*.126,-.221,0,.054,.155,.036,0xb4a39a,0,0,s*.07)
  b.box(s*.13,-.149,.005,.064,.029,.045,0x755039)
  for(let i=0;i<3;i++)b.beam([s*.125,-.196-i*.041,.016],[s*.125,-.196-i*.041,.023],.009,iron)
 }
 b.add(new T.TorusGeometry(.125,.028,8,28,Math.PI),0xb4a39a,0,-.295,0,0,0,Math.PI)
 b.finish(items[0],false)
 b.box(0,-.074,0,.072,.17,.024,green)
 for(const s of [-1,1]){
  b.box(s*.026,-.073,.013,.004,.16,.004,light)
  b.beam([s*.048,-.167,0],[s*.131,-.30,0],.019,brass)
  b.add(new T.SphereGeometry(.022,10,8),brass,s*.131,-.30,0)
  b.beam([s*.131,-.30,0],[s*.125,-.416,0],.02,brass)
 }
 b.box(0,-.16,0,.136,.044,.04,brass)
 b.box(0,-.422,0,.294,.036,.09,brass)
 for(let i=-5;i<=5;i++)b.box(i*.022,-.403,0,.01,.009,.08,iron)
 b.box(.063,-.126,.03,.089,.115,.005,0xffdc96,0,0,.31)
 b.add(new T.CylinderGeometry(.019,.019,.008,12),0xb13324,.06,-.127,.037,Math.PI/2)
 b.finish(items[1],false)
 for(const s of [-1,1]){
  b.box(s*.049,-.298,0,.081,.319,.016,0x962345,0,0,s*.215)
  b.box(s*.072,-.298,.01,.006,.316,.003,brass,0,0,s*.215)
 }
 for(let i=0;i<24;i++){
  const a=Math.PI*i/12
  b.box(Math.sin(a)*.096,-.154+Math.cos(a)*.096,.033,.038,.11,.033,i%2?0xd74649:0x9a233e,0,0,-a)
 }
 b.add(new T.CylinderGeometry(.081,.082,.032,24),brass,0,-.154,.068,Math.PI/2)
 b.add(new T.CylinderGeometry(.066,.066,.006,24),0x803125,0,-.154,.086,Math.PI/2)
 b.box(0,-.154,.093,.058,.058,.01,light,0,0,.785)
 const rosette=b.finish(items[2],false)
 b.box(.106,-.22,.112,.086,.39,.015,0xce2e22,0,0,.14)
 for(const s of [-1,1])b.box(.106+.034*s,-.22,.121,.007,.38,.005,0xffe7ad,0,0,.14)
 for(let i=0;i<5;i++)b.box(.099+.015*i,-.419-.017*Math.cos(i),.113,.014,.055,.014,0xc4261b)
 b.box(.105,-.215,.126,.041,.041,.012,light,0,0,.785)
 b.beam([0,0,.005],[.079,-.044,.11],.012,brass)
 const silk=b.finish(items[2],false)
 b.beam([0,-.18,0],[0,-.244,0],.005,light)
 b.add(new T.TorusGeometry(.058,.008,8,24),brass,0,-.303,0)
 b.add(new T.CylinderGeometry(.05,.05,.014,24),0x713120,0,-.303,0,Math.PI/2)
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  b.box(.035*Math.sin(a),-.303+.035*Math.cos(a),.01,.007,.018,.008,light,0,0,-a)
 }
 b.add(new T.CylinderGeometry(.021,.024,.012,16),light,0,-.303,.011,Math.PI/2)
 const token=b.finish(items[1],false)
 b.box(0,0,0,.036,.036,.014,light,0,0,.785)
 const pointer=b.finish(board,false)
 let selected=-1,age=0
 return {
  select(p:Profile,index:number){
   const found=hooks(p)
   items.forEach((obj,i)=>obj.visible=found[i])
   rosette.visible=p.medals.some(Boolean)
   silk.visible=!!p.delivery
   token.visible=p.homeRail?.lantern!==undefined
   if(index!==selected)age=0
   selected=index;pointer.visible=index>=0
   pointer.position.set((index-1)*.47,.3,.14)
  },
  aim(cam:T.PerspectiveCamera,area:DOMRect,dt:number,quiet:boolean){
   if(selected<0)return false
   age+=dt
   items.forEach((obj,i)=>{
    obj.rotation.z=i===selected&&!quiet?.16*Math.sin(age*8)*Math.exp(-age*2.2):0
    obj.position.z=i===selected?.17:.127
   })
   cam.position.copy(board.position);cam.position.z+=1.95;cam.lookAt(board.position)
   cam.fov=Math.atan(.49*innerHeight/(1.8*Math.max(1,Math.min(area.height,area.width*.55))))*360/Math.PI
   return true
  },
  pick(cam:T.PerspectiveCamera,x:number,y:number){
   const ray=new T.Raycaster()
   ray.setFromCamera(new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight),cam)
   const hit=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,0,1),-board.position.z-.15),new T.Vector3())
   if(!hit)return -1
   hit.sub(board.position)
   return Math.abs(hit.x)<.705&&Math.abs(hit.y)<.35?Math.round(hit.x/.47)+1:-1
  }
 }
}
