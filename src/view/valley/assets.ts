import * as T from 'three'
const path='./packs/valley/'
const data=document.getElementById('valley-data')
const encoded:Record<string,string>=data?JSON.parse(data.textContent!):{}
// Materials also use these maps as shader uniforms. Keep a valid sampler on decode failure.
export function landscape(upload?:(texture:T.Texture)=>void){
 const loader=new T.TextureLoader()
 const pending:Promise<void>[]=[]
 function fetchMap(name:string){
  const file=name+'.webp'
  let done!:()=>void
  pending.push(new Promise<void>(resolve=>{done=resolve}))
  const texture:T.Texture=loader.load(encoded[file]?'data:image/webp;base64,'+encoded[file]:path+file,loaded=>{
   // Upload each decoded map separately while the remaining scene is built.
   try{upload?.(loaded)}finally{done()}
  },undefined,()=>{
   const tile=document.createElement('canvas')
   tile.width=tile.height=1
   const ctx=tile.getContext('2d')!
   if(name!=='flora'){
    ctx.fillStyle=name==='alpine'?'#84afce':name==='grit'?'#808080':'#ffffff'
    ctx.fillRect(0,0,1,1)
   }
   texture.image=tile;texture.needsUpdate=true;done()
  })
  return texture
 }
 const alpine=fetchMap('alpine'),flora=fetchMap('flora'),grit=fetchMap('grit'),ao=fetchMap('ao')
 alpine.wrapS=T.MirroredRepeatWrapping
 flora.colorSpace=T.SRGBColorSpace
 grit.wrapS=grit.wrapT=T.RepeatWrapping;grit.anisotropy=4
 return {maps:{alpine,flora,grit,ao},ready:Promise.all(pending)}
}
export type Maps=ReturnType<typeof landscape>['maps']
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
