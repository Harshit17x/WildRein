import * as T from 'three'
import {Batch,randomSource} from '../view/geometry.ts'
import {glow} from '../jungle/gorge.ts'
import {bed,deck,ridge,shutters,skiff,spur,type Bay} from './bay.ts'

const iron=0x253039,wood=0x553225,oak=0x8c4a29,gold=0xe6a347,rope=0xc69a60,red=0xb12b21,linen=0xffdda4
export function landmarks(scene:T.Scene,g:Bay,map:T.Texture){
 const b=new Batch(),r=randomSource(347),flags:T.Mesh[]=[]
 function flag(x:number,y:number,z:number,size:number,color:number){
  const shape=new T.PlaneGeometry(size,size*.48,12,2).translate(size/2,0,0)
  const m=new T.Mesh(shape,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
  m.position.set(x,y,z);scene.add(m);flags.push(m)
 }
 function lamp(x:number,y:number,z:number,size=1){
  b.beam([x,y-.33*size,z],[x,y+.33*size,z],.21*size,iron)
  b.box(x,y,z,.38*size,.45*size,.38*size,0xffcf59)
  b.beam([x,y+.26*size,z],[x,y+.45*size,z],.33*size,iron,.05*size)
  return glow(scene,map,x,y,z,0xffaa42,4.3*size)
 }
 function bollard(x:number,y:number,z:number){
  b.beam([x,y-.48,z],[x,y+1.32,z],.19,wood)
  for(const h of [.77,.9,1.03])b.beam([x,y+h,z],[x,y+h+.09,z],.21,rope)
 }
 function cable(x:number,y:number,z:number,u:number,v:number,w:number,sag:number){
  let last=[x,y,z]
  for(let i=1;i<=12;i++){
   const f=i/12,p=[x+(u-x)*f,y+(v-y)*f-sag*Math.sin(f*Math.PI),z+(w-z)*f]
   b.beam(last,p,.052,wood);last=p
  }
 }
 // The drying lofts, painted doors, fish baskets and storm bell of Brinewick.
 for(const side of [-1,1]){
  for(let i=0;i<4;i++){
   const x=side*(15+r()*6),z=5-i*13,y=bed(x,-z),h=4+r()*3
   g.wall(x,-z,9,9)
   b.box(x,y+h/2-.2,z,9,h,9,i%2?0xf0cb89:0x81aea0)
   b.box(x,y+.31,z,9.24,.63,9.24,0x584747)
   b.box(x,y+h-.42,z,9.28,.28,9.32,wood)
   for(const corner of [-4.41,4.41]){
    b.box(x-side*4.51,y+h/2,z+corner,.21,h,.25,wood)
    for(const offset of [-1,1]){
     b.box(x-side*4.66,y+2.06+offset*.93,z+corner*.54,.39,.12,2,wood)
     b.box(x-side*4.65,y+2.06,z+corner*.54+offset*.85,.19,1.84,.17,wood)
    }
    b.box(x-side*4.64,y+2.06,z+corner*.54,.19,1.77,.11,rope)
    b.box(x-side*4.64,y+2.06,z+corner*.54,.19,.08,1.65,rope)
   }
   for(const sign of [-1,1]){
    b.box(x+sign*2.59,y+h+.95,z,6.35,.39,10.8,i%2?red:0x245460,0,0,-sign*.49)
    for(let j=-4;j<=4;j++)b.box(x+sign*2.59,y+h+1.14,z+j,6.37,.1,.11,wood,0,0,-sign*.49)
    b.box(x+sign*2.65,y+2.3,z+4.52,1.4,1.87,.15,iron)
    b.box(x+sign*2.65,y+2.3,z+4.63,1.15,1.53,.1,0xf3a033)
    for(const k of [-1,1])b.box(x+4.51*k,y+2.05,z+sign*2.4,.21,1.75,1.62,0x21626a)
   }
   b.box(x,y+1.64,z+4.54,2.14,3.45,.18,wood)
   b.box(x-side*4.54,y+1.58,z,.24,3.2,2,wood)
   for(let j=0;j<4;j++){
    const u=x-side*(5+r()*1.22),v=z+r()*6-3
    b.beam([u,y,v],[u,y+1.2,v],.56,oak)
    for(const q of [.24,.94])b.beam([u,y+q,v],[u,y+q+.09,v],.58,iron)
    g.wall(u,-v,1,1)
   }
   lamp(x-side*4.85,y+3.3,z+1.35)
  }
  for(const s of [13,38,65]){
   const x=side*6.1,y=bed(x,s)
   b.beam([x,y-.6,-s],[x,y+7.2,-s],.19,wood,.13)
   g.wall(x,s,.38,.38)
   if(side<0){
    cable(x,y+6.83,-s,-x,y+6.83,-s,1.12)
    for(let j=0;j<13;j++)b.add(new T.ConeGeometry(.41,.85,4),[red,gold,linen,0x187777][j%4],x+1+j*.86,y+6.4-1.12*Math.sin((1+j*.86)*Math.PI/12.2),-s,Math.PI,0,.07)
   }
   lamp(x,y+2,-s,1.5)
  }
 }
 b.beam([-6,13,-65],[-3.9,13,-65],.14,wood)
 b.beam([-4.44,11.8,-65],[-4.44,13,-65],.7,gold,.25)
 b.rock(.2,.26,.2,iron,-4.44,11.68,-65)
 flag(-6.1,g.high?15:12,-65,3.5,g.high?red:0x1c8079)
 b.finish(scene)
 // At high water the brass ring knocks against the gunwale.
 const boat=new T.Group(),hull=new Batch()
 const {x:bx,s:bs}=skiff,water=g.high?g.sea-.28:bed(bx,bs)
 boat.position.set(bx,water,-bs);scene.add(boat)
 for(const side of [-1,1]){
  for(let i=-6;i<6;i++){
   const plank=(j:number,k:number)=>{
    const f=j/6
    return [f*3.45,.16+.24*k+.38*f*f,side*(.61+.13*k)*(1-f*f)]
   }
   for(let k=0;k<4;k++)hull.beam(plank(i,k),plank(i+1,k),.14,[wood,0x176462,0x298a7f,linen][k])
  }
  hull.box(side*1.25,.67,0,.59,.15,1.64,oak)
  hull.beam([side*2.6,1.04,.72],[side*-1.54,.85,-.57],.06,rope)
  hull.box(side*-1.75,.88,-.67,.94,.1,.25,oak,0,-side*.3)
 }
 hull.box(0,.19,0,4.4,.22,1.05,wood)
 hull.add(new T.TorusGeometry(.23,.042,6,22),gold,-1.24,.55,.99)
 hull.box(-1.3,.56,1.1,.19,1.17,.046,0x10a56f,.13,0,.35)
 hull.finish(boat)
 bollard(bx+4,bed(bx+4,bs-8),8-bs)
 flag(bx+4,bed(bx+4,bs-8)+1.21,8-bs,1.48,0x199865)
 cable(bx+3,water+1.22,-bs,bx+4,bed(bx+4,bs-8)+.9,8-bs,.32)
 lamp(bx+4,bed(bx+4,bs-8)+1.75,8-bs)
 // Ridge lanterns. The low route follows a trail of paired hoof crescents.
 for(let s=92;s<492;s+=21){
  const x=ridge(s)-6,y=bed(x,s)
  bollard(x,y,-s);lamp(x,y+1.68,-s)
  g.wall(x,s,.36,.36)
  if(s>150&&s<280){
   const u=spur(s)+6,v=bed(u,s)
   bollard(u,v,-s);flag(u,v+1.1,-s,1.3,red);g.wall(u,s,.36,.36)
  }
 }
 for(let i=0;i<115;i++){
  const x=26+Math.sin(i*.12)*1.1+(i%2?.26:-.26),s=159+i*.93
  b.add(new T.TorusGeometry(.1,.031,4,10,4.7),0x69452d,x,bed(x,s)+.026,-s,Math.PI/2,0,-.76)
 }
 b.beam([30,1.26,-200],[38,1.26,-200],.36,wood)
 for(const x of [30.4,37.6])b.beam([x,1.26,-200],[x+.45,1.26,-200],.39,gold)
 // The Daybreak stays aground. Missing transoms leave the lower hold rideable.
 for(const side of [-1,1]){
  const x=28+side*6
  for(let i=0;i<14;i++){
   const y=.28+i*.45
   b.box(x,y,-300,.48,.428,62, i%5?i%2?wood:0x683824:iron)
  }
  for(let i=0;i<21;i++){
   const z=-270-3*i
   b.beam([x-side*.44,.12,z],[x+side*.12,6.4,z],.26,oak,.32)
   if(side<0&&Math.abs(z+300)<5)continue
   b.box(x,6.92,z,.32,1.4,.32,wood)
   b.box(x,7.58,z,.44,.18,3.14,red)
   b.box(x,7.7,z,.46,.08,3.15,gold)
   if(i%3===0){
    lamp(x,8,z)
    b.add(new T.CylinderGeometry(.57,.57,.15,12),gold,x+side*.29,4.3,z,0,0,Math.PI/2)
    b.add(new T.CylinderGeometry(.46,.46,.17,12),iron,x+side*.34,4.3,z,0,0,Math.PI/2)
   }
  }
 }
 for(let i=0;i<126;i++)b.box(28,deck-.15,-269-i*.495,12.4,.3,.475,i%4?0x9c6036:0xa96a41)
 for(let i=0;i<=10;i++){
  const z=-269-i*6.17
  b.box(28,5.81,z,12.41,.61,.52,wood)
  for(const sign of [-1,1]){
   b.beam([28+sign*5.56,3.5,z],[28+sign*3.34,5.88,z],.24,wood)
   if(i%2===0)lamp(28+sign*5.25,3.61,z,1.52)
  }
 }
 for(const z of [-269,-331]){
  b.box(28,7.15,z,12,.97,.44,0x275053)
  b.box(28,7.7,z,12.6,.2,.6,gold)
  for(let j=-4;j<=4;j++)b.box(28+j,7.21,z+.25,.31,.31,.1,gold,0,0,.78)
 }
 for(const [z,h] of [[-281,23],[-323,30]]){
  b.beam([28,6.28,z],[31,h,z],.66,wood,.21)
  b.beam([21,h-4,z],[40,h-4,z],.23,wood)
  flag(31,h-.4,z,6.4,red)
  for(const sign of [-1,1]){
   cable(31,h,z,28+sign*6,7,z+sign*7,1.85)
   cable(31,h,z,28+sign*6,7,z-sign*7,1)
   cable(31,h,z,30+sign*9,h-4,z,.8)
  }
  for(let i=0;i<18;i++){
   if(i===3||i===13)continue
   const length=1+r()*3+2*Math.sin(i/5)
   b.box(22+i,h-4-length/2,z,1.03,length,.11,i%7?linen:red,.09,.02*r(),.01)
  }
 }
 cable(31,23,-281,31,30,-323,5)
 b.box(32,2.24,-309,2,3.3,4,wood)
 b.box(32,2.44,-306.9,1.87,1.6,.21,gold)
 lamp(32,4.3,-309,2)
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  b.box(32+.5*Math.sin(a),2.44+.5*Math.cos(a),-306.77,.09,i===3?.14:.32,.07,wood,0,0,-a)
 }
 b.add(new T.CylinderGeometry(.29,.29,.07,16),red,32,2.44,-306.77,Math.PI/2)
 // Cabin shutters frame a sight line to the signal tower to the west.
 b.box(28,10.94,-319,13,.48,12,0x224352)
 for(const side of [-1,1]){
  b.box(28+4*side,8.69,-314,3.51,4.48,.55,wood)
  b.box(28+4*side,8.7,-313.67,2.59,2.6,.17,0x397682)
  b.box(28,8.68,-319+side*5,11.5,4.48,.4,wood)
  lamp(28+side*2.34,8.38,-313.52,1.5)
 }
 b.box(28,8.65,-313.7,2.65,1.79,.27,linen)
 for(let i=0;i<5;i++)b.box(28,9.11-.24*i,-313.51,1.5+r()*.65,.046,.07,wood)
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5
  b.beam([33.5,8.44,-300],[33.5,8.44+Math.cos(a)*1.16,-300+Math.sin(a)*1.16],.064,wood,.046)
  b.rock(.08,.085,.082,gold,33.5,8.44+Math.cos(a)*1.16,-300+Math.sin(a)*1.16)
 }
 b.add(new T.TorusGeometry(.91,.085,6,24),gold,33.5,8.44,-300,0,Math.PI/2)
 b.beam([33.1,8.44,-300],[33.9,8.44,-300],.26,gold)
 const pier=g.high?deck:.42
 for(let i=0;i<(g.high?130:91);i++)b.box(-55.7+.6*i,pier-.17,-300,.58,.34,9.2,i%3?0xac7043:0xbe8957)
 for(const sign of [-1,1]){
  const z=-300+sign*4.4
  for(let i=g.high?0:5;i<17;i++){
   const x=22-i*4.62
   bollard(x,pier,z)
   if(i!==(g.high?0:5))cable(x,pier+1,z,x+4.62,pier+1,z,.32)
   if(i%4===0)lamp(x,pier+1.64,z,1.4)
  }
 }
 b.finish(scene)
 return (t:number)=>{
  if(g.high){
   boat.position.y=water+.08*Math.sin(1.57*t)
   boat.rotation.x=.045*Math.sin(1.78*t)
   boat.rotation.z=.018*Math.cos(1.31*t)
  }
  for(const [i,m] of flags.entries()){
   const p=m.geometry.attributes.position
   for(let j=0;j<p.count;j++){
    const x=p.getX(j)
    p.setZ(j,Math.sin(x*2.57-t*4+i)*.19*x)
   }
   p.needsUpdate=true
  }
 }
}
