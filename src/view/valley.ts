import * as T from 'three'
import {shadowFollow} from './sun.ts'
import {landmarks} from './valley/landmarks.ts'
import {ground,river} from './ground.ts'
import {horizon} from './sky.ts'
import {life} from './valley/life.ts'
import {grove} from './valley/grove.ts'
import type {Maps} from './valley/assets.ts'
import {yieldToBrowser} from '../app/yield.ts'
import type {ValleyData} from './generation/valley.ts'
export async function valley(scene:T.Scene,maps:Maps,prepared:Promise<ValleyData>,warm?:()=>void){
 scene.fog=new T.FogExp2(0x92b4cc,.0031)
 const clock={value:0}
 const sun=new T.DirectionalLight(0xffe0aa,2.52)
 sun.castShadow=true
 sun.shadow.mapSize.setScalar(1024)
 Object.assign(sun.shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:1,far:141})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.029;sun.shadow.bias=-.00025
 const hemi=new T.HemisphereLight(0xfff7f5,0xc4afa0,1.67)
 scene.add(sun,sun.target,hemi)
 const sky=horizon(scene,maps)
 river(scene,maps,clock)
 await yieldToBrowser()
 performance.mark('landmarks-start')
 const {wheel:mill,install}=landmarks(scene,maps,clock)
 performance.mark('landmarks-end')
 warm?.()
 const data=await prepared
 ground(scene,maps,data.strips)
 install(data.buildings)
 const plants=grove(scene,maps,clock,data)
 const atmosphere=life(scene,clock)
 const follow=shadowFollow(sun,new T.Vector3(-46,40,-40))
 const draw=(p:T.Vector3,time:number,quality:string,shadows:boolean)=>{
  clock.value=time
  atmosphere(-p.z,!shadows)
  plants.update(-p.z,!shadows,quality==='high')
  sky.position.copy(p)
  mill.rotation.z=.69+time*.29
  follow(p.x,p.y,p.z-5)
 }
 return {draw,plants,scene}
}
