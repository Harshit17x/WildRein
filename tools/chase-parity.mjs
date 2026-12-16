import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {stripTypeScriptTypes} from 'node:module'
import {RiderCamera} from '../src/view/camera.ts'
import {horse} from '../src/ride/horse.ts'
// The 0ef1683 camera includes the uphill eye-height correction introduced after Chase.
const revision=process.argv[2]||'0ef1683'
assert.match(revision,/^[0-9a-f]{7,40}$/)
const before=execFileSync('git',['show',revision+':src/view/camera.ts'],{encoding:'utf8'})
const old=stripTypeScriptTypes(before).replace("'three'","'"+import.meta.resolve('three')+"'").replace("'../world/surface.ts'","'"+import.meta.resolve('../src/world/surface.ts')+"'")
 .replace("'./chase.ts'","'"+import.meta.resolve('../src/view/chase.ts')+"'")
const baseline=await import('data:text/javascript;base64,'+Buffer.from(old).toString('base64'))
let frames=0
for(const mode of [0,1])for(const comfort of [true,false])for(const fps of [30,60,120]){
 const a=new baseline.RiderCamera(),b=new RiderCamera()
 const h=horse()
 for(let t=0;t<1200;t++){
  Object.assign(h,{speed:9+8*Math.sin(t/41),cycle:t/34,x:t/30,y:5+Math.sin(t/33),z:-t/7,yaw:.007*t,turn:.075,duck:.5+.5*Math.cos(t/58),grounded:t%100<65,river:t>800,landing:Math.max(0,.36-t%100/60),rear:t>501&&t<590?(t-501)/89:0})
  for(const v of [a,b]){
   if(t===0||t===730)v.reset()
   v.camera.aspect=t<700?1.78:.64
   v.zoom=t<800;v.mode=mode;v.comfort=comfort;v.fov=t>300?70:62
   if(t%80===0)v.look(.1,-.02)
   if(t%240===239)v.center()
   v.update(h,1/fps)
  }
  for(const k of ['yaw','pitch','bob','low'])assert.equal(a[k],b[k])
  for(const k of ['position','quaternion','projectionMatrix'])assert.ok(a.camera[k].equals(b.camera[k]))
  assert.equal(a.camera.fov,b.camera.fov)
  frames++
 }
}
console.log('Exact camera transform and lens parity vs',revision,'across',frames,'frames in Head and Body, Comfort on/off, 30/60/120 Hz.')
