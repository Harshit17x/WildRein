import type {Platform} from '../platform/port.ts'
type Block='blur'|'hidden'|'menu'|'context'
export class Session {
 private blockers=new Set<Block>()
 private port:Platform
 paused=false
 constructor(port:Platform){this.port=port;port.active(true)}
 pause(reason:Block){
  this.blockers.add(reason)
  if(!this.paused)this.port.active(false)
  this.paused=true
 }
 clear(reason:Block){this.blockers.delete(reason)}
 resume(){
  this.clear('menu')
  if(this.blockers.size)return false
  if(this.paused)this.port.active(true)
  this.paused=false
  return true
 }
}
