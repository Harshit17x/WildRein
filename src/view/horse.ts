import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {animator} from './motion.ts'
import {reins} from './reins.ts'
import {randomSource} from './geometry.ts'
import type {RideState} from '../ride/horse.ts'

// The exported clips are reference poses for the art pipeline. Riding
// uses animator() on the complete skin, including mane and ear tip bones.
export async function parseMount(data:ArrayBuffer,study=false){
 const loader=new GLTFLoader()
 if(!study)loader.register(parser=>({
  name:'WildreinProceduralPose',
  beforeRoot(){delete parser.json.animations;return null}
 }))
 return loader.parseAsync(data,'')
}

export async function mareAsset(study=false){
 const embedded=document.querySelector('#mare-bytes')
 let bytes:Uint8Array<ArrayBuffer>
 if(embedded){
  const b64=atob(embedded.textContent!.trim())
  bytes=new Uint8Array(b64.length)
  for(let i=0;i<b64.length;i++)bytes[i]=b64.charCodeAt(i)
 }else{
  const request=await fetch('./packs/mustang/sienna.glb.gz')
  if(!request.ok)throw Error('Missing Mustang asset')
  bytes=new Uint8Array(await request.arrayBuffer())
 }
 const data=bytes[0]===31&&bytes[1]===139?
   await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bytes.buffer
 const {scene,animations}=await parseMount(data,study)
 const noise=new Uint8Array(256*256),rand=randomSource(933)
 for(let i=0;i<noise.length;i++)noise[i]=rand()*255
 const grain=new T.DataTexture(noise,256,256,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.generateMipmaps=true
 grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;grain.needsUpdate=true
 scene.traverse(o=>{
  if(!(o instanceof T.SkinnedMesh))return
  o.castShadow=o.receiveShadow=true
  // Keep one conservative local bound for every action, including extension and jump.
  o.boundingSphere=new T.Sphere(new T.Vector3(0,1,-.15),2.5)
  const mat=o.material as T.MeshStandardMaterial
  if(mat.name==='Brass'){mat.metalness=.37;mat.emissive.setHex(0x271400)}
  if(mat.name==='Glass')mat.emissive.setHex(0x0a0504)
  if(!['Hide','Hair','Leather','Felt'].includes(mat.name))return
  const hair=mat.name==='Hair'
  mat.customProgramCacheKey=()=>hair?'strand-v1':'coat-v1'
  mat.onBeforeCompile=shader=>{
   shader.uniforms.fibreMap={value:grain}
   shader.vertexShader='varying vec3 bindCoord; varying vec2 follicle;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nbindCoord=position; follicle=uv;')
   shader.fragmentShader='uniform sampler2D fibreMap; varying vec3 bindCoord; varying vec2 follicle;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 pF=bindCoord;
      vec2 coatUv=vec2(pF.z+pF.x*.47,pF.y+pF.z*.39-pF.x*.44);
      float patchF=texture2D(fibreMap,coatUv*.048).r-.5;
      float fibre=texture2D(fibreMap,`+(hair?'vec2(follicle.y*.86+sin(follicle.x*7.)*.0018,follicle.x*.019)':'coatUv*vec2(.54,2.32)')+`).r-.5;
      diffuseColor.rgb*=1.+patchF*.105+fibre*`+(hair?'1.24;':'.29;'))
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.20*fibre+.07*patchF,.24,.89);')
  }
 })
 return {scene,animations,grain}
}

export function mount(parent:T.Scene|T.Group,asset:Pick<Awaited<ReturnType<typeof mareAsset>>,'scene'>,saddle=true){
 const root=new T.Group(),model=clone(asset.scene)
 parent.add(root);root.add(model)
 // SkeletonUtils deep-clones a skeleton per primitive. Use one palette per horse
 // after checking that the primitives reference the same joints in the same order.
 let shared:T.Skeleton|undefined
 model.traverse(node=>{
  if(!(node instanceof T.SkinnedMesh))return
  if(!shared)shared=node.skeleton
  else if(node.skeleton.bones.length===shared.bones.length&&node.skeleton.bones.every((bone:T.Bone,i:number)=>bone===shared!.bones[i]))node.skeleton=shared
 })
 const motion=animator(model),tack=saddle?reins(root,motion.b):undefined
 let last=-1
 const draw=(h:RideState,time:number,amount=1,low=0,terrain=true,fov=62,bank=0)=>{
  const dt=time>last&&last>=0?Math.min(.15,time-last):0
  last=time
  root.position.set(h.x,h.y,h.z)
  root.rotation.y=-h.yaw
  motion.pose(h,time,dt,terrain,amount,low,bank)
  root.updateMatrixWorld(true)
  tack?.pose(h,time,amount,low,fov)
 }
 return {root,model,motion,tack,draw}
}
