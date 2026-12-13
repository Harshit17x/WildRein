export interface RideCommand {
 drive?:number; steer?:number; sprint?:boolean; sprintTap?:boolean; backTap?:boolean; jump?:boolean; duck?:boolean
}
export const rideKeys=['Space','KeyE','KeyQ','ShiftRight','ShiftLeft','KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyF']
export class Actions {
 private keys=new Set<string>()
 private taps=new Set<string>()
 private command:RideCommand={}
 private lastTick=-1
 private pulling=false
 stickX=0
 stickY=0
 press(key:string){if(!this.keys.has(key)){this.taps.add(key);this.keys.add(key)}}
 release(key:string){this.keys.delete(key)}
 clear(){this.taps.clear();this.keys.clear();this.stickX=this.stickY=0;this.pulling=false;this.lastTick=-1}
 readCommand(tick:number){
  if(this.lastTick===tick)return this.command
  this.lastTick=tick
  const c=this.command,k=this.keys,e=this.taps
  c.drive=Number(k.has('KeyW')||k.has('ArrowUp'))-Number(k.has('KeyS')||k.has('ArrowDown'))||this.stickY
  c.steer=Number(k.has('KeyD')||k.has('ArrowRight'))-Number(k.has('KeyA')||k.has('ArrowLeft'))||this.stickX
  c.backTap=e.has('KeyS')||e.has('ArrowDown')||(this.stickY<0&&!this.pulling)
  this.pulling=this.stickY<0
  c.jump=e.has('Space')
  c.duck=k.has('KeyE')||k.has('KeyQ')||e.has('KeyE')||e.has('KeyQ')
  c.sprint=k.has('ShiftLeft')||k.has('ShiftRight')||k.has('KeyF')
  c.sprintTap=e.has('ShiftLeft')||e.has('ShiftRight')||e.has('KeyF')
  e.clear()
  return c
 }
}
