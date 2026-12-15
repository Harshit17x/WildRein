import * as T from 'three'
const path='./packs/valley/'
const data=document.getElementById('valley-data')
const encoded:Record<string,string>=data?JSON.parse(data.textContent!):{}
// Materials also use these maps as shader uniforms. Keep a valid sampler on decode failure.
function fallback(name:string){
 const rgb:Record<string,number[]>={alpine:[132,182,215],flora:[0,0,0],grit:[128,128,128],ao:[255,255,255]}
 const map=new T.DataTexture(new Uint8Array([...rgb[name],name==='flora'?0:255]),1,1)
 map.name='fallback-'+name
 map.needsUpdate=true
 return map
}
export async function landscape(){
 const loader=new T.TextureLoader()
 const [alpine,flora,grit,ao]=await Promise.all(['alpine','flora','grit','ao'].map(name=>{
  const file=name+'.webp'
  return loader.loadAsync(encoded[file]?'data:image/webp;base64,'+encoded[file]:path+file).catch(()=>fallback(name))
 }))
 alpine.wrapS=T.MirroredRepeatWrapping
 flora.colorSpace=T.SRGBColorSpace
 grit.wrapS=grit.wrapT=T.RepeatWrapping;grit.anisotropy=4
 return {alpine,flora,grit,ao}
}
export type Maps=Awaited<ReturnType<typeof landscape>>
export async function loadCell(id:number,signal:AbortSignal){
 const file='meadow'+id+'.bin'
 if(encoded[file])return Uint8Array.from(atob(encoded[file]),char=>char.charCodeAt(0))
 const req=await fetch(path+file,{signal})
 if(!req.ok)throw Error('meadow unavailable')
 return new Uint8Array(await req.arrayBuffer())
}
export const wind=`
float gust(vec3 p,float t){
 return .58*sin(p.x*.43+p.z*.26-t*1.72)+.29*sin(p.z*.79+p.x*.5-t*2.41)+.13*sin(p.x*2.7-t*4.6);
}`
