export const beats={
 rest:[],
 walk:[[0,'LH'],[.25,'LF'],[.5,'RH'],[.75,'RF']],
 trot:[[0,'LH+RF'],[.5,'RH+LF']],
 canter:[[0,'LH'],[.29,'RH+LF'],[.59,'RF']],
 gallop:[[0,'LH'],[.13,'RH'],[.4,'LF'],[.54,'RF']]
} as const
export type Gait=keyof typeof beats
export function gaitFor(speed:number,previous:Gait):Gait {
 const v=Math.abs(speed)
 if(v<.02)return 'rest'
 if(v<2.9+(previous==='walk'?.2:0))return 'walk'
 if(v<5.75+(previous==='trot'?.3:0))return 'trot'
 return v<9.75+(previous==='canter'?.4:0)?'canter':'gallop'
}
export function strideLength(speed:number,gait:Gait){
 switch(gait){
 case 'walk':return 1.15+.34*speed
 case 'trot':return 1.16+.39*speed
 case 'canter':return 1.8+.35*speed
 default:return 1.57+.325*speed
 }
}
