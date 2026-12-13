import {chunk,cellIds} from './land.ts'
import type {Patch} from './planting.ts'
export function unpack(bytes:Uint8Array){
 if(!bytes.length||bytes.length%8!==0)throw Error('bad meadow data')
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
 const items:Patch[]=[]
 for(let k=0;k<bytes.length;k+=8){
  if(bytes[k+4]>15)throw Error('bad atlas cell')
  items.push([view.getInt16(k,true)*.01,view.getUint16(k+2,true)*.01-64,bytes[k+4],bytes[k+5]*.01,bytes[k+6]*.01,bytes[k+7]*.01])
 }
 return items
}
// Nothing essential to riding belongs to a streamed tile. Only the current request
// may install its mesh, including after leaving and returning to the same cell.
export class Regions {
 active=new Map<number,{abort:AbortController,remove?:()=>void,failed?:boolean}>()
 private previous=NaN
 private radius=0
 fetchCell:(id:number,signal:AbortSignal)=>Promise<Uint8Array>
 attach:(id:number,items:Patch[])=>()=>void
 constructor(load:Regions['fetchCell'],install:Regions['attach']){
  this.fetchCell=load;this.attach=install
 }
 seek(s:number,range:number){
  const current=Math.floor(s/8)*8
  if(this.previous===current&&this.radius===range)return
  this.previous=current;this.radius=range
  for(const [id,row] of this.active){
   if(range&&Math.abs((id+.5)*chunk-current)<range+chunk*.5+16)continue
   this.active.delete(id)
   row.abort.abort()
   row.remove?.()
  }
  if(range<=0)return
  for(const id of cellIds){
   if(Math.abs((id+.5)*chunk-current)>range+chunk*.5||this.active.has(id))continue
   const entry:{abort:AbortController,remove?:()=>void,failed?:boolean}={abort:new AbortController()}
   this.active.set(id,entry)
   this.fetchCell(id,entry.abort.signal).then(data=>{
    if(this.active.get(id)===entry)entry.remove=this.attach(id,unpack(data))
   }).catch(()=>{if(this.active.get(id)===entry)entry.failed=true})
  }
 }
}
