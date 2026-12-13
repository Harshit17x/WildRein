export const dt=1/60
export class Clock {
 private debt=0
 dropped=0
 reset(){this.debt=0}
 advance(elapsed:number, tick:()=>void){
  this.debt+=Math.max(elapsed,0)
  let steps=0
  while (steps<5 && this.debt+1e-10>=dt){
   this.debt=Math.max(0,this.debt-dt)
   tick()
   steps++
  }
  if(this.debt>=dt){
   const extra=Math.floor(this.debt/dt)*dt
   this.debt-=extra
   this.dropped+=extra
  }
  return this.debt/dt
 }
}
