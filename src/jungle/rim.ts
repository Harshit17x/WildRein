
// A complete return circuit and eight spokes attach to existing survey points.
// Keep the old paths first so seeded courier missions retain their routes.
export const rimRoutes=[
 [[0,1260],[208,1288],[535,1190],[820,1340],[1160,1210],[1335,880],[1230,510],[1300,225],[1300,86],[1300,0],[1300,-86],[1300,-225],[1410,-535],[1190,-920],[1120,-1260],[718,-1360],[420,-1210],[0,-1300],[-380,-1395],[-755,-1195],[-1110,-1290],[-1350,-950],[-1260,-655],[-1410,-360],[-1300,0],[-1190,365],[-1340,680],[-1190,1075],[-860,1320],[-485,1230],[-225,1375],[0,1260]],
 [[0,840],[0,1015],[0,1150],[0,1260]],
 [[660,862],[848,1030],[1160,1210]],
 [[940,-112],[1100,-32],[1300,86]],
 [[706,-875],[882,-1110],[1120,-1260]],
 [[20,-840],[-55,-1040],[0,-1190],[0,-1300]],
 [[-620,-898],[-740,-1070],[-755,-1195]],
 [[-890,125],[-1090,130],[-1300,0]],
 [[-780,816],[-930,990],[-1190,1075]]
]
export const quarters=[
 {x:0,z:1260,name:'Moonfen',title:'The last white heron',color:0x5cf6ed,record:'A white heron led us to the nest. Its egg shone with the light of a drowned star.'},
 {x:1300,z:0,name:'Amber Run',title:'Race the falling sun',color:0xffac39,record:'Five silk gates caught the last ray of the sun. It followed us out of the grove.'},
 {x:-1300,z:0,name:'The Rain Choir',title:'Song of the monoliths',color:0xff83be,record:'Three notes brought rain to the dry stones. A pink star trembled among the leaves.'},
 {x:0,z:-1300,name:'Crown of Night',title:'The eclipse engine',color:0xb6a1ff,record:'When the two moons met, the engine turned again. The last wheel points home.'}
]
export const posts=[
 {x:535,z:1190,name:'Reedwatch'}, {x:1335,z:880,name:'Honeycomb Pass'},
 {x:1410,z:-535,name:'Foxfire Bend'}, {x:718,z:-1360,name:'East Crag'},
 {x:-755,z:-1195,name:'Old Observatory'}, {x:-1350,z:-950,name:'Rosewood'},
 {x:-1340,z:680,name:'Orchid Gap'}, {x:-860,z:1320,name:'Saltwind'}
]
export const outposts=[...quarters,...posts]
export const course=[
 [[0,-36],[13,-14],[-10,7],[0,29]],
 [[0,60],[-3.84,30],[3.84,0],[-3.84,-30],[0,-60]],
 [[-14,-7],[0,-17],[14,-7]],
 [[0,0]]
].map((row,i)=>row.map(([x,z])=>({x:x+quarters[i].x,z:z+quarters[i].z})))
export const fenLevel=-3
export const fenRadius=(x:number,z:number)=>Math.hypot(x*.84,z-1260)
export function segmentDistance(x:number,z:number,a:number,b:number,u:number,v:number){
 const dx=u-a,dz=v-b,t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
 return Math.hypot(x-a-dx*t,z-b-dz*t)
}
export const region=(x:number,z:number)=>{
 if(Math.max(Math.abs(x),Math.abs(z))>1050){
  return quarters[Math.abs(z)>=Math.abs(x)?z>0?0:3:x>0?1:2].name
 }
 return z>480?'Veilwood Falls':x< -540?'Orchid Reach':x>510?'The Drowned Way':z< -450?'Sunless Ridge':'Mothwood'
}
