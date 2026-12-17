import * as T from 'three'
const path='./packs/valley/'
const data=document.getElementById('valley-data')
const encoded:Record<string,string>=data?JSON.parse(data.textContent!):{}
// Materials also use these maps as shader uniforms. Keep a valid sampler on decode failure.
export function landscape(upload?:(texture:T.Texture)=>void){
 const pending:Promise<void>[]=[]
 function fetchMap(name:string){
  const file=name+'.webp'
  const texture=new T.Texture()
  const url=encoded[file]?'data:image/webp;base64,'+encoded[file]:path+file
  async function decode(){
   // Decode directly from compressed bytes. Using an HTML image first can
   // force the main thread to decode the image again during conversion.
   if(typeof createImageBitmap==='function'){
    const response=await fetch(url)
    if(!response.ok)throw Error(file)
    const blob=await response.blob()
    try{
     texture.image=await createImageBitmap(blob,{
      imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'
     })
     texture.flipY=false
     return
    }catch{
     const fallback=URL.createObjectURL(blob)
     try{texture.image=await new T.ImageLoader().loadAsync(fallback)}
     finally{URL.revokeObjectURL(fallback)}
    }
   }else texture.image=await new T.ImageLoader().loadAsync(url)
  }
  pending.push(decode().catch(()=>{
   const tile=document.createElement('canvas')
   tile.width=tile.height=1
   const ctx=tile.getContext('2d')!
   if(name!=='flora'){
    ctx.fillStyle=name==='alpine'?'#84afce':name==='grit'?'#808080':'#ffffff'
    ctx.fillRect(0,0,1,1)
   }
   texture.image=tile
  }).then(()=>{
   texture.needsUpdate=true
   upload?.(texture)
  }))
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
export {wind} from './wind.ts'
