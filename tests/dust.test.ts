import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,DataTexture,Mesh,type InstancedBufferGeometry} from 'three'
import {horse,hoofPoint,type RideEvent} from '../src/ride/horse.ts'
import {hoofDust,soilAt} from '../src/view/hoofDust.ts'
import {B,pool,terrain,trailWidth} from '../src/world/surface.ts'
import {point,selectCourse} from '../src/race/course.ts'

test('each hoof samples dirt independently at the grass, bridge and pool edges',()=>{
 const h=horse(trailWidth(20),-20)
 assert.ok(soilAt(h,'LH'))
 assert.equal(soilAt(h,'RH'),undefined)
 h.x=0;h.z=-B
 assert.equal(soilAt(h,'RF'),undefined)
 h.x=pool.x;h.z=-pool.s
 assert.equal(soilAt(h,'LH'),undefined)
 h.z=-pool.s+pool.depth
 assert.equal(soilAt(h,'RF'),undefined)
 assert.ok(soilAt(h,'RH'))
})

test('Bellwater shore and every racing surface use their own path coordinates and skip crossings',()=>{
 const h=horse(-56,100)
 h.river=true
 assert.equal(soilAt(h,'RF')?.region,2)
 h.x=0;h.z=-40
 assert.equal(soilAt(h,'RF'),undefined)
 h.river=false;h.racing=true
 try{
  for(let i=0;i<3;i++){
   selectCourse(i)
   Object.assign(h,point(80,1))
   const p=soilAt(h,'RF')!
   assert.equal(p.region,1)
   assert.ok(Math.abs(p.road[0]-1.175)<.1&&Math.abs(p.road[1]-80.598)<.1)
  }
  Object.assign(h,point(565,-4))
  assert.equal(soilAt(h,'LH'),undefined)
 }finally{selectCourse(0)}
})

test('paired beats, lead landings, airborne suppression and expiration use the simulation clock',()=>{
 const dust=hoofDust({grit:new DataTexture(),ao:new DataTexture()},new DataTexture())
 const scene=new Scene(),h=horse(0,-20,.43)
 dust.draw(scene,0)
 const mesh=scene.getObjectByName('Hoof dust') as Mesh<InstancedBufferGeometry>
 const g=mesh.geometry,{strike,velocity}=g.attributes
 const beat:RideEvent={type:'hoof',foot:'RH+LF',tick:60,speed:8,surface:'dirt'}
 dust.burst(h,[beat],1)
 assert.equal(g.instanceCount,0)
 Object.assign(h,{speed:8,gait:'canter',cycle:.29,grounded:false})
 dust.burst(h,[beat],1)
 assert.equal(g.instanceCount,0)
 h.grounded=true
 dust.burst(h,[beat],1)
 const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-5)
 for(const [i,foot] of [[0,'RH'],[g.instanceCount-1,'LF']] as const){
  const p=hoofPoint(h,foot)
  near(strike.getX(i),p.x);near(strike.getZ(i),p.z)
  near(strike.getY(i),terrain(p.x,p.z)+.023)
  assert.ok(velocity.getZ(i)*Math.cos(h.yaw)-velocity.getX(i)*Math.sin(h.yaw)>0)
 }
 dust.draw(scene,1.22);assert.ok(mesh.visible)
 dust.draw(scene,3);assert.equal(mesh.visible,false)
 dust.reset()
 h.lead=-1;h.cycle=.591
 dust.burst(h,[{...beat,type:'land',foot:''}],4)
 assert.ok(g.instanceCount>0)
 near(strike.getX(0),hoofPoint(h,'LF').x)
 for(let i=0;i<200;i++)dust.burst(h,[beat],5+i/60,true)
 assert.equal(g.instanceCount,strike.count)
 dust.reset();dust.draw(scene,0)
 assert.equal(g.instanceCount,0)
 assert.equal(mesh.visible,false)
})
