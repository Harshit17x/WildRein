import * as T from 'three'
import {reinHand} from './reins.ts'
import {reinTrim} from './livery.ts'

// Draw a close-up of the actual riding kit before the barn clears the frame.
// Only the Tack tab copies this small crop. No second WebGL context or rig.
export function glovePreview(){
 const scene=new T.Scene(),hand=reinHand(-1)
 const camera=new T.OrthographicCamera(-.26,.26,.105,-.105,.01,3)
 const key=new T.DirectionalLight(0xffebcb,2.85),rim=new T.DirectionalLight(0xffbc71,2.45)
 key.position.set(3,5,1);rim.position.set(-2,3,-4)
 scene.background=new T.Color(0x102e2b)
 scene.add(hand.grip,hand.ribbon,key,rim,new T.HemisphereLight(0xfff4df,0xc39881,1.68))
 camera.position.set(.92,.42,-.32);camera.lookAt(0,0,.062)
 const bit=new T.Vector3(.095,-.26,-.47),loop=new T.Vector3(.21,-.18,.38)
 const viewport=new T.Vector4(),scissor=new T.Vector4()
 let last=-1,start=-1,trim=0,lastAspect=0,still=false
 function show(style:number,dye:number,id:number,braided=false,wear=false){
  trim=reinTrim(style,dye,id)
  hand.dress(style,trim,braided,wear)
  last=start=-1
 }
 function draw(renderer:T.WebGLRenderer,panel:HTMLCanvasElement,now:number,quiet:boolean,safe:boolean){
  if(!panel.clientWidth||!panel.clientHeight)return
  const aspect=panel.clientWidth/panel.clientHeight
  if(last>=0&&lastAspect===aspect&&still===quiet&&(quiet||now-last<(safe?66:33)))return
  lastAspect=aspect;still=quiet
  if(start<0)start=now
  const wasFitting=last-start<=550
  last=now
  const time=(now-start)*.001
  const wave=quiet?0:Math.sin(time*2.6)
  const tryOn=quiet?0:Math.sin(Math.PI*Math.min(1,time/.58))
  hand.grip.rotation.set(.16+.07*wave-.15*tryOn,-.08-.16*wave,-.16-.26*tryOn)
  hand.grip.position.y=.004*wave+.009*tryOn
  hand.squeeze(.46+.21*wave+.32*tryOn)
  hand.shape(bit,loop,.06-.024*wave,.01*wave)
  if(wasFitting)hand.paint(trim,time<.55&&!quiet?time/.55:-1)
  const canvas=renderer.domElement
  camera.right=Math.max(.22,.105*aspect);camera.left=-camera.right
  camera.top=camera.right/aspect;camera.bottom=-camera.top;camera.updateProjectionMatrix()
  const width=Math.min(canvas.width,panel.width),height=Math.min(canvas.height,panel.height)
  const before=renderer.getScissorTest()
  renderer.getViewport(viewport);renderer.getScissor(scissor)
  renderer.setViewport(0,0,width,height);renderer.setScissor(0,0,width,height);renderer.setScissorTest(true)
  try{
   renderer.render(scene,camera)
   panel.getContext('2d')!.drawImage(canvas,0,canvas.height-height,width,height,0,0,panel.width,panel.height)
  }finally{
   renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(before)
  }
 }
 return {show,draw}
}
