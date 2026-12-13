import * as T from 'three'
import {mount,type mareAsset} from './horse.ts'
import {horse} from '../ride/horse.ts'
import {beats,strideLength,type Gait} from '../ride/stride.ts'
import './study.css'

const catalogue=[
 ['Stand',0,'rest'],['Walk',1.94,'walk'],['Trot',4.17,'trot'],['Canter',7.78,'canter'],
 ['Gallop',12.5,'gallop'],['Sprint',18.06,'gallop'],['Jump',9,'gallop'],['Back',-1.2,'walk']
] as const
export function study(game:HTMLElement,canvas:HTMLCanvasElement,gl:WebGL2RenderingContext,asset:Awaited<ReturnType<typeof mareAsset>>){
 game.className='study'
 game.append(canvas)
 game.insertAdjacentHTML('beforeend',`
 <div class="plate"><span>WILDREIN &nbsp; / &nbsp; MUSTANG STUDY</span><h1>Sienna</h1><div>Kiger-inspired dun · Mare</div></div>
 <div class="angles"><button id="side">Profile</button><button id="face">Portrait</button><button id="orbit">Orbit</button></div>
 <section><div class="steps">`+catalogue.map(([name],i)=>'<button data-step="'+i+'">'+name+'</button>').join('')+`</div>
 <div class="play"><button id="freeze">Pause</button><button id="slow">¼ speed</button><button id="lead">Right lead</button>
 <span>Drag to turn &nbsp; · &nbsp; Scroll to zoom</span></div></section>`)
 const get=(key:string)=>document.getElementById(key)!
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.02,90)
 scene.background=new T.Color(0xe8ddc9)
 scene.fog=new T.FogExp2(0xe8ddc9,.083)
 const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0xbab29f,roughness:1}))
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true
 const key=new T.DirectionalLight(0xffe7c9,2.17)
 key.position.set(3,5,-3);key.castShadow=true
 key.shadow.mapSize.setScalar(2048)
 Object.assign(key.shadow.camera,{left:-2.65,right:2.65,bottom:-2.65,top:2.65,near:.3,far:15})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.normalBias=.012;key.shadow.bias=-.00017
 const rim=new T.DirectionalLight(0xffdeb2,2.08)
 rim.position.set(-4,2.1,3)
 scene.add(floor,key,rim,new T.HemisphereLight(0xfff8ed,0x9c8981,1.41))
 const mare=mount(scene,asset,false),h=horse(),focus=new T.Vector3()
 let yaw=-.46,pitch=.098,zoom=1,portrait=false,spinning=false,stopped=false,slow=false,step=0
 let drag=-1,lastX=0,lastY=0,last=0,time=0,cycle=0,actionTime=0
 function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,2160/innerWidth))
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize)
 function orbit(value:boolean){spinning=value;get('orbit').classList.toggle('active',value)}
 function profile(){portrait=false;yaw=0;pitch=.024;zoom=1;orbit(false)}
 function select(i:number){
  step=i;actionTime=0
  game.querySelectorAll('[data-step]').forEach((el,j)=>el.classList.toggle('active',i===j))
  if(i===6)portrait=false
 }
 select(0)
 game.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((el,i)=>el.onclick=()=>select(i))
 get('side').onclick=profile
 get('face').onclick=()=>{yaw=-.75;pitch=.063;zoom=1;portrait=true;orbit(false)}
 get('orbit').onclick=()=>orbit(!spinning)
 get('lead').onclick=()=>{h.lead*=-1;get('lead').textContent=h.lead===1?'Right lead':'Left lead'}
 get('freeze').onclick=()=>{stopped=!stopped;get('freeze').textContent=stopped?'Play':'Pause'}
 get('slow').onclick=()=>{slow=!slow;get('slow').classList.toggle('active',slow)}
 canvas.onpointerdown=e=>{drag=e.pointerId;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(drag);orbit(false)}
 canvas.onpointermove=e=>{
  if(drag!==e.pointerId)return
  yaw-=(e.clientX-lastX)*.007
  pitch=T.MathUtils.clamp(pitch+(e.clientY-lastY)*.006,-.115,1.21)
  lastX=e.clientX;lastY=e.clientY
 }
 canvas.onpointerup=canvas.onpointercancel=()=>{drag=-1}
 canvas.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.38,1.9)}
 function frame(now:number){
  const elapsed=last?Math.min(.08,(now-last)/1000):0;last=now
  const dt=stopped?0:elapsed*(slow?.25:1)
  if(spinning)yaw+=elapsed*.37
  time+=dt;actionTime+=dt
  const [,v,gait]=catalogue[step]
  h.speed=v;h.gait=gait as Gait
  cycle+=dt*Math.abs(v)/strideLength(Math.abs(v),gait)
  h.cycle=cycle
  const t=actionTime%2.78-.87
  const wasFlying=!h.grounded
  h.grounded=step!==6||t<0||t>9/11
  if(step===6&&wasFlying&&h.grounded)cycle=h.cycle=beats.gallop[3][0]+.001
  h.gather=step===6&&t<0&&t>-.1?5*(t+.1)/.1:0
  h.vy=h.grounded?0:4.5-11*t
  h.y=h.grounded?0:4.5*t-5.5*t*t
  h.landing=step===6&&t>9/11?Math.max(0,9/11+.36-t):0
  mare.draw(h,time,1,0,false)
  focus.set(0,portrait?1.53+h.y:step===6?1.3:1,portrait?-1.22:-.113)
  const d=(portrait?2.77:step===6?8.18:6.52)*zoom*Math.max(1,1.39/camera.aspect)
  camera.position.set(d*Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch)*d,d*Math.sin(yaw)*Math.cos(pitch)).add(focus)
  camera.lookAt(focus)
  renderer.render(scene,camera)
 }
 if(location.search.includes('review'))Object.assign(window,{studyReview:{mare,h,renderer,camera,scene,select,frame}})
 renderer.setAnimationLoop(frame)
}
