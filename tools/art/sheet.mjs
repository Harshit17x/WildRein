import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
await mkdir('review/P02',{recursive:true})
await writeFile('review/P02/empty.html','<!doctype html><body></body>')
const block=process.argv.includes('--blockout')
const server=await createServer({server:{host:'127.0.0.1',port:45141},optimizeDeps:{noDiscovery:true,include:[]}})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1560,height:890}})
page.on('pageerror',console.error)
try{
 await page.goto(server.resolvedUrls.local[0]+'review/P02/empty.html')
 await page.evaluate(async block=>{
  const T=await import('/node_modules/three/build/three.module.js')
  const canvas=document.createElement('canvas')
  canvas.width=1560;canvas.height=890
  document.body.replaceChildren(canvas);document.body.style.margin=0
  const ctx=canvas.getContext('2d'),r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  r.setSize(520,445)
  const scene=new T.Scene()
  scene.background=new T.Color(0xe1dcd1)
  const sun=new T.DirectionalLight(0xffeddb,2.15)
  scene.add(sun,new T.HemisphereLight(0xf7fbff,0xe6c5a5,1.85))
  let subject
  if(block){
   const {positions,indices}=await (await fetch('base.json')).json()
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   g.setIndex(indices);g.computeVertexNormals()
   subject=new T.Mesh(g,new T.MeshStandardMaterial({color:0x996a4a,roughness:.55}))
  }else{
   const {GLTFLoader}=await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js')
   subject=(await new GLTFLoader().loadAsync('/assets-src/mustang/Sienna.glb')).scene
  }
  scene.add(subject)
  const poses=[[4,1,-.2],[-4,1,-.2],[0,1,-5],[0,1,5],[2.9,1.6,-3.5],[0,2.35,.04]]
  for(let i=0;i<6;i++){
   const cam=i===5?new T.PerspectiveCamera(62,520/445,.04,25):new T.OrthographicCamera(-1.55,1.55,1.326,-1.326,.01,30)
   cam.position.set(...poses[i]);cam.lookAt(0,1,-.20)
   if(i===5)cam.rotation.set(-.128,0,0)
   sun.position.set(i===1?-4:4,5,i===3?2:-2)
   r.render(scene,cam)
   ctx.drawImage(r.domElement,i%3*520,Math.floor(i/3)*445)
  }
 },block)
 await page.screenshot({path:'review/P02/'+(block?'blockout':'sheet')+'.png'})
}finally{await browser.close();await server.close()}
