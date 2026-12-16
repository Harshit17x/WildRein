// Filter these independent mono loops away from the input handler.
export function makeAir(rate:number){
 let state=857
 return [true,false,true,true].map(pink=>{
  const a=new Float32Array(3*rate)
  let b0=0,b1=0,b2=0
  for(let i=0;i<a.length;i++){
   state=(Math.imul(1664525,state)+1013904223)>>>0
   const w=state/2147483648-1
   if(pink){
    b0=.99765*b0+w*.099046
    b1=.96300*b1+w*.2965164
    b2=.57000*b2+w*1.0526913
    a[i]=(b0+b1+b2+w*.1848)*.22
   }else a[i]=w
  }
  return a
 })
}
