// The north end of the trail is a left-hand sweep and an S descent back to the canvas.
// Coordinates are metres east and north, z = -s in the renderer.
export const bend=315,radius=23,merge=258
export function orchard(east:number,join:number){
 const west=east-2*radius
 const points:{x:number,s:number}[]=[]
 for(let i=0;i<=90;i++){
  const a=i*Math.PI/90
  points.push({x:east-radius+radius*Math.cos(a),s:bend+radius*Math.sin(a)})
 }
 for(let i=1;i<=90;i++){
  const t=i/90,u=1-t
  points.push({x:west*u*u*(1+2*t)+3*u*t*t*(join+15)+t**3*join,
   s:bend*u**3+3*u*u*t*286+3*u*t*t*287+t**3*merge})
 }
 // A compact one-metre distance field keeps per-hoof queries constant time.
 const field=new Float32Array(96*112).fill(32)
 for(const p of points){
  const a=Math.floor(p.x)+16,b=Math.floor(p.s)-244
  for(let j=Math.max(0,b-15);j<=Math.min(111,b+15);j++)
   for(let i=Math.max(0,a-15);i<=Math.min(95,a+15);i++){
    const k=j*96+i
    const dx=i-16-p.x,ds=j+244-p.s
    const d2=dx*dx+ds*ds
    if(d2<field[k]*field[k])field[k]=Math.sqrt(d2)
   }
 }
 function distance(x:number,s:number){
  const u=x+16,v=s-244
  if(u<0||u>=95||v<0||v>=111)return 32
  const i=Math.floor(u),j=Math.floor(v),k=j*96+i,t=u-i,r=v-j
  return (field[k]*(1-t)+field[k+1]*t)*(1-r)+(field[k+96]*(1-t)+field[k+97]*t)*r
 }
 return {points,distance}
}
