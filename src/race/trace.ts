// Five bytes per sample. Decimate in place instead of growing the save on slow rides.
// Race time, track distance, lane, jump phase, duck and gait phase are cosmetic only.
const capacity=1200,stride=5
export class Trace{
 private data=new Uint8Array(1+capacity*stride)
 private count=0
 private step=12
 write(tick:number,s:number,d:number,vy:number,air:boolean,duck:boolean,cycle=0,delay=false){
  if(tick%this.step)return
  if(this.count===capacity){
   this.count/=2;this.step*=2;this.data[0]++
   for(let i=0;i<this.count;i++)this.data.copyWithin(1+i*stride,1+2*i*stride,1+(2*i+1)*stride)
  }
  const k=1+stride*this.count++,u=Math.round(s*10)+512
  this.data[k]=u>>8;this.data[k+1]=u
  this.data[k+2]=Math.max(0,Math.min(255,128+Math.round(d*10)))
  this.data[k+3]=delay?255:air?Math.max(2,Math.min(254,128+Math.round(vy*25))):duck?1:0
  this.data[k+4]=Math.round(256*cycle)&255
 }
 encode(){return this.count<2?'':btoa(String.fromCharCode(...this.data.subarray(0,1+this.count*stride)))}
}
export function readTrace(raw:string){
 if(!raw||raw.length>8004)return
 let data:string
 try{data=atob(raw)}catch{return}
 if(data.length<11||data.length>6001||(data.length-1)%stride||data.charCodeAt(0)>18)return
 const step=12*2**data.charCodeAt(0)
 const distance=(k:number)=>((data.charCodeAt(k)<<8)+data.charCodeAt(k+1)-512)*.1
 return (tick:number)=>{
  if(tick<0)return
  const frame=tick/step,i=Math.floor(frame),a=i*stride+1,b=a+stride,t=frame-i
  if(b+4>=data.length)return
  const start=distance(a),delta=distance(b)-start
  const l=data.charCodeAt(a+3),r=data.charCodeAt(b+3)
  if(l===255||r===255||Math.abs(delta)>step*.4)return
  const mix=(x:number,y:number)=>x+(y-x)*t
  const d0=data.charCodeAt(a+2),d1=data.charCodeAt(b+2)
  const vy=mix(l<2?4.5:(l-128)/25,r<2?-4.5:(r-128)/25)
  const c=data.charCodeAt(a+4),advance=(data.charCodeAt(b+4)-c+256)%256
  return {s:start+delta*t,d:(mix(d0,d1)-128)/10,speed:Math.abs(delta)*60/step,
   turn:Math.atan2((d1-d0)*.1,Math.max(.4,delta)),cycle:(c+advance*t)/256,
   duck:mix(Number(l===1),Number(r===1)),vy,air:l>1||r>1}
 }
}
