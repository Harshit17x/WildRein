import Scenery from './scenery.worker.ts?worker&inline'
import {trails,vegetation} from './valley.ts'
import {courseData} from './course.ts'
import {yieldToBrowser} from '../../app/yield.ts'

// One job per worker. Dropping the worker also releases its temporary
// geometry, scratch buffers and route state before the next scene.
async function prepare<T>(id:number,local:()=>T):Promise<T>{
 let worker:Worker|undefined,timer:number|undefined
 const label=id===-2?'trails':id===-1?'grove':'course'
 try{
  const result=await new Promise<T>((resolve,reject)=>{
   worker=new Scenery()
   worker.onmessage=e=>resolve(e.data)
   worker.onerror=e=>{e.preventDefault();reject()}
   worker.onmessageerror=()=>reject()
   timer=window.setTimeout(reject,12000)
   worker.postMessage(id)
  })
  performance.mark(label+'-worker')
  return result
 }catch{
  performance.mark(label+'-local')
 }finally{
  worker?.terminate()
  clearTimeout(timer)
 }
 await yieldToBrowser()
 return local()
}
export async function prepareLand(){
 const ground=prepare(-2,trails)
 // Limit contention and peak memory on dual-core machines.
 if(navigator.hardwareConcurrency<=2)await ground
 const [strips,plants]=await Promise.all([ground,prepare(-1,vegetation)])
 performance.mark('land-built')
 return {...plants,strips}
}
export const prepareCourse=(id:number)=>prepare(id,courseData)
