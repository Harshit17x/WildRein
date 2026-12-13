import * as T from 'three'
import {horse} from '../../src/ride/horse.ts'
import {animator} from '../../src/view/motion.ts'
import {beats,strideLength} from '../../src/ride/stride.ts'
import {writeFileSync} from 'node:fs'
export const takes=[
 ['Idle','rest',0,1,3],['Walk','walk',1.94,1],['Trot','trot',4.17,1],
 ['CanterL','canter',7.78,-1],['CanterR','canter',7.78,1],
 ['GallopL','gallop',12.5,-1],['GallopR','gallop',12.5,1],
 ['Reverse','walk',-1.2,1],['Brake','canter',8,1,1.45],
 ['Gather','gallop',12.5,1,.1],['Flight','gallop',12.5,1,9/11],
 ['Landing','gallop',12.5,1,.36]
]
export function bake(group,bones){
 const rig=animator(group),clips=[],metadata=[]
 for(const [name,gait,speed,lead,d] of takes){
  const loop=!d||name==='Idle'
  const duration=d||strideLength(Math.abs(speed),gait)/Math.abs(speed)
  const n=Math.max(6,Math.ceil(duration*45))
  const times=Array.from({length:n+1},(_,i)=>duration*i/n)
  const tracks=[]
  const pose=[]
  for(let i=0;i<=n;i++){
   const u=i/n,t=duration*u
   const h=Object.assign(horse(),{speed,lead,cycle:u,gait})
   if(name==='Brake'){h.braking=Math.sin(Math.PI*u);h.speed=speed*(1-u);h.cycle=u*(2-u)*1.8}
   if(name==='Gather')h.gather=u*5
   if(name==='Flight'){h.grounded=false;h.vy=4.5-9*u}
   if(name==='Landing'){h.landing=.36*(1-u);h.cycle=beats.gallop[3][0]+.001+t*speed/strideLength(speed,gait)}
   rig.pose(h,t)
   pose.push(bones.map(b=>[b.position.toArray(),b.quaternion.toArray(),b.scale.toArray()]))
  }
  for(const [j,bone] of bones.entries())for(const [k,key] of ['position','quaternion','scale'].entries()){
   const frames=pose.map(frame=>frame[j][k])
   if(loop){
    const end=frames.at(-1)
    for(let i=1;i<=n;i++){
     const w=i/n*(i/n)*(3-2*i/n)
     frames[i]=frames[i].map((v,m)=>v+w*(frames[0][m]-end[m]))
     if(k===1)frames[i]=new T.Quaternion().fromArray(frames[i]).normalize().toArray()
    }
    frames[n]=frames[0].slice()
   }
   const values=frames.flat()
   if(!values.every(Number.isFinite))throw Error(bone.name+key)
   if(frames.every(f=>f.every((v,m)=>Math.abs(v-frames[0][m])<1e-6)))continue
   const Track=k===1?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack
   tracks.push(new Track(bone.name+'.'+key,times,values))
  }
  clips.push(new T.AnimationClip(name,duration,tracks))
  metadata.push({name,duration,loop,gait,speed,lead,contacts:loop?beats[gait].map(([at,feet])=>[at,lead===1?feet:feet.replace(/[LR]/g,s=>s==='R'?'L':'R')]):[]})
 }
 for(const b of bones){
  b.position.fromArray(b.userData.bindPoint)
  if(b.parent.isBone)b.position.sub(new T.Vector3().fromArray(b.parent.userData.bindPoint))
  b.quaternion.identity();b.scale.set(1,1,1)
 }
 group.updateMatrixWorld(true)
 writeFileSync('public/packs/mustang/contacts.json',JSON.stringify({units:'m',forward:'-Z',up:'Y',takes:metadata},null,2))
 return clips
}
