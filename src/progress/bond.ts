export const ranks=['First ride','Trusted','Tassel','Private call','Heartwood']
export const levels=[0,2,5,9,14]
export const rank=(marks:number)=>levels.filter(n=>n<=marks).length-1
