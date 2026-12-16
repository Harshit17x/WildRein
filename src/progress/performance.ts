// Best times and older profiles use fractional simulation ticks.
const targets=[[101,104],[186,191],[117,121]]
export function medal(id:number,ticks:number){
 if(!ticks)return 'Unplaced'
 const [gold,silver]=targets[id]
 return ticks<=gold*60?'Gold':ticks<=silver*60?'Silver':'Bronze'
}
export function comparison(id:number,ticks:number,best:number){
 const [gold,silver]=targets[id]
 const gap=(value:number)=>Math.max(.01,Math.round(value*100/60)/100).toFixed(2)+' s'
 if(best&&ticks<best)return gap(best-ticks)+' faster'
 if(ticks>silver*60)return gap(ticks-silver*60)+' to silver'
 if(ticks>gold*60)return gap(ticks-gold*60)+' to gold'
 if(best&&ticks>best)return gap(ticks-best)+' off your best'
 return ticks===best?'Best matched':ticks===gold*60?'Target met':gap(gold*60-ticks)+' under target'
}
// A quick river circuit before a two-lap race. Both choices remain available.
export function nextCourses(best:number[]){
 return [0,2,1].filter(i=>!best[i])
}
