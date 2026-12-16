export interface RideCommand {
 neigh?:boolean; drive?:number; steer?:number; sprint?:boolean; sprintTap?:boolean; backTap?:boolean; jump?:boolean; duck?:boolean
}
export const rideKeys=['KeyH','Space','KeyE','KeyQ','ShiftRight','ShiftLeft','KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyF']
export class Actions {
 private keys=new Set<string>()
 private taps=new Set<string>()
 private touch=new Set<string>()
 private command:RideCommand={}
 private lastTick=-1
 private pulling=false
 stickX=0
 stickY=0
 press(key:string,source='keyboard'){
  const set=source==='touch'?this.touch:this.keys
  if(!set.has(key)){this.taps.add(key);set.add(key)}
 }
 release(key:string,source='keyboard'){(source==='touch'?this.touch:this.keys).delete(key)}
 clear(startingRace=false,keepForward=false){
  const forward=startingRace||keepForward
  const w=forward&&this.keys.has('KeyW'),up=forward&&this.keys.has('ArrowUp')
  const sl=startingRace&&this.keys.has('ShiftLeft'),sr=startingRace&&this.keys.has('ShiftRight'),f=startingRace&&this.keys.has('KeyF')
  this.touch.clear();this.taps.clear();this.keys.clear()
  this.stickX=this.stickY=0;this.pulling=false;this.lastTick=-1
  // The field may finish loading while the rider is already asking to go.
  if(w)this.keys.add('KeyW')
  if(up)this.keys.add('ArrowUp')
  if(sl)this.keys.add('ShiftLeft')
  if(sr)this.keys.add('ShiftRight')
  if(f)this.keys.add('KeyF')
 }
 readCommand(tick:number){
  if(this.lastTick===tick)return this.command
  this.lastTick=tick
  const c=this.command,k=this.keys,e=this.taps
  c.drive=k.has('KeyS')||k.has('ArrowDown')?-1:k.has('KeyW')||k.has('ArrowUp')?1:this.stickY
  c.steer=Number(k.has('KeyD')||k.has('ArrowRight'))-Number(k.has('KeyA')||k.has('ArrowLeft'))||this.stickX
  c.backTap=e.has('KeyS')||e.has('ArrowDown')||(this.stickY<0&&!this.pulling)
  this.pulling=this.stickY<0
  c.neigh=e.has('KeyH')
  c.jump=e.has('Space')
  c.duck=this.touch.has('KeyE')||k.has('KeyE')||k.has('KeyQ')||e.has('KeyE')||e.has('KeyQ')
  c.sprint=this.touch.has('KeyF')||k.has('ShiftLeft')||k.has('ShiftRight')||k.has('KeyF')
  c.sprintTap=e.has('ShiftLeft')||e.has('ShiftRight')||e.has('KeyF')
  e.clear()
  return c
 }
}
