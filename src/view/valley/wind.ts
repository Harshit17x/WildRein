export const wind=`
float gust(vec3 p,float t){
 return .58*sin(p.x*.43+p.z*.26-t*1.72)+.29*sin(p.z*.79+p.x*.5-t*2.41)+.13*sin(p.x*2.7-t*4.6);
}`
